import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  CreditCard,
  FileEdit,
  GraduationCap,
  Handshake,
  Heart,
  IdCard,
  Landmark,
  Loader2,
  Minus,
  Phone,
  Plus,
  QrCode,
  Receipt,
  ShieldCheck,
  User,
  Wallet,
  Zap,
  Briefcase,
  Calculator,
  ClipboardList,
} from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { getLoanPeriodMonths, getMonthlyInstallment } from '../lib/loanMath';
import { cleanDigits, formatCnic, formatNumber, formatPKR } from '../lib/utils';

const AMOUNTS = [
  50_000, 100_000, 200_000, 500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000,
  5_000_000, 6_000_000, 7_000_000, 8_000_000, 9_000_000, 10_000_000,
];

const LOAN_TYPE_CARDS = [
  { label: 'Personal Loan', emoji: '👤' },
  { label: 'Business Loan', emoji: '💼' },
  { label: 'Home Loan', emoji: '🏠' },
  { label: 'Wedding Loan', emoji: '💍' },
  { label: 'Education Loan', emoji: '🎓' },
  { label: 'Other', emoji: '✨' },
];

const BANKS = [
  'JazzCash',
  'Easypaisa',
  'NayaPay',
  'SadaPay',
  'Zindigi (JS Bank)',
  'UPaisa (U Microfinance Bank)',
  'HBL (Habib Bank Limited)',
  'UBL (United Bank Limited)',
  'Meezan Bank',
  'MCB Bank',
  'MCB Islamic Bank',
  'Allied Bank (ABL)',
  'Bank Alfalah',
  'National Bank of Pakistan (NBP)',
  'BankIslami Pakistan',
  'Bank of Punjab (BOP)',
  'Habib Metropolitan Bank',
  'Askari Bank',
  'Faysal Bank',
  'Bank Al Habib',
  'JS Bank',
  'Soneri Bank',
  'Standard Chartered Pakistan',
  'Dubai Islamic Bank Pakistan',
  'Al Baraka Bank Pakistan',
  'Silkbank',
  'Summit Bank',
  'Sindh Bank',
  'Bank of Khyber',
  'First Women Bank',
  'Samba Bank',
  'Telenor Microfinance Bank',
  'Mobilink Microfinance Bank',
  'FINCA Microfinance Bank',
  'Khushhali Microfinance Bank',
  'NRSP Microfinance Bank',
  'Apna Microfinance Bank',
];

function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length > 4) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return digits;
}

type DocArtType = 'cnicFront' | 'cnicBack' | 'selfie' | 'bill';

