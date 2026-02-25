import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Package,
  CheckCircle,
  XCircle,
  MessageCircle,
  Star,
  Clock,
  CheckCheck,
} from 'lucide-react';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { LoadingSpinner } from '../components/LoadingScreen';
import { EmptyState } from '../components/EmptyState';
import { useNotifications, NotificationType } from '../hooks/useNotifications';
import { Notification } from '../lib/supabase';

const iconMap: Record<NotificationType, typeof Bell> = {
  booking_request: Package,
  booking_accepted: CheckCircle,
  booking_rejected: XCircle,
  booking_completed: CheckCircle,
  booking_cancelled: XCircle,
  new_message: MessageCircle,
  review_received: Star,
  trip_reminder: Clock,
};

const colorMap: Record<NotificationType, string> = {
  booking_request: 'text-accent-purple bg-accent-purple/20',
  booking_accepted: 'text-accent-teal-light bg-accent-teal/20',
  booking_rejected: 'text-red-400 bg-red-500/20',
  booking_completed: 'text-accent-teal-light bg-accent-teal/20',
  booking_cancelled: 'text-red-400 bg-red-500/20',
  new_message: 'text-blue-400 bg-blue-500/20',
  review_received: 'text-amber-400 bg-amber-500/20',
  trip_reminder: 'text-accent-orange bg-accent-orange/20',
};

function getNavigationTarget(notification: Notification): string | null {
  const data = notification.data as Record<string, unknown> | null;
  if (!data) return null;

  switch (notification.type) {
    case 'booking_request':
    case 'booking_accepted':
    case 'booking_rejected':
    case 'booking_completed':
    case 'booking_cancelled':
      return data.booking_id ? `/chat/${data.booking_id}` : '/my-bookings';
    case 'new_message':
      return data.booking_id ? `/chat/${data.booking_id}` : '/chat';
    case 'review_received':
      return '/profile';
    case 'trip_reminder':
      return data.trip_id ? `/trip/${data.trip_id}` : '/my-trips';
    default:
      return null;
  }
}

function formatTimeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function groupByDate(notifications: Notification[]): Record<string, Notification[]> {
  const groups: Record<string, Notification[]> = {};

  for (const n of notifications) {
    const date = new Date(n.created_at!);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let label: string;
    if (date.toDateString() === today.toDateString()) {
      label = 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      label = 'Yesterday';
    } else {
      label = date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      });
    }

    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  }

  return groups;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } =
    useNotifications();

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    const target = getNavigationTarget(notification);
    if (target) {
      navigate(target);
    }
  };

  const grouped = groupByDate(notifications);

  return (
    <div className="min-h-screen pb-24">
      <Header
        title="Notifications"
        showBack
        rightContent={
          unreadCount > 0 ? (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 text-sm text-accent-teal-light hover:underline"
            >
              <CheckCheck className="w-4 h-4" />
              Read all
            </button>
          ) : undefined
        }
      />

      <div className="p-4 space-y-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-8 h-8 text-text-tertiary" />}
            title="No notifications"
            description="You're all caught up! Notifications will appear here."
          />
        ) : (
          Object.entries(grouped).map(([dateLabel, items]) => (
            <div key={dateLabel}>
              <h3 className="text-sm font-semibold text-text-secondary mb-2 px-1">
                {dateLabel}
              </h3>
              <div className="space-y-2">
                {items.map((notification) => {
                  const notifType = notification.type as NotificationType;
                  const Icon = iconMap[notifType] || Bell;
                  const colorClass = colorMap[notifType] || 'text-text-secondary bg-background-glass';

                  return (
                    <GlassCard
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={`cursor-pointer hover:border-border-focus transition-all ${
                        !notification.is_read
                          ? 'border-l-2 border-l-accent-purple'
                          : 'opacity-75'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                            colorClass.split(' ').slice(1).join(' ')
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 ${colorClass.split(' ')[0]}`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`text-sm font-medium ${
                                notification.is_read
                                  ? 'text-text-secondary'
                                  : 'text-text-primary'
                              }`}
                            >
                              {notification.title}
                            </p>
                            <span className="text-xs text-text-tertiary whitespace-nowrap flex-shrink-0">
                              {notification.created_at
                                ? formatTimeAgo(notification.created_at)
                                : ''}
                            </span>
                          </div>
                          <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">
                            {notification.body}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 rounded-full bg-accent-purple flex-shrink-0 mt-2" />
                        )}
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
