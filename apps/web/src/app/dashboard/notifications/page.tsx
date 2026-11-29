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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-1">Notifications</h1>
          <p className="text-dark-100">{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-sm flex items-center gap-2">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No notifications</h3>
          <p className="text-dark-200">You're all caught up. Notifications will appear here.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                'card p-4 flex items-start gap-4 transition-all',
                !n.isRead && 'border-brand-500/30 bg-brand-500/5',
              )}
            >
              <div className="text-2xl flex-shrink-0 mt-0.5">{TYPE_ICONS[n.type] ?? '📢'}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className={cn('font-semibold text-sm', n.isRead ? 'text-dark-100' : 'text-white')}>{n.title}</p>
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0" />}
                </div>
                <p className="text-dark-200 text-sm">{n.body}</p>
                <p className="text-dark-300 text-xs mt-1">{formatDate(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {!n.isRead && (
                  <button onClick={() => markRead(n.id)} className="text-brand-400 hover:text-brand-300 text-xs font-medium">
                    Mark read
                  </button>
                )}
                <button onClick={() => remove(n.id)} className="text-dark-400 hover:text-red-400 transition-colors p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
