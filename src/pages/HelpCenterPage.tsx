import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  ChevronRight,
  Headphones,
  HelpCircle,
  Mail,
  MessageCircle,
  MessageSquareWarning,
  Phone,
} from 'lucide-react';
import { db } from '../firebase';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { normalizePhoneForWhatsApp } from '../lib/utils';

export function HelpCenterPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('03287908091');
  const [whatsapp, setWhatsapp] = useState('03287908091');
  const [email, setEmail] = useState('info@akhuwat.com.pk');

  useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'help_center'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        if (d.phone) setPhone(String(d.phone));
        if (d.whatsapp) setWhatsapp(String(d.whatsapp));
        if (d.email) setEmail(String(d.email));
      },
      () => {}
    );
  }, []);

  return (
    <MobileShell>
      <PageHeader title="Help Center" subtitle="24/7 Customer Support" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#0B7A3B] to-[#17A856] text-white p-5 text-center shadow-md">
          <div className="w-14 h-14 rounded-full bg-white/15 mx-auto flex items-center justify-center">
            <Headphones className="w-7 h-7" />
          </div>
          <h2 className="mt-3 text-base font-extrabold">24/7 Customer Support</h2>
          <p className="text-xs text-emerald-100 mt-1">We are here to assist you anytime</p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => navigate('/chat')}
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#0B7A3B] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-gray-900">Live Support Chat</p>
              <p className="text-[11px] text-gray-500">Chat directly with our team</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>

          <a
            href={`tel:${phone}`}
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3"
          >
            <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-gray-900">Call Helpline</p>
              <p className="text-[11px] text-gray-500">{phone}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </a>

          <a
            href={`https://wa.me/${normalizePhoneForWhatsApp(whatsapp)}?text=Hello%20Akhuwat%20Support`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3"
          >
            <div className="w-11 h-11 rounded-full bg-[#25D366]/15 text-[#128C7E] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-gray-900">WhatsApp Support</p>
              <p className="text-[11px] text-gray-500">{whatsapp}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </a>

          <a
            href={`mailto:${email}?subject=Support`}
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3"
          >
            <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-gray-900">Email Support</p>
              <p className="text-[11px] text-gray-500">{email}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </a>

          <button
            type="button"
            onClick={() => navigate('/complaints')}
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-gray-900">Submit a Complaint</p>
              <p className="text-[11px] text-gray-500">Report an issue with proof</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/faq')}
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-gray-900">Frequently Asked Questions</p>
              <p className="text-[11px] text-gray-500">Quick answers to common queries</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