function DocIllustration({ type }: { type: DocArtType }) {
  if (type === 'cnicFront') {
    return (
      <svg viewBox="0 0 96 64" className="w-full h-full">
        <defs>
          <linearGradient id="bgCF" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F3FBF6" />
            <stop offset="100%" stopColor="#D3ECDC" />
          </linearGradient>
          <linearGradient id="cardCF" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EEF6EA" />
            <stop offset="50%" stopColor="#D9ECD6" />
            <stop offset="100%" stopColor="#C3E0C6" />
          </linearGradient>
        </defs>
        <rect width="96" height="64" fill="url(#bgCF)" />
        <rect x="6" y="7" width="84" height="50" rx="5" fill="url(#cardCF)" stroke="#B9D6BC" />
        <circle cx="17" cy="17" r="5" fill="#D3EAD6" stroke="#2F7D4B" strokeWidth="1" />
        <circle cx="17" cy="17" r="2.2" fill="#2F7D4B" />
        <text x="25" y="16" fontSize="5.2" fontWeight="800" fill="#111">PAKISTAN</text>
        <text x="25" y="21.5" fontSize="3.2" fill="#222">National Identity Card</text>
        <rect x="74" y="11" width="12" height="8.5" fill="#0B6B3A" />
        <rect x="74" y="11" width="3" height="8.5" fill="#fff" />
        <circle cx="81.5" cy="15.2" r="2.2" fill="#fff" />
        <circle cx="82.3" cy="14.8" r="1.9" fill="#0B6B3A" />
        <rect x="11" y="27" width="11" height="8" rx="1.8" fill="#E8C766" stroke="#B89028" strokeWidth="0.6" />
        <rect x="65" y="23" width="20" height="25" rx="1.5" fill="#ECECEC" />
        <circle cx="75" cy="31.5" r="4.8" fill="#707782" />
        <path d="M67 48 C67 39, 83 39, 83 48 Z" fill="#707782" />
        <rect x="26" y="27" width="28" height="2.6" rx="1" fill="#9AA6A0" />
        <rect x="26" y="33" width="24" height="2.6" rx="1" fill="#9AA6A0" />
        <text x="26" y="47" fontSize="4.2" fontWeight="700" fontFamily="monospace" fill="#111">00000-0000000-0</text>
      </svg>
    );
  }
  if (type === 'cnicBack') {
    return (
      <svg viewBox="0 0 96 64" className="w-full h-full">
        <rect width="96" height="64" fill="#E7F6EE" />
        <rect x="6" y="7" width="84" height="50" rx="5" fill="#DDEFE0" stroke="#B9D6BC" />
        <rect x="11" y="12" width="52" height="20" fill="#fff" />
        {Array.from({ length: 14 }).map((_, i) => (
          <rect key={i} x={14 + i * 3.4} y="15" width={i % 2 === 0 ? 1.8 : 1} height="14" fill="#1F2937" />
        ))}
        <rect x="74" y="12" width="12" height="8.5" fill="#0B6B3A" />
        <rect x="74" y="12" width="3" height="8.5" fill="#fff" />
        <rect x="6" y="39" width="84" height="18" rx="4" fill="#E6E9E7" />
        <text x="11" y="45" fontSize="3.6" fontFamily="monospace" fill="#1F2937">I&lt;PAK0000000000000&lt;&lt;&lt;</text>
        <text x="11" y="50" fontSize="3.6" fontFamily="monospace" fill="#1F2937">0000000M0000000PAK&lt;&lt;&lt;</text>
        <text x="11" y="55" fontSize="3.6" fontFamily="monospace" fill="#1F2937">SURNAME&lt;&lt;GIVEN&lt;NAME&lt;&lt;</text>
      </svg>
    );
  }
  if (type === 'selfie') {
    return (
      <svg viewBox="0 0 96 64" className="w-full h-full">
        <defs>
          <linearGradient id="bgS" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F3FBF6" />
            <stop offset="100%" stopColor="#D3ECDC" />
          </linearGradient>
        </defs>
        <rect width="96" height="64" fill="url(#bgS)" />
        <ellipse cx="48" cy="61" rx="25" ry="16" fill="#15803D" />
        <ellipse cx="48" cy="30" rx="12.5" ry="14" fill="#DFA57D" />
        <path d="M35.5 26 C35.5 13, 60.5 13, 60.5 26 Z" fill="#1B1B1F" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 64" className="w-full h-full">
      <rect width="96" height="64" fill="#E4F0EA" />
      <rect x="0" y="54" width="96" height="10" fill="#C9E6D3" />
      <line x1="12" y1="10" x2="6" y2="54" stroke="#7F9A90" strokeWidth="1" />
      <line x1="12" y1="10" x2="18" y2="54" stroke="#7F9A90" strokeWidth="1" />
      <line x1="84" y1="10" x2="78" y2="54" stroke="#7F9A90" strokeWidth="1" />
      <line x1="84" y1="10" x2="90" y2="54" stroke="#7F9A90" strokeWidth="1" />
      <line x1="12" y1="16" x2="84" y2="16" stroke="#7F9A90" strokeOpacity="0.45" />
      <g transform="rotate(-3 48 32)">
        <rect x="24" y="8" width="48" height="48" rx="3" fill="#fff" stroke="#D5E6DC" />
        <polygon points="32,12 28,19 31,19 29,25 35,17 32,17" fill="#F5B301" />
        <text x="37" y="18.5" fontSize="4.6" fontWeight="800" fill="#047857">Electricity Bill</text>
        <rect x="29" y="27" width="38" height="2.2" rx="1" fill="#CBD5E1" />
        <rect x="29" y="32" width="38" height="2.2" rx="1" fill="#CBD5E1" />
        <rect x="29" y="37" width="32" height="2.2" rx="1" fill="#CBD5E1" />
        <rect x="29" y="43" width="38" height="5" rx="1.5" fill="#D1FAE5" />
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={30 + i * 3.6} y="50" width="1.5" height="3.2" fill="#1F2937" />
        ))}
      </g>
    </svg>
  );
}

function CornerBrackets() {
  return (
    <>
      <span className="absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 border-[#10B981] rounded-tl-[4px] pointer-events-none" />
      <span className="absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 border-[#10B981] rounded-tr-[4px] pointer-events-none" />
      <span className="absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 border-[#10B981] rounded-bl-[4px] pointer-events-none" />
      <span className="absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-[#10B981] rounded-br-[4px] pointer-events-none" />
    </>
  );
}

