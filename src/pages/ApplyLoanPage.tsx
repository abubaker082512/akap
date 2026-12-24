import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Camera, CheckCircle2, ChevronRight, Upload } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';
import {
  formatPeriodLabel,
  getLoanPeriodMonths,
  getMonthlyInstallment,
  LOAN_AMOUNT_PRESETS,
  LOAN_TYPES,
} from '../lib/loanMath';
import { formatCnic, formatPKR } from '../lib/utils';

type DocField = 'cnicFront' | 'cnicBack' | 'bill' | 'selfie';

export function ApplyLoanPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Personal + Docs
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [cnic, setCnic] = useState(profile?.cnic || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [files, setFiles] = useState<Partial<Record<DocField, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<DocField, string>>>({});

  // Step 2: Extra Info
  const [education, setEducation] = useState('Intermediate');
  const [maritalStatus, setMaritalStatus] = useState('Married');
  const [jobType, setJobType] = useState('Self Employed / Business');
  const [income, setIncome] = useState('40,000 - 60,000');

  // Step 3: Loan Details & Guarantor
  const [loanType, setLoanType] = useState(LOAN_TYPES[0]);
  const [loanAmount, setLoanAmount] = useState(500_000);
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');

  // Step 4: Bank Account
  const [bankName, setBankName] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');

  const periodMonths = useMemo(() => getLoanPeriodMonths(loanAmount), [loanAmount]);
  const monthly = useMemo(() => getMonthlyInstallment(loanAmount), [loanAmount]);

  const handleFile = (field: DocField, file?: File | null) => {
    if (!file) return;
    setFiles((prev) => ({ ...prev, [field]: file }));
    setPreviews((prev) => ({ ...prev, [field]: URL.createObjectURL(file) }));
  };

  const uploadDoc = async (uid: string, field: DocField, file?: File) => {
    if (!file) return '';
    const storageRef = ref(storage, `loan_docs/${uid}/${Date.now()}_${field}.jpg`);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
  };

  const validateStep = (s: number): boolean => {
    if (s === 1) {
      if (!name.trim()) {
        showToast('Please enter your full name', 'error');
        return false;
      }
      if (cnic.replace(/\D/g, '').length !== 13) {
        showToast('Please enter a valid 13-digit CNIC', 'error');
        return false;
      }
      if (phone.replace(/\D/g, '').length < 10) {
        showToast('Please enter a valid mobile number', 'error');
        return false;
      }
      return true;
    }
    if (s === 3) {
      if (loanAmount < 50_000) {
        showToast('Minimum loan amount is PKR 50,000', 'error');
        return false;
      }
      if (!guarantorName.trim() || guarantorPhone.replace(/\D/g, '').length < 10) {
        showToast('Please enter valid guarantor name & phone', 'error');
        return false;
      }
      return true;
    }
    if (s === 4) {
      if (!bankName.trim() || !accountTitle.trim() || !accountNumber.trim()) {
        showToast('Please complete all bank account details', 'error');
        return false;
      }
      return true;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!validateStep(4)) return;

    setSubmitting(true);
    try {
      const loanId = `${Date.now()}_${user.uid.slice(0, 6)}`;
      const [cnicFront, cnicBack, bill, selfie] = await Promise.all([
        uploadDoc(user.uid, 'cnicFront', files.cnicFront),
        uploadDoc(user.uid, 'cnicBack', files.cnicBack),
        uploadDoc(user.uid, 'bill', files.bill),
        uploadDoc(user.uid, 'selfie', files.selfie),
      ]);

      await setDoc(doc(db, 'loan_applications', loanId), {
        uid: user.uid,
        userId: user.uid,
        email: user.email || '',
        name: name.trim(),
        cnic: cnic.replace(/\D/g, ''),
        cnicFormatted: formatCnic(cnic),
        phone: phone.trim(),
        education,
        maritalStatus,
        jobType,
        income,
        loanType,
        loanAmount: String(loanAmount),
        loanPeriod: `${periodMonths} months`,
        monthlyInstallment: String(monthly),
        guarantorName: guarantorName.trim(),
        guarantorPhone: guarantorPhone.trim(),
        bankName: bankName.trim(),
        accountTitle: accountTitle.trim(),
        accountNumber: accountNumber.trim(),
        cnicFront,
        cnicBack,
        bill,
        selfie,
        status: 'pending',
        isSubmitted: true,
        step4Completed: true,
        createdAt: serverTimestamp(),
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      showToast('Loan application submitted!', 'success');
      navigate('/loan-success', {
        replace: true,
        state: {
          loanId,
          name: name.trim(),
          amount: loanAmount,
          periodMonths,
          monthly,
          loanType,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = ['Personal', 'Profile', 'Loan', 'Bank'];

  return (
    <MobileShell>
      <PageHeader title="Apply for Loan" subtitle={`Step ${step} of 4 • ${stepLabels[step - 1]}`} backTo="/dashboard" />

      {/* Progress Bar */}
      <div className="bg-white px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-1.5">
          {stepLabels.map((lbl, idx) => {
            const num = idx + 1;
            const done = num < step;
            const active = num === step;
            return (
              <div key={lbl} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={`h-1.5 w-full rounded-full transition-all ${
                    done || active ? 'bg-[#0B7A3B]' : 'bg-gray-200'
                  }`}
                />
                <span
                  className={`text-[10px] font-bold ${
                    active ? 'text-[#0B7A3B]' : done ? 'text-emerald-700' : 'text-gray-400'
                  }`}
                >
                  {lbl}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto app-scroll p-4 space-y-4">
        {step === 1 && (
          <div className="space-y-3.5 animate-fade-in">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
              <h2 className="text-sm font-extrabold text-gray-900">Personal Details</h2>
              <Field label="Full Name (as on CNIC)">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:border-[#0B7A3B]"
                />
              </Field>
              <Field label="CNIC Number (13 digits)">
                <input
                  value={cnic}
                  onChange={(e) => setCnic(formatCnic(e.target.value))}
                  placeholder="35201-1234567-1"
                  inputMode="numeric"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:border-[#0B7A3B]"
                />
              </Field>
              <Field label="Mobile Number">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03001234567"
                  inputMode="tel"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:border-[#0B7A3B]"
                />
              </Field>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
              <h2 className="text-sm font-extrabold text-gray-900">Upload Documents (Optional / Recommended)</h2>
              <div className="grid grid-cols-2 gap-3">
                <UploadTile label="CNIC Front" preview={previews.cnicFront} onPick={(f) => handleFile('cnicFront', f)} />
                <UploadTile label="CNIC Back" preview={previews.cnicBack} onPick={(f) => handleFile('cnicBack', f)} />
                <UploadTile label="Utility Bill" preview={previews.bill} onPick={(f) => handleFile('bill', f)} />
                <UploadTile label="Live Selfie" preview={previews.selfie} capture="user" onPick={(f) => handleFile('selfie', f)} />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3.5 animate-fade-in">
            <h2 className="text-sm font-extrabold text-gray-900">Education & Income</h2>
            <Field label="Education Level">
              <select
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
              >
                {['Primary', 'Middle School', 'Matric', 'Intermediate', 'Bachelor', 'Master / Above'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Marital Status">
              <select
                value={maritalStatus}
                onChange={(e) => setMaritalStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
              >
                {['Single', 'Married', 'Widowed', 'Divorced'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Employment Type">
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
              >
                {['Self Employed / Business', 'Salaried Employee', 'Farmer / Agriculture', 'Student', 'Daily Wage'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Monthly Income">
              <select
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
              >
                {['Under 25,000', '25,000 - 40,000', '40,000 - 60,000', '60,000 - 100,000', '100,000 & Above'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3.5 animate-fade-in">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3.5">
              <h2 className="text-sm font-extrabold text-gray-900">Loan Amount & Plan</h2>
              <Field label="Loan Category">
                <select
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
                >
                  {LOAN_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>

              <Field label={`Select Amount: ${formatPKR(loanAmount)}`}>
                <select
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-bold text-[#0B7A3B]"
                >
                  {LOAN_AMOUNT_PRESETS.map((amt) => (
                    <option key={amt} value={amt}>
                      {formatPKR(amt)}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Markup / Interest</span>
                  <span className="font-bold text-[#0B7A3B]">0% (Free)</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Tenure</span>
                  <span className="font-bold text-gray-900">{formatPeriodLabel(periodMonths)}</span>
                </div>
                <div className="flex justify-between text-sm pt-1 border-t border-emerald-200/70">
                  <span className="font-semibold text-gray-700">Monthly Installment</span>
                  <span className="font-extrabold text-[#0B7A3B]">{formatPKR(monthly)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
              <h2 className="text-sm font-extrabold text-gray-900">Guarantor Details</h2>
              <Field label="Guarantor Name">
                <input
                  value={guarantorName}
                  onChange={(e) => setGuarantorName(e.target.value)}
                  placeholder="Enter guarantor full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
                />
              </Field>
              <Field label="Guarantor Phone">
                <input
                  value={guarantorPhone}
                  onChange={(e) => setGuarantorPhone(e.target.value)}
                  placeholder="03001234567"
                  inputMode="tel"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
                />
              </Field>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3.5 animate-fade-in">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
              <h2 className="text-sm font-extrabold text-gray-900">Disbursement Bank Account</h2>
              <Field label="Bank / Wallet Name">
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Meezan, HBL, EasyPaisa, JazzCash..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
                />
              </Field>
              <Field label="Account Title">
                <input
                  value={accountTitle}
                  onChange={(e) => setAccountTitle(e.target.value)}
                  placeholder="Account holder name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
                />
              </Field>
              <Field label="Account / IBAN / Mobile Number">
                <input
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="PK00XXXX... or 03XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm"
                />
              </Field>
            </div>

            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 text-xs space-y-1.5">
              <p className="font-extrabold text-[#0B7A3B] text-sm">Application Summary</p>
              <Row k="Applicant" v={name} />
              <Row k="CNIC" v={cnic} />
              <Row k="Category" v={loanType} />
              <Row k="Amount" v={formatPKR(loanAmount)} />
              <Row k="Installment" v={`${formatPKR(monthly)} / mo (${periodMonths}m)`} />
            </div>
          </div>
        )}

        <div className="pt-2 pb-6 flex gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-5 py-3.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold text-sm cursor-pointer"
            >
              Back
            </button>
          )}
          {step < 4 ? (
            <button
              type="button"
              onClick={() => validateStep(step) && setStep((s) => s + 1)}
              className="flex-1 py-3.5 rounded-xl bg-[#0B7A3B] hover:bg-[#096731] text-white font-bold text-sm shadow-md flex items-center justify-center gap-1 cursor-pointer"
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3.5 rounded-xl bg-[#0B7A3B] hover:bg-[#096731] text-white font-bold text-sm shadow-md flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
        </div>
      </form>
    </MobileShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-semibold text-gray-600 mb-1">{label}</span>
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-gray-600">{k}</span>
      <span className="font-bold text-gray-900 text-right">{v}</span>
    </div>
  );
}

function UploadTile({
  label,
  preview,
  capture,
  onPick,
}: {
  label: string;
  preview?: string;
  capture?: 'user' | 'environment';
  onPick: (file?: File | null) => void;
}) {
  return (
    <label className="relative flex flex-col items-center justify-center h-24 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 hover:border-[#0B7A3B] overflow-hidden cursor-pointer transition">
      {preview ? (
        <img src={preview} alt={label} className="w-full h-full object-cover" />
      ) : (
        <>
          {capture ? (
            <Camera className="w-5 h-5 text-[#0B7A3B] mb-1" />
          ) : (
            <Upload className="w-5 h-5 text-[#0B7A3B] mb-1" />
          )}
          <span className="text-[11px] font-semibold text-gray-600">{label}</span>
        </>
      )}
      <input
        type="file"
        accept="image/*"
        capture={capture}
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0])}
      />
    </label>
  );
}
