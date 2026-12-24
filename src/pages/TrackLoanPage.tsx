import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { CheckCircle2, FileText, Upload } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import type { FeeConfig, LoanApplication } from '../types';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { BottomNav } from '../components/BottomNav';
import { useToast } from '../components/Toast';
import { formatDateTime, formatPKR, statusMeta, toMillis } from '../lib/utils';

export function TrackLoanPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [feeConfig, setFeeConfig] = useState<FeeConfig | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    const feeUnsub = onSnapshot(
      doc(db, 'settings', 'fee_config'),
      (snap) => {
        if (snap.exists()) setFeeConfig(snap.data() as FeeConfig);
      },
      () => {}
    );

    if (!user) {
      setLoading(false);
      return feeUnsub;
    }

    const byUid: Record<string, LoanApplication> = {};
    const emit = () => {
      const sorted = Object.values(byUid).sort(
        (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
      );
      setLoans(sorted);
      setLoading(false);
    };

    const unsub1 = onSnapshot(
      query(collection(db, 'loan_applications'), where('uid', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => {
          byUid[d.id] = { id: d.id, ...d.data() } as LoanApplication;
        });
        emit();
      },
      () => setLoading(false)
    );
    const unsub2 = onSnapshot(
      query(collection(db, 'loan_applications'), where('userId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => {
          byUid[d.id] = { id: d.id, ...d.data() } as LoanApplication;
        });
        emit();
      },
      () => setLoading(false)
    );

    return () => {
      feeUnsub();
      unsub1();
      unsub2();
    };
  }, [user]);

  const handleUploadFeeProof = async (loan: LoanApplication, file?: File | null) => {
    if (!file || !user) return;
    setUploadingId(loan.id);
    try {
      const storageRef = ref(storage, `fee_receipts/${user.uid}/${Date.now()}.jpg`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateDoc(doc(db, 'loan_applications', loan.id), {
        feeReceiptUrl: url,
        status: 'fee processing',
        feeSubmittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Fee receipt uploaded for verification!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <MobileShell>
      <PageHeader title="Loan Status" subtitle="Live application tracking" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-4 pb-28 space-y-3">
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border-3 border-[#0B7A3B]/20 border-t-[#0B7A3B] animate-spin" />
            <p className="text-xs text-gray-500">Loading applications...</p>
          </div>
        ) : loans.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 mt-4">
            <FileText className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="mt-3 text-sm font-bold text-gray-800">No Loan Applications Yet</p>
            <p className="mt-1 text-xs text-gray-500">Apply now for an interest-free loan.</p>
            <button
              type="button"
              onClick={() => navigate('/apply-loan')}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#0B7A3B] text-white text-xs font-bold cursor-pointer"
            >
              Apply Now
            </button>
          </div>
        ) : (
          loans.map((loan) => {
            const meta = statusMeta(loan.status);
            const isApproved = (loan.status || '').toLowerCase() === 'approved';
            return (
              <div key={loan.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-gray-900">{loan.loanType || 'Loan Application'}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{formatDateTime(loan.createdAt)}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${meta.bg} ${meta.text} ${meta.border}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 rounded-xl p-3">
                  <div>
                    <p className="text-[10px] text-gray-500">Amount</p>
                    <p className="font-extrabold text-[#0B7A3B]">{formatPKR(loan.loanAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500">Monthly</p>
                    <p className="font-bold text-gray-900">{formatPKR(loan.monthlyInstallment)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500">Applicant</p>
                    <p className="font-semibold text-gray-800 truncate">{loan.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500">Tenure</p>
                    <p className="font-semibold text-gray-800">{loan.loanPeriod || '—'}</p>
                  </div>
                </div>

                {isApproved && feeConfig && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2 text-xs">
                    <p className="font-extrabold text-amber-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0B7A3B]" />
                      Registration Fee Required: {formatPKR(feeConfig.feeAmount || 5500)}
                    </p>
                    <div className="text-[11px] text-amber-900/90 space-y-0.5">
                      <p><span className="font-semibold">Bank:</span> {feeConfig.paymentMethod}</p>
                      <p><span className="font-semibold">Title:</span> {feeConfig.accountTitle}</p>
                      <p><span className="font-semibold">Account:</span> {feeConfig.accountNumber}</p>
                    </div>
                    <label className="mt-1 w-full py-2.5 rounded-xl bg-[#0B7A3B] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingId === loan.id ? 'Uploading Receipt...' : 'Upload Fee Receipt'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingId === loan.id}
                        onChange={(e) => handleUploadFeeProof(loan, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <BottomNav />
    </MobileShell>
  );
}
