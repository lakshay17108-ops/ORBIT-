import React, { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

interface NotificationDropdownProps {
  open: boolean;
  onClose: () => void;
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  open,
  onClose,
}) => {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);

  const myNotifications = state.notifications
    .filter((n) => n.userId === state.currentUser?.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const unreadCount = myNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open, onClose]);

  const markAllRead = () => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' });
  };

  const markRead = (id: string) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id });
  };

  const handleNotificationClick = (id: string, link: string) => {
    markRead(id);
    onClose();
    if (link) navigate(link);
  };

  if (!open) return null;

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-slate-500" />
          <span className="text-sm font-semibold text-slate-900">Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-blue-600 text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {/* Notification list */}
      <div>
        {myNotifications.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            No notifications yet
          </div>
        ) : (
          myNotifications.map((n) => (
            <button
              key={n.id}
              onClick={() => handleNotificationClick(n.id, n.link)}
              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0 flex items-start gap-3 ${
                !n.read ? 'bg-blue-50/40' : ''
              }`}
            >
              {/* Unread dot */}
              <span
                className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${
                  !n.read ? 'bg-blue-600' : 'bg-transparent'
                }`}
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm leading-snug ${
                    !n.read ? 'text-slate-900 font-medium' : 'text-slate-600'
                  }`}
                >
                  {n.message}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{timeAgo(n.createdAt)}</p>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-100 text-center">
        <button
          onClick={() => {
            onClose();
            navigate('/notifications');
          }}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          View all notifications →
        </button>
      </div>
    </div>
  );
};

export default NotificationDropdown;
