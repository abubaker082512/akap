import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { cleanDigits } from '../lib/utils';
import type { PolicySection, PrivacyPolicyData } from '../types';

export type InfoKind = 'about' | 'contact' | 'faq' | 'terms' | 'privacy';

const DEFAULT_PRIVACY: PrivacyPolicyData = {
  title: 'Privacy Policy',
  lastUpdated: 'January 2026',
  sections: [
    {
      title: 'Information Collection',
      content:
        'We collect personal information that you provide when applying for loans, including your name, CNIC number, contact details, photographs, and financial information. This data is essential for processing your loan application.',
    },
    {
      title: 'Use of Information',
      content:
        'Your information is used solely for loan processing, verification, and communication purposes. We do not sell, trade, or rent your personal information to third parties.',
    },
    {
      title: 'Data Security',
      content:
        'We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. All data is encrypted and stored securely.',
    },
    {
      title: 'Information Sharing',
      content:
        'We may share your information with regulatory authorities as required by law, credit bureaus for verification, and partner organizations involved in loan disbursement.',
    },
    {
      title: 'Your Rights',
      content:
        'You have the right to access, correct, or delete your personal information. You may also withdraw consent for data processing, subject to legal obligations.',
    },
    {
      title: 'Contact Us',
      content:
        'For privacy-related inquiries, please contact us at info@akhuwat.com.pk or call 021-383-84-036.',
    },
  ],
};

const FAQ_ITEMS: PolicySection[] = [
  {
    title: 'Is there any interest on Akhuwat loans?',
    content:
      'No. All loans offered under the Qarz-e-Hasna model are 100% interest-free (0% markup). You repay only the principal amount in easy monthly installments.',
  },
  {
    title: 'What documents are required to apply?',
    content:
      'You need a valid CNIC (front and back photos), a recent utility bill photo, a live selfie, active mobile number, guarantor details, and bank/wallet account details.',
  },
  {
    title: 'What is the maximum loan amount and tenure?',
    content:
      'Loan amounts range from PKR 50,000 up to PKR 10,000,000 (1 Crore), with repayment tenures up to 30 years (360 months) depending on the loan size.',
  },
  {
    title: 'How can I track my loan application?',
    content:
      'Open "Loan Status" from the Home screen or tap "Loans" in the bottom navigation bar to see real-time status updates.',
  },
  {
    title: 'How do I pay my monthly installment (EMI)?',
    content:
      'Go to "Pay EMI" from the Home screen, send payment to the official account listed there, and upload your payment screenshot for verification.',
  },
];

const TERMS_SECTIONS: PolicySection[] = [
  {
    title: '1. Eligibility',
    content:
      'Applicants must be Pakistani citizens holding a valid CNIC and providing accurate personal, guarantor, and financial information.',
  },
  {
    title: '2. Accuracy of Information',
    content:
      'Submission of false documents or misleading details may result in immediate rejection or cancellation of the application.',
  },
  {
    title: '3. Repayment Commitment',
    content:
      'Borrowers agree to repay the interest-free loan strictly according to the approved monthly installment schedule.',
  },
  {
    title: '4. Verification & Processing',
    content:
      'All loan applications undergo verification before approval and disbursement. Processing times may vary based on verification checks.',
  },
  {
    title: '5. Updates to Terms',
    content:
      'We reserve the right to update these Terms & Conditions to comply with applicable regulations and improve our services.',
  },
];

function parsePolicy(raw: Record<string, unknown> | undefined): PrivacyPolicyData | null {
  if (!raw) return null;
  const sectionsRaw = raw.sections;
  if (!Array.isArray(sectionsRaw) || sectionsRaw.length === 0) return null;
  const sections: PolicySection[] = sectionsRaw
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .map((s) => ({
      title: String(s.title || ''),
      content: String(s.content || ''),
    }))
    .filter((s) => s.title || s.content);
  if (sections.length === 0) return null;
  return {
    title: String(raw.title || 'Privacy Policy'),
    lastUpdated: raw.lastUpdated ? String(raw.lastUpdated) : undefined,
    sections,
  };
}

