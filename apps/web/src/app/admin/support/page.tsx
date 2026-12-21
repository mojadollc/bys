'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import {
  MessageCircle, Loader2, RefreshCw, Bot, UserCheck, Clock,
  CheckCheck, Send, X, User, AlertTriangle,
} from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

interface Message { id: string; senderRole: string; body: string; isBot: boolean; createdAt: string; senderId: string | null; }
interface Conversation {
  id: string; status: string; unreadAgent: number; unreadUser: number;
  subject: string; createdAt: string; updatedAt: string;
  user: { id: string; name: string; email: string };
  messages: Message[];
}

const STATUS_CFG: Record<string, { label: string; cls: string; icon: React.ElementType }> = {
  BOT:     { label: 'AI Bot',      cls: 'bg-indigo-50 text-indigo-700 ring-indigo-200',  icon: Bot },
  WAITING: { label: 'Waiting',     cls: 'bg-amber-50 text-amber-700 ring-amber-200',     icon: Clock },
  ACTIVE:  { label: 'Active',      cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: UserCheck },
  CLOSED:  { label: 'Closed',      cls: 'bg-slate-100 text-slate-500 ring-slate-200',    icon: CheckCheck },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.CLOSED;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${cfg.cls}`}>
      <Icon className="w-3 h-3" />{cfg.label}
    </span>
  );
}

function renderBody(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
      part.startsWith('**') && part.endsWith('**')
        ? <strong key={j}>{part.slice(2, -2)}</strong>
        : part
    );
    return <span key={i}>{parts}{i < text.split('\n').length - 1 && <br />}</span>;
  });
}

export default function AdminSupportPage() {
  const [convs, setConvs]       = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [loading, setLoading]   = useState(true);
  const [reply, setReply]       = useState('');
  const [sending, setSending]   = useState(false);
  const [error, setError]       = useState('');
  const bottomRef               = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await adminApi.listSupportConversations();
      setConvs(data);
      // Refresh selected if open
      if (selected) {
        const fresh = data.find((c: Conversation) => c.id === selected.id);
        if (fresh) setSelected(fresh as Conversation);
      }
    } catch { setError('Failed to load conversations'); }
    finally { setLoading(false); }
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [selected?.messages.length]);

  async function openConv(conv: Conversation) {
    setSelected(conv);
    await adminApi.markSupportRead(conv.id).catch(() => {});
    const fresh = await adminApi.getSupportConversation(conv.id);
    setSelected(fresh as Conversation);
  }

  async function claim(convId: string) {
    setSending(true);
    try { const data = await adminApi.claimSupportConversation(convId); setSelected(data as Conversation); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setSending(false); }
  }

  async function sendReply() {
    if (!reply.trim() || !selected || sending) return;
    const msg = reply.trim(); setReply(''); setSending(true);
    try { const data = await adminApi.sendSupportMessage(selected.id, msg); setSelected(data as Conversation); await load(); }
    catch { setError('Failed to send'); }
    finally { setSending(false); }
  }

  async function closeConv(convId: string) {
    if (!confirm('Close this conversation?')) return;
    setSending(true);
    try { await adminApi.closeSupportConversation(convId); setSelected(null); await load(); }
    catch { setError('Failed to close'); }
    finally { setSending(false); }
  }

  const waiting = convs.filter((c) => c.status === 'WAITING').length;
  const active  = convs.filter((c) => c.status === 'ACTIVE' && c.unreadAgent > 0).length;

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Left: conversation list */}
      <div className="w-80 flex-shrink-0 border-r border-slate-200 flex flex-col">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Support Inbox</h2>
            <div className="flex items-center gap-2 mt-0.5">
              {waiting > 0 && <span className="text-xs text-amber-600 font-medium">{waiting} waiting</span>}
              {active > 0  && <span className="text-xs text-emerald-600 font-medium">{active} unread</span>}
              {waiting === 0 && active === 0 && <span className="text-xs text-slate-400">All clear</span>}
            </div>
          </div>
          <button onClick={load} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 text-indigo-500 animate-spin" /></div>
          ) : convs.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">No conversations yet</div>
          ) : (
            convs.map((conv) => (
              <button
                key={conv.id}
                onClick={() => openConv(conv)}
                className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${selected?.id === conv.id ? 'bg-indigo-50 border-r-2 border-indigo-600' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{conv.user.name}</p>
                    <p className="text-xs text-slate-400 truncate">{conv.user.email}</p>
                    {conv.messages[0] && (
                      <p className="text-xs text-slate-500 truncate mt-1">{conv.messages[0].body.slice(0, 60)}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <StatusBadge status={conv.status} />
                    {conv.unreadAgent > 0 && (
                      <span className="w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                        {conv.unreadAgent}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-1">{formatDate(conv.updatedAt)}</p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right: conversation detail */}
      {!selected ? (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          <div className="text-center">
            <MessageCircle className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-medium">Select a conversation</p>
            <p className="text-xs mt-1">Click any conversation on the left to view it</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Conv header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-bold">
                {selected.user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{selected.user.name}</p>
                <p className="text-xs text-slate-400">{selected.user.email}</p>
              </div>
              <StatusBadge status={selected.status} />
            </div>
            <div className="flex items-center gap-2">
              {(selected.status === 'WAITING' || selected.status === 'BOT') && (
                <button
                  onClick={() => claim(selected.id)}
                  disabled={sending}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Claim & Join
                </button>
              )}
              {selected.status !== 'CLOSED' && (
                <button
                  onClick={() => closeConv(selected.id)}
                  disabled={sending}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 bg-slate-100 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Close
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="mx-4 mt-3 flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />{error}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {selected.messages.map((msg) => {
              const isUser  = msg.senderRole === 'USER';
              const isAgent = msg.senderRole === 'AGENT';
              const isBot   = msg.senderRole === 'BOT';
              if (isUser) return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[70%]">
                    <p className="text-xs text-slate-400 text-right mb-1 flex items-center justify-end gap-1">
                      <User className="w-3 h-3" /> {selected.user.name}
                    </p>
                    <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed">
                      {renderBody(msg.body)}
                    </div>
                    <p className="text-xs text-slate-400 text-right mt-1">{formatDate(msg.createdAt)}</p>
                  </div>
                </div>
              );
              return (
                <div key={msg.id} className="flex gap-2.5 items-start">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${isAgent ? 'bg-emerald-100' : 'bg-indigo-100'}`}>
                    {isAgent ? <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Bot className="w-3.5 h-3.5 text-indigo-600" />}
                  </div>
                  <div className="max-w-[70%]">
                    <p className={`text-xs font-semibold mb-1 ${isAgent ? 'text-emerald-600' : 'text-indigo-500'}`}>
                      {isAgent ? 'You (Agent)' : 'MyLuckyWheels AI Bot'}
                    </p>
                    <div className="bg-slate-100 text-slate-800 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm leading-relaxed">
                      {renderBody(msg.body)}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{formatDate(msg.createdAt)}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Reply input */}
          {selected.status !== 'CLOSED' && selected.status === 'ACTIVE' && (
            <div className="px-4 py-3 border-t border-slate-100 flex-shrink-0">
              <div className="flex gap-2">
                <input
                  className="flex-1 px-3 py-2 text-sm bg-slate-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 placeholder-slate-400"
                  placeholder="Type a reply…"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendReply()}
                  disabled={sending}
                />
                <button
                  onClick={sendReply}
                  disabled={!reply.trim() || sending}
                  className="w-9 h-9 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center transition-colors"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
          {selected.status === 'WAITING' && (
            <div className="px-4 py-3 border-t border-slate-100 bg-amber-50 text-center flex-shrink-0">
              <p className="text-xs text-amber-700">Click <strong>Claim & Join</strong> above to start replying to this user.</p>
            </div>
          )}
          {selected.status === 'BOT' && (
            <div className="px-4 py-3 border-t border-slate-100 bg-indigo-50 text-center flex-shrink-0">
              <p className="text-xs text-indigo-700">AI is handling this conversation. Click <strong>Claim & Join</strong> to take over.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
