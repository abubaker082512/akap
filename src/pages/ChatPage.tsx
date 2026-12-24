import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Download,
  FileSearch,
  FileText,
  HelpCircle,
  IdCard,
  ImagePlus,
  Info,
  Loader2,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Wallet,
  X,
} from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { processBotMessage } from '../lib/chatBot';
import { cleanDigits, normalizePhoneForWhatsApp, toMillis } from '../lib/utils';
import type { ChatMessage, HelpCenterConfig } from '../types';

export function ChatPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [helpConfig, setHelpConfig] = useState<HelpCenterConfig>({
    phone: '03287908091',
    whatsapp: '03287908091',
    email: 'info@akhuwat.com.pk',
    showCallButton: true,
    showWhatsAppButton: true,
  });
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cnicModalOpen, setCnicModalOpen] = useState(false);
  const [cnicInput, setCnicInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'help_center'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const type = String(d.supportActionType || 'call').toLowerCase().trim();
        const showCall =
          typeof d.showCallButton === 'boolean'
            ? d.showCallButton
            : type === 'call' || type === 'both';
        const showWa =
          typeof d.showWhatsAppButton === 'boolean'
            ? d.showWhatsAppButton
            : type === 'whatsapp' || type === 'both';
        setHelpConfig({
          phone: String(d.phone || '03287908091').trim(),
          whatsapp: String(d.whatsapp || d.phone || '03287908091').trim(),
          email: String(d.email || 'info@akhuwat.com.pk').trim(),
          showCallButton: showCall,
          showWhatsAppButton: showWa,
          supportActionType: d.supportActionType,
        });
      },
      () => {}
    );
  }, []);

  useEffect(() => {
    if (!user) return;
    updateDoc(doc(db, 'chats', user.uid), { unreadByUser: false }).catch(() => {});

    const q = query(
      collection(db, 'chats', user.uid, 'messages'),
      orderBy('timestamp', 'asc')
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'> & { deletedBy?: string[] }) }))
          .filter((m) => !(Array.isArray(m.deletedBy) && m.deletedBy.includes(user.uid)));
        setMessages(list);
        scrollToBottom();
      },
      () => {}
    );
  }, [user]);

  const sendBotText = async (uid: string, replyText: string) => {
    await addDoc(collection(db, 'chats', uid, 'messages'), {
      senderId: 'ai',
      text: replyText,
      type: 'text',
      timestamp: serverTimestamp(),
    });
    await setDoc(
      doc(db, 'chats', uid),
      {
        uid,
        lastMessage: replyText.slice(0, 80),
        lastSenderId: 'ai',
        lastTime: serverTimestamp(),
      },
      { merge: true }
    );
  };

  const handleSend = async (predefined?: string) => {
    if (!user) return;
    const msg = (predefined ?? text).trim();
    if (!msg) return;
    if (!predefined) setText('');

    setIsTyping(true);
    try {
      await setDoc(
        doc(db, 'chats', user.uid),
        {
          uid: user.uid,
          userId: user.uid,
          name: profile?.name || user.displayName || 'User',
          email: user.email || '',
          phone: profile?.phone || '',
          lastMessage: msg,
          lastSenderId: user.uid,
          lastTime: serverTimestamp(),
          unreadByAdmin: true,
          unreadByUser: false,
        },
        { merge: true }
      );
      await addDoc(collection(db, 'chats', user.uid, 'messages'), {
        senderId: user.uid,
        text: msg,
        type: 'text',
        timestamp: serverTimestamp(),
      });
      scrollToBottom();

      const botRes = await processBotMessage(msg);
      if (botRes.messages && botRes.messages.length > 0) {
        for (const m of botRes.messages) {
          await sendBotText(user.uid, m.text);
        }
      } else if (botRes.reply) {
        await sendBotText(user.uid, botRes.reply);
      }
      scrollToBottom();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message', 'error');
    } finally {
      setIsTyping(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `chats/${user.uid}/image/${Date.now()}.jpg`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      await setDoc(
        doc(db, 'chats', user.uid),
        {
          uid: user.uid,
          userId: user.uid,
          name: profile?.name || user.displayName || 'User',
          email: user.email || '',
          lastMessage: 'Photo',
          lastSenderId: user.uid,
          lastTime: serverTimestamp(),
          unreadByAdmin: true,
          unreadByUser: false,
        },
        { merge: true }
      );
      await addDoc(collection(db, 'chats', user.uid, 'messages'), {
        senderId: user.uid,
        text: '',
        type: 'image',
        mediaUrl: url,
        timestamp: serverTimestamp(),
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const copyMsg = (value: string) => {
    navigator.clipboard.writeText(value).catch(() => {});
    showToast('Message copied to clipboard', 'success');
  };

  const formatTime = (t: ChatMessage['timestamp']) => {
    const ms = toMillis(t);
    if (!ms) return '';
    const d = new Date(ms);
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const waDigits = normalizePhoneForWhatsApp(helpConfig.whatsapp);

  const suggestions = [
    {
      icon: FileSearch,
      title: 'Check Loan Status',
      subtitle: 'Apna CNIC number share karein',
      onClick: () => setCnicModalOpen(true),
    },
    {
      icon: HelpCircle,
      title: 'How To Apply',
      subtitle: 'Loan apply karne ka tareeqa',
      onClick: () => handleSend('how to apply'),
    },
    {
      icon: MessageSquare,
      title: 'Complaint',
      subtitle: 'Apni shikayat humein bhejein',
      onClick: () => handleSend('complaint'),
    },
    {
      icon: Wallet,
      title: 'Registration Fee',
      subtitle: 'Fee aur process ki maloomat',
      onClick: () => handleSend('registration fee'),
    },
  ];

  return (
    <MobileShell bg="bg-[#F4FAF7]">
      {/* White Verified App Bar matching chat_screen.dart */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200/80 px-2 py-2.5 pt-safe flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#4A4A4A] hover:bg-gray-100 cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="relative w-[42px] h-[42px] shrink-0">
          <img
            src="/logo1.png"
            alt="Akhuwat"
            className="w-full h-full rounded-full object-cover border border-gray-200 bg-white"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/logo.png';
            }}
          />
          <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#25D366] border-[2.5px] border-white" />
        </div>

        <div className="flex-1 min-w-0 ml-1">
          <div className="flex items-center gap-1">
            <span className="text-[16px] font-bold text-[#1A1A1A] leading-tight">Akhuwat</span>
            <BadgeCheck className="w-4 h-4 text-[#1DA1F2] fill-[#1DA1F2]/15" />
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]" />
            <span className="text-[12px] text-[#7A8B8E] leading-none">Online</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pr-1.5">
          {helpConfig.showWhatsAppButton && (
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-[#E8F5E9] flex items-center justify-center text-[#25D366] hover:brightness-95 transition"
              aria-label="WhatsApp Support"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
          )}
          {helpConfig.showCallButton && (
            <a
              href={`tel:${helpConfig.phone}`}
              className="w-10 h-10 rounded-full bg-[#E8F5E9] flex items-center justify-center text-[#21C17C] hover:brightness-95 transition"
              aria-label="Call Support"
            >
              <Phone className="w-5 h-5" />
            </a>
          )}
        </div>
      </header>

      {/* Dotted Background Message List matching DottedBackgroundPainter */}
      <div
        className="flex-1 overflow-y-auto app-scroll px-4 py-5 space-y-3"
        style={{
          backgroundImage: 'radial-gradient(rgba(203, 227, 214, 0.75) 1.4px, transparent 1.4px)',
          backgroundSize: '30px 30px',
        }}
      >
        {/* Today pill */}
        <div className="flex justify-center">
          <span className="px-4 py-1.5 rounded-full bg-white border border-gray-200 text-[#7A8B8E] text-[12px] font-medium">
            Today
          </span>
        </div>

        {/* Helper text */}
        <p className="text-center text-[13px] font-medium text-[#5A8E9A] pt-1">
          Kya madad chahiye? Neeche se select karein
        </p>

        {/* 4 Suggestion Cards matching chat_screen.dart */}
        <div className="space-y-3 pt-1 pb-2">
          {suggestions.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.title}
                type="button"
                onClick={s.onClick}
                className="w-full bg-white rounded-2xl p-4 border-[1.5px] border-[#E8F5E9] shadow-[0_4px_10px_rgba(0,0,0,0.025)] flex items-center gap-4 text-left active:scale-[0.99] transition cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-[#2DC479] text-white flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-[#1A1A1A] leading-tight">{s.title}</p>
                  <p className="text-[12px] text-[#8A9A9D] mt-0.5 truncate">{s.subtitle}</p>
                </div>
                <div className="w-7 h-7 rounded-full bg-[#F0F5F2] flex items-center justify-center text-[#8A9A9D] shrink-0">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Chat Messages */}
        {messages.map((m) => {
          const isUser = m.senderId === user?.uid;
          const isOfficial = m.senderId === 'admin' || m.senderId === 'ai';
          return (
            <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                onDoubleClick={() => m.text && copyMsg(m.text)}
                className={`max-w-[78%] shadow-[0_2px_5px_rgba(0,0,0,0.03)] ${
                  m.type === 'image' ? 'p-1' : 'px-4 py-3'
                } ${
                  isUser
                    ? 'bg-[#2DC479] text-white rounded-[20px] rounded-br-[4px]'
                    : 'bg-white text-[#1A1A1A] border border-[#E8F5E9] rounded-[20px] rounded-bl-[4px]'
                }`}
              >
                {isOfficial && (
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <img
                      src="/logo1.png"
                      alt="Akhuwat"
                      className="w-5 h-5 rounded-full object-cover border border-gray-200"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/logo.png';
                      }}
                    />
                    <span className="text-[11px] font-bold text-[#1A1A1A]">AKHUWAT</span>
                    <BadgeCheck className="w-3.5 h-3.5 text-[#1DA1F2]" />
                  </div>
                )}

                {m.type === 'image' && m.mediaUrl ? (
                  <a href={m.mediaUrl} target="_blank" rel="noopener noreferrer">
                    <img
                      src={m.mediaUrl}
                      alt="Attachment"
                      className="rounded-2xl max-h-60 object-cover"
                    />
                  </a>
                ) : m.type === 'file' ? (
                  <a
                    href={m.mediaUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-3 p-2.5 rounded-xl ${
                      isUser ? 'bg-white/20 text-white' : 'bg-[#F4FAF7] border border-[#E8F5E9]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#2DC479] text-white flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate">{m.text || 'Document.pdf'}</p>
                      <p className={`text-[10px] ${isUser ? 'text-white/75' : 'text-gray-500'}`}>
                        PDF • Tap to open
                      </p>
                    </div>
                    <Download className="w-4 h-4 shrink-0" />
                  </a>
                ) : (
                  <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                    {m.text}
                  </p>
                )}

                <p
                  className={`text-[10px] text-right mt-1 ${
                    m.type === 'image' ? 'pr-2 pb-1' : ''
                  } ${isUser ? 'text-white/75' : 'text-[#8A9A9D]'}`}
                >
                  {formatTime(m.timestamp)}
                </p>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#E8F5E9] rounded-[20px] px-4 py-3 flex items-center gap-2 shadow-xs">
              <span className="text-[12px] text-[#8A9A9D] italic">Akhuwat is Typing......</span>
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2DC479] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#2DC479] animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#2DC479] animate-bounce [animation-delay:240ms]" />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Rounded Input Composer matching chat_screen.dart */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="bg-white border-t border-gray-200 px-3 py-3 pb-safe flex items-center gap-2.5 shrink-0"
      >
        <label className="w-10 h-10 rounded-full bg-[#F0F5F2] flex items-center justify-center text-[#2DC479] shrink-0 cursor-pointer">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
        </label>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message Akhuwat..."
          className="flex-1 rounded-full bg-white border border-gray-200 px-4 py-2.5 text-[14px] placeholder:text-[#8A9A9D] outline-none focus:border-[#2DC479]"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className={`w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0 transition cursor-pointer ${
            text.trim() ? 'bg-[#2DC479]' : 'bg-[#B0D5C3]'
          }`}
          aria-label="Send"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      {/* CNIC Lookup Dialog matching _showCNICDialog() */}
      {cnicModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-5">
          <div className="w-full max-w-[360px] bg-white rounded-[20px] p-6 relative shadow-2xl text-center">
            <button
              type="button"
              onClick={() => setCnicModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-xl bg-[#2DC479] text-white mx-auto flex items-center justify-center">
              <IdCard className="w-7 h-7" />
            </div>

            <h3 className="mt-4 text-[18px] font-bold text-gray-900">
              Please enter your CNIC number
            </h3>
            <p className="mt-2 text-[12px] text-black/55 leading-relaxed">
              If you have already applied in the app, enter your CNIC number to check your eligibility instantly. If not, first apply for the loan, then check eligibility.
            </p>

            <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFF3E0] border border-orange-300 text-orange-600 text-[12px] font-semibold">
              <Info className="w-3.5 h-3.5 shrink-0" />
              Enter Your CNIC Without Dashes
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={13}
              value={cnicInput}
              onChange={(e) => setCnicInput(cleanDigits(e.target.value).slice(0, 13))}
              placeholder="3520212345671"
              className="mt-3 w-full rounded-xl border border-[#2DC479]/60 px-4 py-3 text-sm outline-none focus:border-[#2DC479]"
            />

            <button
              type="button"
              onClick={() => {
                const v = cnicInput.trim();
                setCnicModalOpen(false);
                setCnicInput('');
                if (v) handleSend(`Check Loan Status — CNIC: ${v}`);
              }}
              className="mt-4 w-full h-12 rounded-xl bg-[#2DC479] text-white text-[16px] font-bold cursor-pointer"
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </MobileShell>
  );
}