export function InfoPage({ kind }: { kind: InfoKind }) {
  const { user, profile } = useAuth();
  const [globalPolicy, setGlobalPolicy] = useState<PrivacyPolicyData>(DEFAULT_PRIVACY);
  const [overridePolicy, setOverridePolicy] = useState<PrivacyPolicyData | null>(null);

  useEffect(() => {
    if (kind !== 'privacy') return;

    const u1 = onSnapshot(
      doc(db, 'settings', 'privacy_policy'),
      (snap) => {
        if (!snap.exists()) return;
        const parsed = parsePolicy(snap.data());
        if (parsed) setGlobalPolicy(parsed);
      },
      () => {}
    );

    const u2 = onSnapshot(
      doc(db, 'settings', 'privacy_policy_overrides'),
      (snap) => {
        if (!snap.exists()) {
          setOverridePolicy(null);
          return;
        }
        const overrides = (snap.data()?.overrides || {}) as Record<string, unknown>;
        const cnicKey = profile?.cnic ? `cnic_${cleanDigits(profile.cnic)}` : '';
        const candidate =
          (user?.uid && overrides[user.uid]) ||
          (cnicKey && overrides[cnicKey]) ||
          null;
        setOverridePolicy(
          candidate && typeof candidate === 'object'
            ? parsePolicy(candidate as Record<string, unknown>)
            : null
        );
      },
      () => {}
    );

    return () => {
      u1();
      u2();
    };
  }, [kind, user?.uid, profile?.cnic]);

  const activePolicy = overridePolicy || globalPolicy;

  const meta = {
    about: { title: 'About Akhuwat', subtitle: 'Interest-free microfinance' },
    contact: { title: 'Contact Us', subtitle: 'Official helpline & office' },
    faq: { title: 'FAQs', subtitle: 'Frequently asked questions' },
    terms: { title: 'Terms & Conditions', subtitle: 'Usage & lending policy' },
    privacy: { title: activePolicy.title || 'Privacy Policy', subtitle: 'How we protect your data' },
  }[kind];

  return (
    <MobileShell>
      <PageHeader title={meta.title} subtitle={meta.subtitle} backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-3.5">
        {kind === 'about' && (
          <>
            <div className="bg-white rounded-3xl p-5 border border-gray-100 text-center">
              <img src="/logo.png" alt="Akhuwat" className="w-20 h-20 mx-auto object-contain" />
              <h2 className="mt-3 text-lg font-extrabold text-[#0B7A3B]">Akhuwat Business Info</h2>
              <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                Akhuwat is Pakistan&apos;s pioneering interest-free microfinance initiative built on the spirit of Mawakhat (brotherhood). Our mission is to alleviate poverty by providing dignified Qarz-e-Hasna support to deserving families, entrepreneurs, and students.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-gray-100 text-center">
                <p className="text-xl font-extrabold text-[#0B7A3B]">0%</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Interest Rate</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-gray-100 text-center">
                <p className="text-xl font-extrabold text-[#0B7A3B]">30 Yrs</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Max Tenure</p>
              </div>
            </div>
          </>
        )}

        {kind === 'contact' && (
          <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#0B7A3B] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Helpline</p>
                <a href="tel:021-383-84-036" className="text-sm font-semibold text-[#0B7A3B]">
                  021-383-84-036
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Email</p>
                <a href="mailto:info@akhuwat.com.pk" className="text-sm font-semibold text-blue-600">
                  info@akhuwat.com.pk
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Head Office</p>
                <p className="text-xs text-gray-600 leading-relaxed mt-0.5">
                  19 Civic Center, Sector A2, Township, Lahore, Pakistan.
                </p>
              </div>
            </div>
          </div>
        )}

        {kind === 'faq' &&
          FAQ_ITEMS.map((item) => (
            <div key={item.title} className="bg-white rounded-2xl p-4 border border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">{item.title}</h3>
              <p className="mt-1.5 text-xs text-gray-600 leading-relaxed">{item.content}</p>
            </div>
          ))}

        {kind === 'terms' && (
          <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
            {TERMS_SECTIONS.map((s) => (
              <div key={s.title}>
                <h3 className="text-sm font-bold text-[#0B7A3B]">{s.title}</h3>
                <p className="mt-1 text-xs text-gray-600 leading-relaxed">{s.content}</p>
              </div>
            ))}
          </div>
        )}

        {kind === 'privacy' && (
          <>
            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
              {activePolicy.sections.map((s, i) => (
                <div key={i}>
                  <h3 className="text-sm font-bold text-[#0B7A3B]">{s.title}</h3>
                  <p className="mt-1 text-xs text-gray-600 leading-relaxed whitespace-pre-wrap">
                    {s.content}
                  </p>
                </div>
              ))}
              {activePolicy.lastUpdated && (
                <p className="pt-2 border-t border-gray-100 text-[11px] text-gray-400">
                  Last updated: {activePolicy.lastUpdated}
                </p>
              )}
            </div>
            <div className="bg-emerald-50 rounded-2xl p-3.5 border border-emerald-200 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#0B7A3B] shrink-0" />
              <p className="text-[11px] text-emerald-900 leading-snug">
                Your data is encrypted and protected under our strict privacy policy.
              </p>
            </div>
          </>
        )}
      </div>
    </MobileShell>
  );
}
