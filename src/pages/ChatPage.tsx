import { useEffect, useRef, useState } from 'react';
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
import { ImagePlus, Loader2, MessageCircle, Phone, Send } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatDateTime, normalizePhoneForWhatsApp } from '../lib/utils';
import type { ChatMessage, HelpCenterConfig } from '../types';

export function ChatPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [helpConfig, setHelpConfig] = useState<HelpCenterConfig>({
    phone: '03287908091',
    whatsapp: '03287908091',
    email: 'info@akhuwat.com.pk',
    showCallButton: true,
    showWhatsAppButton: true,
  });
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubHelp = onSnapshot(
      doc(db, 'settings', 'help_center'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const supportType = String(d.supportActionType || '').toLowerCase();
        const showCall =
          typeof d.showCallButton === 'boolean'
            ? d.showCallButton
            : supportType !== 'whatsapp';
        const showWa =
          typeof d.showWhatsAppButton === 'boolean'
            ? d.showWhatsAppButton
            : supportType !== 'call';
        setHelpConfig({
          phone: String(d.phone || '03287908091'),
          whatsapp: String(d.whatsapp || d.phone || '03287908091'),
          email: String(d.email || 'info@akhuwat.com.pk'),
          showCallButton: showCall,
          showWhatsAppButton: showWa,
          supportActionType: d.supportActionType,
        });
      },
      () => {}
    );
    return () => unsubHelp();
  }, []);

  useEffect(() => {
    if (!user) return;
    // Clear unreadByUser when opening chat
    updateDoc(doc(db, 'chats', user.uid), { unreadByUser: false }).catch(() => {});

    const q = query(
      collection(db, 'chats', user.uid, 'messages'),
      orderBy('timestamp', 'asc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
        );
        window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
      },
      () => {}
    );
    return () => unsub();
  }, [user]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !text.trim()) return;
    const msg = text.trim();
    setText('');
    setSending(true);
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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message', 'error');
    } finally {
      setSending(false);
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

  const waDigits = normalizePhoneForWhatsApp(helpConfig.whatsapp);

  return (
    <MobileShell>
      <PageHeader
        title="Live Support"
        subtitle="Online • Replies promptly"
        backTo="/dashboard"
        right={
          <div className="flex items-center gap-1.5">
            {helpConfig.showCallButton && (
              <a
                href={`tel:${helpConfig.phone}`}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
                aria-label="Call Support"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
            {helpConfig.showWhatsAppButton && (
              <a
                href={`https://wa.me/${waDigits}?text=Hello%20Akhuwat%20Support`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-[#25D366] hover:brightness-95 flex items-center justify-center text-white"
                aria-label="WhatsApp Support"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            )}
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto app-scroll p-3.5 space-y-2.5">
        {messages.length === 0 && (
          <div className="bg-white rounded-2xl p-5 text-center border border-gray-100 mt-4">
            <p className="text-sm font-bold text-gray-800">Assalam-o-Alaikum!</p>
            <p className="text-xs text-gray-500 mt-1">
              Send us a message below and our Akhuwat support representative will assist you shortly.
            </p>
          </div>
        )}

        {messages.map((m) => {
          const isMe = m.senderId === user?.uid;
          return (
            <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3.5 py-2 shadow-xs ${
                  isMe
                    ? 'bg-[#0B7A3B] text-white rounded-br-sm'
                    : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                }`}
              >
                {m.type === 'image' && m.mediaUrl ? (
                  <a href={m.mediaUrl} target="_blank" rel="noopener noreferrer">
                    <img
                      src={m.mediaUrl}
                      alt="Attachment"
                      className="rounded-xl max-h-56 object-cover"
                    />
                  </a>
                ) : (
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{m.text}</p>
                )}
                <p
                  className={`text-[9px] mt-1 ${
                    isMe ? 'text-emerald-100 text-right' : 'text-gray-400'
                  }`}
                >
                  {formatDateTime(m.timestamp)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={sendMessage}
        className="bg-white border-t border-gray-200 px-2.5 py-2.5 pb-safe flex items-center gap-2"
      >
        <label className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#0B7A3B] shrink-0 cursor-pointer">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
        </label>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 rounded-full bg-gray-100 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#0B7A3B]/30"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="w-10 h-10 rounded-full bg-[#0B7A3B] text-white flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </MobileShell>
  );
}
