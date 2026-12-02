import { useEffect } from 'react';
import {
  Package,
  RefreshCw,
  CheckCircle,
  XCircle,
  FileImage,
  Clock,
  Inbox,
} from 'lucide-react';
import { useNotification } from '../contexts/NotificationContext';
import { useNavigate } from 'react-router-dom';

const TYPE_ICONS = {
  new_order: Package,
  status_change: RefreshCw,
  payment_approved: CheckCircle,
  payment_rejected: XCircle,
  proof_uploaded: FileImage,
  dashboard_update: RefreshCw,
};

const TYPE_COLORS = {
  new_order: 'text-blue-500',
  status_change: 'text-amber-500',
  payment_approved: 'text-green-500',
  payment_rejected: 'text-red-500',
  proof_uploaded: 'text-purple-500',
  dashboard_update: 'text-gray-500',
};

function timeAgo(dateStr) {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffSec = Math.floor((now - then) / 1000);

  if (diffSec < 60) return 'Baru saja';
  if (diffSec < 3600) return Math.floor(diffSec / 60) + ' menit lalu';
  if (diffSec < 86400) return Math.floor(diffSec / 3600) + ' jam lalu';
  return Math.floor(diffSec / 86400) + ' hari lalu';
}

export default function NotificationPanel({ onClose, alignLeft = false }) {
  const { notifications, unreadCount, markAsRead, markAllAsRead, refreshNotifications } =
    useNotification();
  const navigate = useNavigate();

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const handleClick = (notif) => {
    if (!notif.read_at) {
      markAsRead(notif.id);
    }

    if (notif.data?.order_id) {
      onClose();
      navigate(`/admin/orders?highlight=${notif.data.order_id}`);
    }
  };

  return (
    <div className={`absolute top-full mt-2 w-[min(20rem,calc(100vw-1.5rem))] bg-white border border-gray-200 rounded-xl shadow-xl z-[60] max-h-[28rem] flex flex-col ${
      alignLeft ? 'left-0' : 'right-0'
    }`}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900">Notifikasi</h3>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="text-xs text-amber-600 hover:text-amber-700 font-medium"
          >
            Tandai semua dibaca
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400">
            <Inbox className="w-10 h-10 mb-2" />
            <p className="text-sm">Belum ada notifikasi</p>
          </div>
        ) : (
          notifications.slice(0, 20).map((notif) => {
            const Icon = TYPE_ICONS[notif.type] || RefreshCw;
            const iconColor = TYPE_COLORS[notif.type] || 'text-gray-500';
            const isUnread = !notif.read_at;

            return (
              <button
                key={notif.id}
                onClick={() => handleClick(notif)}
                className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors border-b border-gray-50 ${
                  isUnread ? 'bg-amber-50/50' : ''
                }`}
              >
                <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColor}`} />
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm ${
                      isUnread ? 'font-semibold text-gray-900' : 'text-gray-700'
                    }`}
                  >
                    {notif.title}
                  </p>
                  {notif.body && (
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.body}</p>
                  )}
                  <div className="flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3 text-gray-300" />
                    <span className="text-[11px] text-gray-400">{timeAgo(notif.created_at)}</span>
                  </div>
                </div>
                {isUnread && (
                  <span className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
