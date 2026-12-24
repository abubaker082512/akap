import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc, collection, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { CheckCircle2, Loader2, Upload, History } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatCnic } from '../lib/utils';

const CATEGORIES = [
  'Fraud / Scam Attempt',
  'Misbehaviour by Representative',
  'Loan Not Received',
  'Wrong Information Provided',
  'Application Rejected',
  'Representative Not Responding',
  'Other Issue',
];

export function ComplaintsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.name || '');
  const [cnic, setCnic] = useState(profile?.cnic ? formatCnic(profile.cnic) : '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [details, setDetails] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ticketNo, setTicketNo] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.name && !name) setName(profile.name);
    if (profile?.cnic && !cnic) setCnic(formatCnic(profile.cnic));
    if (profile?.phone && !phone) setPhone(profile.phone);
  }, [profile, name, cnic, phone]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim() || !cnic.trim() || !phone.trim() || !details.trim()) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const compRef = doc(collection(db, 'complaints'));
      const numericId = String(Math.floor(100000 + Math.random() * 900000));
      await setDoc(compRef, {
        name: name.trim(),
        cnic: cnic.trim(),
        phone: phone.trim(),
        category,
        details: details.trim(),
        screenshot: null,
        status: 'Pending',
        email: user.email || '',
        uid: user.uid,
        complaintNumber: numericId,
        time: serverTimestamp(),
      });

      if (file) {
        const sRef = ref(storage, `complaints/${user.uid}/${Date.now()}.jpg`);
        await uploadBytes(sRef, file);
        const url = await getDownloadURL(sRef);
        await updateDoc(compRef, { screenshot: url });
      }

      setTicketNo(numericId);
      showToast('Complaint submitted successfully', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit complaint', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketNo) {
    return (
      <MobileShell>
        <PageHeader title="Complaint Submitted" backTo="/dashboard" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-[#0B7A3B]">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold text-gray-900">Complaint Registered!</h2>
          <p className="mt-2 text-xs text-gray-500">
            Ticket Number: <strong className="text-[#0B7A3B]">#{ticketNo}</strong>
          </p>
          <p className="mt-1 text-xs text-gray-500 max-w-xs leading-relaxed">
            Our support team will review your complaint and reply directly inside Track Complaints.
          </p>
          <div className="mt-7 w-full space-y-2.5">
            <button
              type="button"
              onClick={() => navigate('/track-complaints', { replace: true })}
              className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm cursor-pointer"
            >
              Track Complaints
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-full py-3 rounded-2xl bg-gray-100 text-gray-700 font-bold text-sm cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <PageHeader
        title="Register Complaint"
        subtitle="Report an issue directly"
        backTo="/dashboard"
        right={
          <button
            type="button"
            onClick={() => navigate('/track-complaints')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer"
          >
            <History className="w-3.5 h-3.5" /> Track
          </button>
        }
      />
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto app-scroll p-4 pb-10 space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">CNIC Number</label>
          <input
            type="text"
            value={cnic}
            onChange={(e) => setCnic(formatCnic(e.target.value))}
            placeholder="35202-1234567-1"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Mobile Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03XXXXXXXXX"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Complaint Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Complaint Details</label>
          <textarea
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe your issue clearly..."
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B] resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">
            Attach Screenshot <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white p-4 cursor-pointer hover:border-[#0B7A3B] transition">
            {preview ? (
              <img src={preview} alt="Proof" className="max-h-36 rounded-xl object-contain" />
            ) : (
              <>
                <Upload className="w-6 h-6 text-[#0B7A3B]" />
                <span className="text-xs font-semibold text-gray-700">Tap to upload evidence</span>
              </>
            )}
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Submit Complaint
        </button>
      </form>
    </MobileShell>
  );
}
