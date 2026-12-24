import { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatDateTime, statusMeta, toMillis } from '../lib/utils';
import type { ComplaintDoc, FirestoreTime } from '../types';

interface ReplyDoc {
  id: string;
  sender?: string;
  senderName?: string;
  message?: string;
  timestamp?: FirestoreTime;
}

export function TrackComplaintsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ComplaintDoc | null>(null);
  const [replies, setReplies] = useState<ReplyDoc[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      query(collection(db, 'complaints'), where('uid', '==', user.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ComplaintDoc, 'id'>) }))
          .sort((a, b) => toMillis(b.time) - toMillis(a.time));
        setComplaints(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [user]);

  useEffect(() => {
    if (!selected) {
      setReplies([]);
      return;
    }
    const q = query(
      collection(db, 'complaints', selected.id, 'replies'),
      orderBy('timestamp', 'asc')
    );
    return onSnapshot(q, (snap) => {
      setReplies(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReplyDoc, 'id'>) })));
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    });
  }, [selected]);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    const text = replyText.trim();
    setReplyText('');
    setSending(true);
    try {
      await addDoc(collection(db, 'complaints', selected.id, 'replies'), {
        sender: 'user',
        senderName: profile?.name || user?.displayName || 'User',
        message: text,
        timestamp: serverTimestamp(),
      });
      await updateDoc(doc(db, 'complaints', selected.id), {
        status: 'Pending',
        time: serverTimestamp(),
      }).catch(() => {});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send reply', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <MobileShell>
      <PageHeader title="Track Complaints" subtitle="View status & replies" backTo="/complaints" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-3">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B7A3B]" />
          </div>
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 mt-4">
            <MessageSquare className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="mt-2 text-xs font-bold text-gray-700">No complaints yet</p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Complaints you submit will appear here with live updates.
            </p>
          </div>
        ) : (
          complaints.map((c) => {
            const meta = statusMeta(c.status);
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-gray-400">
                      #{c.complaintNumber || c.id.slice(-6).toUpperCase()}
                    </p>
                    <h3 className="text-sm font-bold text-gray-900 truncate">
                      {c.category || 'Complaint'}
                    </h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-full border shrink-0 ${meta.bg} ${meta.text} ${meta.border}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{c.details}</p>
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[10px] text-gray-400">{formatDateTime(c.time)}</span>
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-[#0B7A3B] text-[11px] font-bold cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Open Chat
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Complaint Chat Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center">
          <div className="w-full max-w-[430px] h-[82vh] bg-[#F2F5F7] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-[#0B7A3B] text-white px-4 py-3 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  #{selected.complaintNumber || selected.id.slice(-6).toUpperCase()}
                </p>
                <p className="text-[11px] text-emerald-100 truncate">{selected.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto app-scroll p-3.5 space-y-2.5">
              <div className="bg-white rounded-2xl p-3 text-xs text-gray-700 border border-gray-100">
                <p className="font-bold text-gray-900 mb-1">Your Complaint:</p>
                <p>{selected.details}</p>
              </div>
              {replies.map((r) => {
                const isUser = r.sender === 'user';
                return (
                  <div
                    key={r.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                        isUser
                          ? 'bg-[#0B7A3B] text-white rounded-br-sm'
                          : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                      }`}
                    >
                      {!isUser && (
                        <p className="text-[10px] font-bold text-[#0B7A3B] mb-0.5">
                          {r.senderName || 'Support Team'}
                        </p>
                      )}
                      <p className="leading-relaxed">{r.message}</p>
                      <p
                        className={`text-[9px] mt-1 ${
                          isUser ? 'text-emerald-100 text-right' : 'text-gray-400'
                        }`}
                      >
                        {formatDateTime(r.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
            <form onSubmit={sendReply} className="bg-white p-2.5 border-t border-gray-200 flex items-center gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                className="flex-1 rounded-full bg-gray-100 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#0B7A3B]/30"
              />
              <button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="w-10 h-10 rounded-full bg-[#0B7A3B] text-white flex items-center justify-center disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </MobileShell>
  );
}
