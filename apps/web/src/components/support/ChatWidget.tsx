'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageCircle, X, Send, Loader2, Bot, User, UserCheck,
  ChevronDown, AlertCircle, CheckCheck,
} from 'lucide-react';
import { tokenStore, isTokenExpired } from '@/lib/auth/tokens';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

interface Message {
  id: string;
  senderRole: 'USER' | 'BOT' | 'AGENT';
  body: string;
  isBot: boolean;
  createdAt: string;
}

interface Conversation {
  id: string;
  status: 'BOT' | 'WAITING' | 'ACTIVE' | 'CLOSED';
  unreadUser: number;
  messages: Message[];
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  let token = tokenStore.getAccess();
  if (!token || isTokenExpired(token)) {
    const refresh = tokenStore.getRefresh();
    if (!refresh) throw new Error('Not authenticated');
    const data = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    }).then((r) => r.json()) as { accessToken: string; refreshToken: string };
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    token = data.accessToken;
  }
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    ...init,
  });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

function StatusBadge({ status }: { status: Conversation['status'] }) {
  const map = {
    BOT:     { label: 'AI Assistant',    cls: 'bg-indigo-100 text-indigo-700' },
    WAITING: { label: 'Waiting for agent', cls: 'bg-amber-100 text-amber-700' },
    ACTIVE:  { label: 'Agent connected',  cls: 'bg-emerald-100 text-emerald-700' },
    CLOSED:  { label: 'Closed',           cls: 'bg-slate-100 text-slate-500' },
  };
  const { label, cls } = map[status];
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>{label}</span>;
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.senderRole === 'USER';
  const isAgent = msg.senderRole === 'AGENT';

  // Render markdown-lite: **bold**, bullet points, line breaks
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

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed">
          {renderBody(msg.body)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 items-start">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${isAgent ? 'bg-emerald-100' : 'bg-indigo-100'}`}>
        {isAgent ? <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Bot className="w-3.5 h-3.5 text-indigo-600" />}
      </div>
      <div className="max-w-[80%]">
        <p className={`text-xs font-semibold mb-1 ${isAgent ? 'text-emerald-600' : 'text-indigo-500'}`}>
          {isAgent ? 'Support Agent' : 'MyLuckyWheels Assistant'}
        </p>
        <div className="bg-slate-100 text-slate-800 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm leading-relaxed">
          {renderBody(msg.body)}
        </div>
      </div>
    </div>
  );
}

export function ChatWidget() {
  const [open, setOpen]           = useState(false);
  const [conv, setConv]           = useState<Conversation | null>(null);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [sending, setSending]     = useState(false);
  const [error, setError]         = useState('');
  const [unread, setUnread]       = useState(0);
  const bottomRef                 = useRef<HTMLDivElement>(null);
  const pollRef                   = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadConv = useCallback(async () => {
    try {
      const data = await apiFetch<Conversation>('/support/conversation');
      setConv(data);
      if (!open) setUnread(data.unreadUser);
    } catch { /* not logged in */ }
  }, [open]);

  // Initial load + polling every 5s
  useEffect(() => {
    loadConv();
    pollRef.current = setInterval(loadConv, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [loadConv]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conv?.messages.length]);

  // Mark read when opened
  useEffect(() => {
    if (open && conv) {
      setUnread(0);
      apiFetch('/support/conversation/read', { method: 'PATCH' }).catch(() => {});
    }
  }, [open, conv?.messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openChat() {
    setOpen(true);
    setLoading(true);
    try {
      const data = await apiFetch<Conversation>('/support/conversation');
      setConv(data);
      setUnread(0);
    } catch (e) {
      setError('Please log in to use support chat.');
    } finally { setLoading(false); }
  }

  async function send() {
    if (!input.trim() || sending) return;
    const msg = input.trim();
    setInput('');
    setSending(true);
    try {
      const data = await apiFetch<Conversation>('/support/conversation/message', {
        method: 'POST', body: JSON.stringify({ body: msg }),
      });
      setConv(data);
    } catch { setError('Failed to send. Try again.'); }
    finally { setSending(false); }
  }

  async function requestHuman() {
    setSending(true);
    try {
      const data = await apiFetch<Conversation>('/support/conversation/request-human', { method: 'POST' });
      setConv(data);
    } catch { setError('Failed. Try again.'); }
    finally { setSending(false); }
  }

  async function closeChat() {
    try { await apiFetch('/support/conversation/close', { method: 'POST' }); }
    catch { /* ignore */ }
    setOpen(false);
    setConv(null);
  }

  return (
    <>
      {/* Floating button — raised above tab bar on mobile */}
      <div
        className="fixed right-4 z-50 md:bottom-6 md:right-6"
        style={{ bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
      >
        {!open && (
          <button
            onClick={openChat}
            className="relative w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center"
            aria-label="Open support chat"
          >
            <MessageCircle className="w-6 h-6" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Chat window */}
      {open && (
        <div
          className="fixed right-4 z-50 w-[calc(100vw-2rem)] max-w-[360px] max-h-[70vh] md:max-h-[600px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden md:bottom-6 md:right-6"
          style={{ bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-indigo-600 text-white flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold">MyLuckyWheels Support</p>
                {conv && <StatusBadge status={conv.status} />}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors" title="Minimize">
                <ChevronDown className="w-4 h-4" />
              </button>
              <button onClick={closeChat} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors" title="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-xl px-3 py-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            ) : (
              conv?.messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)
            )}
            <div ref={bottomRef} />
          </div>

          {/* Human handoff banner */}
          {conv && conv.status === 'BOT' && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex-shrink-0">
              <button
                onClick={requestHuman}
                disabled={sending}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                Talk to a human agent
              </button>
            </div>
          )}

          {conv?.status === 'WAITING' && (
            <div className="px-4 py-2.5 bg-amber-50 border-t border-amber-100 flex-shrink-0">
              <p className="text-xs text-amber-700 text-center flex items-center justify-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                Waiting for an agent to join…
              </p>
            </div>
          )}

          {conv?.status === 'ACTIVE' && (
            <div className="px-4 py-2 bg-emerald-50 border-t border-emerald-100 flex-shrink-0">
              <p className="text-xs text-emerald-700 text-center flex items-center justify-center gap-1.5">
                <CheckCheck className="w-3.5 h-3.5" />
                Agent connected
              </p>
            </div>
          )}

          {/* Input */}
          {conv?.status !== 'CLOSED' && (
            <div className="px-3 py-3 border-t border-slate-100 flex-shrink-0">
              <div className="flex gap-2">
                <input
                  className="flex-1 px-3 py-2 text-sm bg-slate-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 placeholder-slate-400"
                  placeholder="Type a message…"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
                  disabled={sending}
                />
                <button
                  onClick={send}
                  disabled={!input.trim() || sending}
                  className="w-9 h-9 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-400 text-center mt-1.5">Powered by MyLuckyWheels AI · Mon–Sat 9AM–6PM PHT</p>
            </div>
          )}

          {conv?.status === 'CLOSED' && (
            <div className="px-4 py-4 border-t border-slate-100 text-center flex-shrink-0">
              <p className="text-xs text-slate-500 mb-2">This conversation is closed.</p>
              <button
                onClick={async () => {
                  await apiFetch('/support/conversation/close', { method: 'POST' }).catch(() => {});
                  const data = await apiFetch<Conversation>('/support/conversation');
                  setConv(data);
                }}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Start a new conversation →
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
