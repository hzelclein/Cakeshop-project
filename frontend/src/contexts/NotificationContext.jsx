import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { API_BASE_URL } from '../services/api';
import { notificationService } from '../services/notificationService';

const NotificationContext = createContext(null);

const MAX_TOASTS = 5;
const TOAST_DURATION = 6000;
const MAX_NOTIFICATIONS = 50;
const INITIAL_RETRY = 3000;
const MAX_RETRY = 30000;

export function NotificationProvider({ children }) {
  const { user, admin, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const esRef = useRef(null);
  const toastIdRef = useRef(0);
  const retryMsRef = useRef(INITIAL_RETRY);
  const retryTimerRef = useRef(null);

  const currentUser = admin || user;

  const addToast = useCallback((toast) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-(MAX_TOASTS - 1)), { ...toast, id }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.duration || TOAST_DURATION);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleNotificationEvent = useCallback(
    (type, data) => {
      setNotifications((prev) => {
        if (data?.id !== undefined && prev.some((n) => n.id === data.id)) {
          return prev;
        }
        const next = [data, ...prev];
        return next.slice(0, MAX_NOTIFICATIONS);
      });

      setUnreadCount((prev) => prev + 1);

      let payload = data.data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          payload = null;
        }
      }

      addToast({
        type: 'info',
        title: data.title,
        body: data.body,
        data: payload,
        duration: TOAST_DURATION,
      });
    },
    [addToast],
  );

  const handleDashboardUpdate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('dashboard-stale'));
  }, []);

  const connectSSE = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    const eventSource = new EventSource(`${API_BASE_URL}/api/notifications/stream`, {
      withCredentials: true,
    });

    esRef.current = eventSource;

    eventSource.onopen = () => {
      setConnected(true);
      retryMsRef.current = INITIAL_RETRY;
    };

    eventSource.onerror = () => {
      setConnected(false);
      eventSource.close();
      if (esRef.current === eventSource) {
        esRef.current = null;
      }
      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        connectSSE();
      }, retryMsRef.current);
      retryMsRef.current = Math.min(retryMsRef.current * 2, MAX_RETRY);
    };

    const eventTypes = [
      'new_order',
      'status_change',
      'payment_approved',
      'payment_rejected',
      'proof_uploaded',
    ];

    eventTypes.forEach((type) => {
      eventSource.addEventListener(type, (e) => {
        try {
          const data = JSON.parse(e.data);
          handleNotificationEvent(type, data);
        } catch {
          // malformed event, ignore
        }
      });
    });

    eventSource.addEventListener('dashboard_update', () => {
      handleDashboardUpdate();
    });

    eventSource.addEventListener('heartbeat', () => {});

    esRef.current = eventSource;
  }, [handleNotificationEvent, handleDashboardUpdate]);

  const disconnectSSE = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    retryMsRef.current = INITIAL_RETRY;
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      disconnectSSE();
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    notificationService
      .getUnreadCount()
      .then((res) => setUnreadCount(res.data?.unread_count ?? 0))
      .catch(() => {});

    const timer = setTimeout(() => {
      connectSSE();
    }, 2000);

    return () => {
      clearTimeout(timer);
      disconnectSSE();
    };
  }, [currentUser, authLoading, connectSSE, disconnectSSE]);

  const markAsRead = useCallback(
    async (id) => {
      try {
        const res = await notificationService.markRead(id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)),
        );
        setUnreadCount(res.data?.unread_count ?? 0);
      } catch {
        // silent
      }
    },
    [],
  );

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
      setUnreadCount(0);
    } catch {
      // silent
    }
  }, []);

  const refreshNotifications = useCallback(async (page = 1) => {
    try {
      const res = await notificationService.getAll(page);
      setNotifications(res.data?.notifications ?? []);
      setUnreadCount(res.data?.unread_count ?? 0);
    } catch {
      // silent
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        connected,
        toasts,
        dismissToast,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }

  return context;
}