export function ApplyLoanPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loanId, setLoanId] = useState<string | null>(null);

  // Step 0: Personal info & docs
  const [name, setName] = useState(profile?.name || '');
  const [cnic, setCnic] = useState(profile?.cnic ? formatCnic(profile.cnic) : '');
  const [phone, setPhone] = useState(profile?.phone ? formatPhoneMask(profile.phone) : '');
  const [cnicFront, setCnicFront] = useState<File | null>(null);
  const [cnicBack, setCnicBack] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [bill, setBill] = useState<File | null>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [docsDirty, setDocsDirty] = useState(false);
  const uploadPromiseRef = useRef<Promise<Record<string, string> | null> | null>(null);
  const uploadedUrlsRef = useRef<Record<string, string>>({});

  // Step 1: Additional info
  const [maritalStatus, setMaritalStatus] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [educationLevel, setEducationLevel] = useState('');

  // Step 2: Loan amount
  const [selectedAmount, setSelectedAmount] = useState(100_000);
  const [isCustomAmount, setIsCustomAmount] = useState(false);
  const [customAmountText, setCustomAmountText] = useState('');

  // Step 3: Loan type
  const [loanType, setLoanType] = useState('');

  // Step 4: Guarantor
  const [gName, setGName] = useState('');
  const [gPhone, setGPhone] = useState('');

  // Step 5: Bank
  const [bankName, setBankName] = useState('');
  const [accTitle, setAccTitle] = useState('');
  const [accNumber, setAccNumber] = useState('');

  const headerGroup = step === 0 ? 0 : step === 1 ? 1 : step === 2 || step === 3 ? 2 : 3;

  const isStepValid = useMemo(() => {
    switch (step) {
      case 0:
        return (
          name.trim().length > 2 &&
          cleanDigits(cnic).length === 13 &&
          /^03\d{2}-\d{7}$/.test(phone) &&
          !!cnicFront &&
          !!cnicBack &&
          !!selfie &&
          !!bill
        );
      case 1:
        return Boolean(maritalStatus && employmentStatus && monthlyIncome && educationLevel);
      case 2:
        return selectedAmount > 0 && selectedAmount <= 10_000_000;
      case 3:
        return Boolean(loanType);
      case 4:
        return gName.trim().length > 2 && /^03\d{2}-\d{7}$/.test(gPhone);
      case 5:
        return Boolean(bankName && accTitle.trim() && accNumber.trim().length >= 8);
      default:
        return false;
    }
  }, [
    step,
    name,
    cnic,
    phone,
    cnicFront,
    cnicBack,
    selfie,
    bill,
    maritalStatus,
    employmentStatus,
    monthlyIncome,
    educationLevel,
    selectedAmount,
    loanType,
    gName,
    gPhone,
    bankName,
    accTitle,
    accNumber,
  ]);

  const setDocFile = (
    key: DocArtType,
    file: File | undefined | null,
    setter: (f: File) => void
  ) => {
    if (!file) return;
    setter(file);
    setDocsDirty(true);
    setPreviews((prev) => ({ ...prev, [key]: URL.createObjectURL(file) }));
  };

  const compressImage = async (file: File): Promise<Blob> => {
    try {
      const bitmap = await createImageBitmap(file);
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, w, h);
      return await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b || file), 'image/jpeg', 0.72)
      );
    } catch {
      return file;
    }
  };

  const uploadInBackground = (docId: string) => {
    if (!user || !cnicFront || !cnicBack || !bill || !selfie) return;
    const uploadOne = async (f: File, tag: string) => {
      const blob = await compressImage(f);
      const r = ref(storage, `loan_docs/${user.uid}/${Date.now()}_${tag}.jpg`);
      await uploadBytes(r, blob, { contentType: 'image/jpeg' });
      return getDownloadURL(r);
    };
    const promise = Promise.all([
      uploadOne(cnicFront, 'front'),
      uploadOne(cnicBack, 'back'),
      uploadOne(bill, 'bill'),
      uploadOne(selfie, 'selfie'),
    ])
      .then(async ([f, b, bl, s]) => {
        const urls = { cnicFront: f, cnicBack: b, bill: bl, selfie: s };
        uploadedUrlsRef.current = urls;
        await updateDoc(doc(db, 'loan_applications', docId), urls).catch(() => {});
        return urls;
      })
      .catch((err) => {
        console.error('Document upload error:', err);
        showToast('Document upload is retrying — keep this page open.', 'info');
        return null;
      });
    uploadPromiseRef.current = promise;
  };

  const scrollTop = () => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

  const handleBack = () => {
    if (step > 0) {
      setStep((s) => s - 1);
      scrollTop();
    } else {
      navigate(-1);
    }
  };

  const handleNext = async () => {
    if (!isStepValid) {
      showToast('Please complete all required fields to continue.', 'error');
      return;
    }
    if (!user) return;
    setLoading(true);

    try {
      const period = getLoanPeriodMonths(selectedAmount);
      const monthly = getMonthlyInstallment(selectedAmount);

      if (step === 0) {
        if (!loanId) {
          const newDoc = doc(collection(db, 'loan_applications'));
          setLoanId(newDoc.id);
          await setDoc(newDoc, {
            uid: user.uid,
            userId: user.uid,
            email: user.email || '',
            name: name.trim(),
            cnic: cnic.trim(),
            phone: phone.trim(),
            // Match Android APKs: status='pending' without isSubmitted:false so Admin
            // shows it immediately while AutoDispatcher still waits for bank+amount on Step 5.
            status: 'pending',
            source: 'web',
            createdAt: serverTimestamp(),
            submittedAt: serverTimestamp(),
          });
          uploadInBackground(newDoc.id);
          setDocsDirty(false);
        } else {
          await setDoc(
            doc(db, 'loan_applications', loanId),
            {
              uid: user.uid,
              userId: user.uid,
              name: name.trim(),
              cnic: cnic.trim(),
              phone: phone.trim(),
            },
            { merge: true }
          );
          if (docsDirty) {
            uploadInBackground(loanId);
            setDocsDirty(false);
          }
        }
      } else if (step === 1 && loanId) {
        await setDoc(
          doc(db, 'loan_applications', loanId),
          {
            education: educationLevel,
            maritalStatus,
            jobType: employmentStatus,
            income: monthlyIncome,
          },
          { merge: true }
        );
      } else if (step === 3 && loanId) {
        await setDoc(
          doc(db, 'loan_applications', loanId),
          {
            loanType,
            loanAmount: selectedAmount,
            monthlyInstallment: monthly,
            loanPeriod: `${period} months`,
            interest: '0%',
          },
          { merge: true }
        );
      } else if (step === 5) {
        // Ensure we always have a target doc ID even if state was reset
        const targetId = loanId || doc(collection(db, 'loan_applications')).id;
        if (!loanId) {
          setLoanId(targetId);
          uploadInBackground(targetId);
        }

        // Wait up to 10s for in-flight image uploads so Admin receives all 4 doc URLs
        let docUrls = uploadedUrlsRef.current;
        if (uploadPromiseRef.current && Object.keys(docUrls).length < 4) {
          const race = await Promise.race([
            uploadPromiseRef.current,
            new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 10_000)),
          ]);
          if (race) docUrls = race;
        }

        await setDoc(
          doc(db, 'loan_applications', targetId),
          {
            uid: user.uid,
            userId: user.uid,
            email: user.email || '',
            name: name.trim(),
            cnic: cnic.trim(),
            phone: phone.trim(),
            education: educationLevel,
            maritalStatus,
            jobType: employmentStatus,
            income: monthlyIncome,
            loanType,
            loanAmount: selectedAmount,
            monthlyInstallment: monthly,
            loanPeriod: `${period} months`,
            interest: '0%',
            guarantorName: gName.trim(),
            guarantorPhone: gPhone.trim(),
            bankName,
            accountTitle: accTitle.trim(),
            accountNumber: accNumber.trim(),
            ...docUrls,
            status: 'pending',
            isSubmitted: true,
            step4Completed: true,
            source: 'web',
            createdAt: serverTimestamp(),
            submittedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        navigate('/loan-success', {
          replace: true,
          state: {
            loanId: targetId,
            requestedAmount: selectedAmount,
            loanType,
            submittedAt: new Date().toISOString(),
          },
        });
        return;
      }

      setStep((s) => s + 1);
      scrollTop();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Something went wrong', 'error');
    } finally {
      setLoading(false);
    }
  };

  const validAmount = selectedAmount > 0 && selectedAmount <= 10_000_000;
  const months = validAmount ? getLoanPeriodMonths(selectedAmount) : 0;
  const monthly = validAmount ? getMonthlyInstallment(selectedAmount) : 0;
  const years = Math.floor(months / 12);
  let sliderIdx = AMOUNTS.indexOf(selectedAmount);
  if (sliderIdx < 0) {
    sliderIdx = AMOUNTS.findIndex((a) => a >= selectedAmount);
    if (sliderIdx < 0) sliderIdx = AMOUNTS.length - 1;
  }

  const idCount = [cnicFront, cnicBack, selfie].filter(Boolean).length;
  const billCount = bill ? 1 : 0;

  return (
    <MobileShell bg="bg-gradient-to-b from-[#E3F7EC] via-[#F4FCF8] to-white">
      {/* Compact Header + 4-Step Stepper (exact match to com.akhuwat.akhuwatguidanceapp) */}
      <header className="shrink-0 bg-gradient-to-br from-[#12944A] via-[#0B7A43] to-[#065F46] rounded-b-[24px] shadow-[0_8px_18px_rgba(4,120,85,0.26)] px-3.5 pt-2.5 pb-3.5 pt-safe text-white z-20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            className="w-[34px] h-[34px] rounded-[11px] bg-white/15 border border-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[19px] font-extrabold leading-tight">Apply for Loan</h1>
            <p className="text-[11.5px] text-[#C9F2DC]">Interest-Free Financing</p>
          </div>
        </div>

        {/* 4-Step Progress Stepper */}
        <div className="mt-3 relative px-2">
          <div className="absolute top-[15px] left-[29px] right-[29px] h-[2.5px] bg-white/25 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${(headerGroup / 3) * 100}%` }}
            />
          </div>
          <div className="relative flex justify-between">
            {['Personal', 'Details', 'Loan', 'Bank'].map((label, i) => {
              const done = i < headerGroup;
              const current = i === headerGroup;
              return (
                <div key={label} className="w-[58px] flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-extrabold border transition ${
                      current
                        ? 'bg-white text-[#047857] border-white'
                        : done
                        ? 'bg-[#D1FAE5] text-[#047857] border-white'
                        : 'bg-white/25 text-white border-white/30'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" strokeWidth={3} /> : i + 1}
                  </div>
                  <span
                    className={`mt-1 text-[11px] ${
                      current ? 'font-bold text-white' : 'font-medium text-white/75'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Step Content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto app-scroll px-3 py-2.5 pb-6 space-y-2.5">
        {/* STEP 0: Personal Info & Documents */}
        {step === 0 && (
          <div className="space-y-2.5 animate-fade-in">
            <Card>
              <SectionHeader icon={IdCard} title="PERSONAL INFORMATION" />
              <div className="space-y-2">
                <InputRow
                  label="Full Name"
                  icon={User}
                  value={name}
                  onChange={setName}
                  placeholder="As on your CNIC"
                />
                <InputRow
                  label="CNIC Number"
                  icon={CreditCard}
                  value={cnic}
                  onChange={(v) => setCnic(formatCnic(v))}
                  placeholder="00000-0000000-0"
                  inputMode="numeric"
                />
                <InputRow
                  label="Mobile Number"
                  icon={Phone}
                  value={phone}
                  onChange={(v) => setPhone(formatPhoneMask(v))}
                  placeholder="03XX-XXXXXXX"
                  inputMode="numeric"
                />
              </div>
            </Card>

            <Card className="pb-1">
              <SectionHeader
                icon={ShieldCheck}
                title="IDENTITY VERIFICATION"
                trailing={<CountPill done={idCount} total={3} />}
              />
              <DocRow
                title="CNIC Front Side"
                subtitle="Capture front of your CNIC"
                icon={CreditCard}
                art="cnicFront"
                preview={previews.cnicFront}
                onPick={(f) => setDocFile('cnicFront', f, setCnicFront)}
              />
              <DocRow
                title="CNIC Back Side"
                subtitle="Capture back of your CNIC"
                icon={QrCode}
                art="cnicBack"
                preview={previews.cnicBack}
                onPick={(f) => setDocFile('cnicBack', f, setCnicBack)}
              />
              <DocRow
                title="Capture Selfie"
                subtitle="Take a clear live selfie"
                icon={Camera}
                art="selfie"
                preview={previews.selfie}
                capture="user"
                onPick={(f) => setDocFile('selfie', f, setSelfie)}
              />
            </Card>

            <Card className="pb-1">
              <SectionHeader
                icon={Zap}
                title="ELECTRICITY BILL"
                trailing={<CountPill done={billCount} total={1} />}
              />
              <DocRow
                title="Electricity Bill"
                subtitle="Capture your latest bill"
                icon={Receipt}
                art="bill"
                preview={previews.bill}
                onPick={(f) => setDocFile('bill', f, setBill)}
              />
            </Card>
          </div>
        )}

        {/* STEP 1: Additional Information (Chip Groups) */}
        {step === 1 && (
          <Card className="animate-fade-in space-y-3">
            <SectionHeader icon={ClipboardList} title="ADDITIONAL INFORMATION" />
            <ChipGroup
              label="Select Marital Status"
              icon={Heart}
              options={['Single', 'Married', 'Divorced']}
              selected={maritalStatus}
              onSelect={setMaritalStatus}
            />
            <ChipGroup
              label="Select Employment Status"
              icon={Briefcase}
              options={['Student', 'No job', 'Business', 'Self employed', 'Salaried']}
              selected={employmentStatus}
              onSelect={setEmploymentStatus}
            />
            <ChipGroup
              label="Select Monthly Income"
              icon={Banknote}
              options={['20,000', '30,000', '50,000', '60,000', '80,000', '100,000 Above']}
              selected={monthlyIncome}
              onSelect={setMonthlyIncome}
            />
            <ChipGroup
              label="Select Education Level"
              icon={GraduationCap}
              options={[
                'Primary school',
                'Middle school',
                'Secondary School',
                'Intermediate',
                'Undergraduate above',
              ]}
              selected={educationLevel}
              onSelect={setEducationLevel}
            />
          </Card>
        )}

        {/* STEP 2: Loan Amount + Live Summary */}
        {step === 2 && (
          <div className="space-y-2.5 animate-fade-in">
            <Card>
              <SectionHeader
                icon={Calculator}
                title="SELECT LOAN AMOUNT"
                trailing={<span className="text-[11px] text-[#3F7A66]">Choose desired amount</span>}
              />
              <div className="py-1 flex items-baseline justify-center gap-1.5">
                <span className="text-base font-bold text-[#5B7F72]">PKR</span>
                <span className="text-[32px] font-extrabold text-[#047857] tracking-tight">
                  {formatNumber(selectedAmount)}
                </span>
              </div>

              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = Math.max(0, sliderIdx - 1);
                    setIsCustomAmount(false);
                    setSelectedAmount(AMOUNTS[nextIdx]);
                    setCustomAmountText('');
                  }}
                  className="w-8 h-8 rounded-full bg-[#F0FDF4] border border-[#A7F3D0] text-[#047857] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={AMOUNTS.length - 1}
                  step={1}
                  value={sliderIdx}
                  onChange={(e) => {
                    setIsCustomAmount(false);
                    setSelectedAmount(AMOUNTS[Number(e.target.value)]);
                    setCustomAmountText('');
                  }}
                  className="flex-1 accent-[#047857] h-2 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = Math.min(AMOUNTS.length - 1, sliderIdx + 1);
                    setIsCustomAmount(false);
                    setSelectedAmount(AMOUNTS[nextIdx]);
                    setCustomAmountText('');
                  }}
                  className="w-8 h-8 rounded-full bg-[#F0FDF4] border border-[#A7F3D0] text-[#047857] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {AMOUNTS.map((amt) => {
                  const sel = !isCustomAmount && selectedAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setIsCustomAmount(false);
                        setSelectedAmount(amt);
                        setCustomAmountText('');
                      }}
                      className={`relative py-2.5 rounded-xl text-[12px] font-bold border transition cursor-pointer ${
                        sel
                          ? 'bg-gradient-to-br from-[#10B981] to-[#047857] text-white border-[#10B981] shadow-[0_4px_10px_rgba(16,185,129,0.35)]'
                          : 'bg-[#F8FCFA] text-[#064E3B] border-[#D1FAE5]'
                      }`}
                    >
                      {formatNumber(amt)}
                      {sel && (
                        <span className="absolute -top-1.5 -right-1.5 w-[18px] h-[18px] rounded-full bg-[#047857] border-[1.5px] border-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !isCustomAmount;
                  setIsCustomAmount(next);
                  if (next) {
                    setSelectedAmount(Number(cleanDigits(customAmountText)) || 0);
                  }
                }}
                className={`mt-3 w-full py-2.5 rounded-xl border text-[13px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isCustomAmount
                    ? 'bg-gradient-to-br from-[#10B981] to-[#065F46] text-white border-[#6EE7B7]'
                    : 'bg-white text-[#065F46] border-[#A7F3D0]'
                }`}
              >
                <FileEdit className="w-4 h-4" />
                Enter Custom Amount
              </button>

              {isCustomAmount && (
                <div className="mt-2.5">
                  <InputRow
                    label="Custom Amount (PKR)"
                    icon={FileEdit}
                    value={customAmountText}
                    onChange={(v) => {
                      const d = cleanDigits(v);
                      setCustomAmountText(d);
                      setSelectedAmount(Number(d) || 0);
                    }}
                    placeholder="e.g. 750000 (Max 10,000,000)"
                    inputMode="numeric"
                  />
                  {selectedAmount > 10_000_000 && (
                    <p className="mt-1 text-[11.5px] font-semibold text-red-600">
                      Loan amount cannot be greater than PKR 10,000,000.
                    </p>
                  )}
                </div>
              )}
            </Card>

            {/* Live Emerald Summary Card */}
            <Card>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#047857] to-[#10B981] text-white text-[12px] font-extrabold">
                  ✓ 0% Interest
                </span>
                <span className="text-[12px] text-[#3F7A66]">Interest-free financing</span>
              </div>

              <div className="mt-2.5 rounded-[14px] bg-gradient-to-br from-[#10B981]/85 to-[#064E3B]/90 px-3 py-3 text-center">
                <p className="text-[11.5px] text-[#D1FAE5]">Monthly Installment</p>
                <p className="text-[24px] font-extrabold text-[#FFF7C2] leading-tight mt-0.5">
                  {formatPKR(monthly)}
                </p>
                <p className="text-[11.5px] text-[#D1FAE5] mt-0.5">
                  {validAmount
                    ? `per month for ${months} months (${years} ${years === 1 ? 'Year' : 'Years'})`
                    : 'per month'}
                </p>
              </div>

              <div className="mt-2 divide-y divide-[#9BE7C4]/45 text-[13px]">
                <div className="py-2 flex justify-between">
                  <span className="text-[#064E3B]">Selected Loan Amount</span>
                  <b className="text-[#047857]">{formatPKR(selectedAmount)}</b>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#064E3B]">Loan Duration</span>
                  <b className="text-[#047857]">
                    {validAmount
                      ? `${months} Months (${years} ${years === 1 ? 'Year' : 'Years'})`
                      : '0 Months'}
                  </b>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#064E3B]">Total Repayment</span>
                  <b className="text-[#047857]">{formatPKR(selectedAmount)}</b>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* STEP 3: Loan Type */}
        {step === 3 && (
          <Card className="animate-fade-in">
            <SectionHeader icon={Landmark} title="SELECT LOAN TYPE" />
            <div className="grid grid-cols-2 gap-2.5">
              {LOAN_TYPE_CARDS.map((item) => {
                const sel = loanType === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setLoanType(item.label)}
                    className={`py-4 px-2 rounded-[14px] border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                      sel
                        ? 'bg-gradient-to-br from-[#10B981] to-[#065F46] text-white border-[#6EE7B7] shadow-sm'
                        : 'bg-white text-[#065F46] border-[#A7F3D0]'
                    }`}
                  >
                    <span className="text-2xl">{item.emoji}</span>
                    <span className="text-[13px] font-semibold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {/* STEP 4: Guarantor Details */}
        {step === 4 && (
          <Card className="animate-fade-in space-y-2.5">
            <SectionHeader icon={Handshake} title="GUARANTOR DETAILS" />
            <InputRow
              label="Guarantor Full Name"
              icon={User}
              value={gName}
              onChange={setGName}
              placeholder="Full name"
            />
            <InputRow
              label="Guarantor Mobile Number"
              icon={Phone}
              value={gPhone}
              onChange={(v) => setGPhone(formatPhoneMask(v))}
              placeholder="03XX-XXXXXXX"
              inputMode="numeric"
            />
          </Card>
        )}

        {/* STEP 5: Bank Details */}
        {step === 5 && (
          <Card className="animate-fade-in space-y-2.5">
            <SectionHeader icon={Wallet} title="BANK DETAILS" />
            <div>
              <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#2F7D62] mb-1">
                <Landmark className="w-3.5 h-3.5 text-[#047857]" />
                Bank Name
              </label>
              <div className="h-[44px] rounded-xl bg-white border border-[#A7F3D0] px-2.5 flex items-center gap-2">
                <Landmark className="w-[18px] h-[18px] text-[#047857] shrink-0" />
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="flex-1 bg-transparent text-[14px] text-[#064E3B] outline-none"
                >
                  <option value="">Select bank</option>
                  {BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <InputRow
              label="Account Title"
              icon={User}
              value={accTitle}
              onChange={setAccTitle}
              placeholder="Account holder name"
            />
            <InputRow
              label="Account Number / IBAN"
              icon={BadgeCheck}
              value={accNumber}
              onChange={setAccNumber}
              placeholder="Minimum 8 characters"
            />
          </Card>
        )}
      </div>

      {/* Fixed Compact Bottom Bar */}
      <div className="shrink-0 bg-white px-3.5 pt-2 pb-2 pb-safe shadow-[0_-3px_10px_rgba(0,0,0,0.08)] z-20">
        <button
          type="button"
          onClick={handleNext}
          disabled={loading}
          className={`w-full h-[46px] rounded-[14px] bg-gradient-to-r from-[#047857] via-[#10B981] to-[#34D399] text-white font-bold text-[15.5px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
            isStepValid && !loading
              ? 'opacity-100 shadow-[0_5px_14px_rgba(16,185,129,0.4)]'
              : 'opacity-45'
          }`}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : step === 5 ? (
            <>
              <span>Submit Application</span>
              <CheckCircle2 className="w-[18px] h-[18px]" />
            </>
          ) : (
            <>
              <span>Next</span>
              <ArrowRight className="w-[18px] h-[18px]" />
            </>
          )}
        </button>
      </div>
    </MobileShell>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`bg-white/95 rounded-[18px] border border-[#C7ECD9] shadow-[0_6px_16px_rgba(4,120,85,0.09)] p-3 ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  trailing,
}: {
  icon: typeof User;
  title: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <div className="w-6 h-6 rounded-[7px] bg-gradient-to-br from-[#34D399] to-[#047857] text-white flex items-center justify-center shrink-0">
        <Icon className="w-3.5 h-3.5" />
      </div>
      <span className="flex-1 text-[12.5px] font-extrabold tracking-[0.04em] text-[#064E3B] truncate">
        {title}
      </span>
      {trailing}
    </div>
  );
}

function CountPill({ done, total }: { done: number; total: number }) {
  const ok = done === total;
  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
        ok ? 'bg-[#10B981] text-white' : 'bg-[#E7F6EE] text-[#047857]'
      }`}
    >
      {ok ? `✓ ${done}/${total} Done` : `${done}/${total} Done`}
    </span>
  );
}

function InputRow({
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  icon: typeof User;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  inputMode?: 'text' | 'numeric' | 'tel';
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#2F7D62] mb-1">
        <Icon className="w-3.5 h-3.5 text-[#047857]" />
        {label}
      </label>
      <div className="h-[44px] rounded-xl bg-white border border-[#A7F3D0] px-2.5 flex items-center gap-2 focus-within:border-[#047857] focus-within:ring-1 focus-within:ring-[#10B981]/40">
        <Icon className="w-[18px] h-[18px] text-[#047857] shrink-0" />
        <input
          type="text"
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-[14.5px] font-medium text-[#064E3B] placeholder:text-[#6B9F8A] outline-none"
        />
      </div>
    </div>
  );
}

function DocRow({
  title,
  subtitle,
  icon: Icon,
  art,
  preview,
  capture = 'environment',
  onPick,
}: {
  title: string;
  subtitle: string;
  icon: typeof Camera;
  art: DocArtType;
  preview?: string;
  capture?: 'environment' | 'user';
  onPick: (f?: File | null) => void;
}) {
  return (
    <label className="border-t border-[#C7ECD9] py-2 flex items-center gap-2.5 cursor-pointer block">
      <div className="w-[96px] h-[64px] rounded-[10px] bg-[#EEF8F2] border border-[#C7ECD9] overflow-hidden relative shrink-0">
        {preview ? (
          <img src={preview} alt={title} className="w-full h-full object-cover" />
        ) : (
          <DocIllustration type={art} />
        )}
        <CornerBrackets />
        {preview && (
          <span className="absolute top-1 right-1 w-[22px] h-[22px] rounded-full bg-[#10B981] text-white flex items-center justify-center shadow">
            <Check className="w-3.5 h-3.5" strokeWidth={3} />
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5 text-[#047857] shrink-0" />
          <span className="text-[13.5px] font-bold text-[#064E3B] truncate">{title}</span>
        </div>
        <p className="text-[11px] text-[#3F7A66] mt-0.5 truncate">{subtitle}</p>
        <div className="mt-1.5 h-[34px] rounded-[10px] bg-gradient-to-r from-[#047857] to-[#10B981] text-white text-[12px] font-bold flex items-center justify-center gap-1.5">
          <Camera className="w-3.5 h-3.5" />
          {preview ? 'Retake · Capture' : 'Capture & Upload'}
        </div>
      </div>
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

function ChipGroup({
  label,
  icon: Icon,
  options,
  selected,
  onSelect,
}: {
  label: string;
  icon: typeof User;
  options: string[];
  selected: string;
  onSelect: (v: string) => void;
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#2F7D62] mb-1.5">
        <Icon className="w-3.5 h-3.5 text-[#047857]" />
        {label}
      </label>
      <div className="flex flex-wrap gap-[7px]">
        {options.map((opt) => {
          const isSel = selected === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onSelect(opt)}
              className={`px-3 py-2 rounded-[11px] text-[13px] border transition cursor-pointer ${
                isSel
                  ? 'bg-gradient-to-r from-[#10B981] to-[#047857] text-white border-[#6EE7B7] font-semibold'
                  : 'bg-white text-[#065F46] border-[#A7F3D0] font-medium'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
