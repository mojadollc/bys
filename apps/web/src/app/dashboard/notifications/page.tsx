'use client';
import { Bell, Trash2, CheckCheck, Loader2 } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils';

const TYPE_ICONS: Record<string, string> = {
  TICKET_PURCHASED: '🎟️', DRAW_RESULT: '🏆', RAFFLE_REMINDER: '⏰',
  REFERRAL_JOINED: '👥', REWARD_EARNED: '⭐', ACCOUNT_VERIFIED: '✅',
  PASSWORD_CHANGED: '🔒', SYSTEM: '📢',
};

export default function NotificationsPage() {
  const { notifications, loading, unreadCount, markRead, markAllRead, remove } = useNotifications();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white">Notifications</h1>
          <p className="text-dark-300 md:text-dark-100 text-sm mt-0.5">{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-dark-700 text-dark-200 text-xs font-semibold active:bg-dark-600 md:hover:bg-dark-600">
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : notifications.length === 0 ? (
        <div className="card p-10 text-center">
          <Bell className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No notifications</h3>
          <p className="text-dark-300 text-sm">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                'card p-4 flex items-start gap-3',
                !n.isRead && 'border-brand-500/30 bg-brand-500/5',
              )}
            >
              <div className="text-xl flex-shrink-0 mt-0.5">{TYPE_ICONS[n.type] ?? '📢'}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className={cn('font-bold text-sm leading-tight', n.isRead ? 'text-dark-100' : 'text-white')}>{n.title}</p>
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0" />}
                </div>
                <p className="text-dark-300 text-xs leading-relaxed">{n.body}</p>
                <p className="text-dark-400 text-[10px] mt-1">{formatDate(n.createdAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                {!n.isRead && (
                  <button onClick={() => markRead(n.id)} className="text-brand-400 text-[10px] font-bold whitespace-nowrap">Read</button>
                )}
                <button onClick={() => remove(n.id)} className="text-dark-500 active:text-red-400 p-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
