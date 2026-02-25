import { useState, useEffect, useCallback } from 'react';
import { supabase, Notification, NotificationInsert } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export type NotificationType =
    | 'booking_request'
    | 'booking_accepted'
    | 'booking_rejected'
    | 'booking_completed'
    | 'booking_cancelled'
    | 'new_message'
    | 'review_received'
    | 'trip_reminder';

const FALLBACK_BOOKING_PREFIX = 'fallback-booking-';
const FALLBACK_READ_KEY_PREFIX = 'fallback_booking_notification_read_';

function getFallbackReadKey(bookingId: string) {
    return `${FALLBACK_READ_KEY_PREFIX}${bookingId}`;
}

interface UseNotificationsReturn {
    notifications: Notification[];
    unreadCount: number;
    loading: boolean;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    refetch: () => Promise<void>;
}

export function useNotifications(): UseNotificationsReturn {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifications = useCallback(async () => {
        if (!user) {
            setNotifications([]);
            setLoading(false);
            return;
        }

        try {
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(50);

            let dbNotifications: Notification[] = [];
            if (error) {
                // Do not hard-fail if notifications table/policy is missing.
                // We can still surface booking-request alerts from fallback sources.
                console.warn('Notifications table query failed, using fallback source:', error);
            } else {
                dbNotifications = data || [];
            }
            const bookingIdsWithDbNotifications = new Set(
                dbNotifications
                    .filter((n) => n.type === 'booking_request')
                    .map((n) => (n.data as Record<string, unknown> | null)?.booking_id)
                    .filter((id): id is string => typeof id === 'string'),
            );

            // Fallback source for booking request notifications in case insert/realtime failed:
            // derive from pending booking requests where current user is traveler.
            const { data: pendingBookings, error: pendingError } = await supabase
                .from('bookings')
                .select('id, trip_id, sender_id, weight_requested, created_at')
                .eq('traveler_id', user.id)
                .eq('status', 'pending')
                .order('created_at', { ascending: false })
                .limit(50);

            if (pendingError) throw pendingError;

            const fallbackSource =
                (pendingBookings || []).filter(
                    (b) => !bookingIdsWithDbNotifications.has(b.id),
                ) || [];

            const tripIds = [...new Set(fallbackSource.map((b) => b.trip_id))];
            const senderIds = [...new Set(fallbackSource.map((b) => b.sender_id))];

            const [{ data: trips }, { data: senders }] = await Promise.all([
                tripIds.length
                    ? supabase
                          .from('trips')
                          .select('id, origin_code, destination_code')
                          .in('id', tripIds)
                    : Promise.resolve({ data: [] as any[] }),
                senderIds.length
                    ? supabase
                          .from('profiles')
                          .select('id, full_name')
                          .in('id', senderIds)
                    : Promise.resolve({ data: [] as any[] }),
            ]);

            const fallbackNotifications: Notification[] = fallbackSource.map((booking) => {
                const trip = trips?.find((t) => t.id === booking.trip_id);
                const sender = senders?.find((s) => s.id === booking.sender_id);
                const persistedRead = localStorage.getItem(
                    getFallbackReadKey(booking.id),
                );

                return {
                    id: `${FALLBACK_BOOKING_PREFIX}${booking.id}`,
                    user_id: user.id,
                    type: 'booking_request',
                    title: 'New Booking Request',
                    body: `${sender?.full_name || 'A sender'} requested ${booking.weight_requested}kg on your ${
                        trip?.origin_code || 'trip'
                    } to ${trip?.destination_code || ''}`.trim(),
                    data: {
                        booking_id: booking.id,
                        trip_id: booking.trip_id,
                        fallback: true,
                    } as Record<string, unknown>,
                    is_read: persistedRead === '1',
                    created_at: booking.created_at,
                };
            });

            const merged = [...dbNotifications, ...fallbackNotifications].sort((a, b) => {
                const aTime = new Date(a.created_at || 0).getTime();
                const bTime = new Date(b.created_at || 0).getTime();
                return bTime - aTime;
            });

            setNotifications(merged);
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    // Fallback polling and focus refresh in case realtime is unavailable/interrupted
    useEffect(() => {
        if (!user) return;

        const intervalId = setInterval(() => {
            fetchNotifications();
        }, 15000);

        const handleFocus = () => {
            fetchNotifications();
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                fetchNotifications();
            }
        };

        window.addEventListener('focus', handleFocus);
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            clearInterval(intervalId);
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [user, fetchNotifications]);

    // Real-time subscription for new notifications
    useEffect(() => {
        if (!user) return;

        const channel = supabase
            .channel(`notifications-${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    const newNotification = payload.new as Notification;
                    setNotifications((prev) => [newNotification, ...prev]);
                },
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    const updated = payload.new as Notification;
                    setNotifications((prev) =>
                        prev.map((n) => (n.id === updated.id ? updated : n)),
                    );
                },
            )
            .subscribe();

        return () => {
            channel.unsubscribe();
        };
    }, [user]);

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    const markAsRead = useCallback(
        async (id: string) => {
            if (!user) return;

            if (id.startsWith(FALLBACK_BOOKING_PREFIX)) {
                const bookingId = id.replace(FALLBACK_BOOKING_PREFIX, '');
                localStorage.setItem(getFallbackReadKey(bookingId), '1');
                setNotifications((prev) =>
                    prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
                );
                return;
            }

            try {
                const { error } = await supabase
                    .from('notifications')
                    .update({ is_read: true })
                    .eq('id', id)
                    .eq('user_id', user.id);

                if (error) throw error;

                setNotifications((prev) =>
                    prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
                );
            } catch (error) {
                console.error('Error marking notification as read:', error);
            }
        },
        [user],
    );

    const markAllAsRead = useCallback(async () => {
        if (!user) return;

        const fallbackIds = notifications
            .filter((n) => n.id.startsWith(FALLBACK_BOOKING_PREFIX))
            .map((n) => n.id.replace(FALLBACK_BOOKING_PREFIX, ''));
        fallbackIds.forEach((bookingId) =>
            localStorage.setItem(getFallbackReadKey(bookingId), '1'),
        );

        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('user_id', user.id)
                .eq('is_read', false);

            if (error) throw error;

            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        }
    }, [user, notifications]);

    return {
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        refetch: fetchNotifications,
    };
}

// Helper function to create a notification (called from action handlers)
export async function createNotification(
    notification: Omit<NotificationInsert, 'id' | 'created_at' | 'is_read'>,
): Promise<boolean> {
    try {
        const { error } = await supabase.from('notifications').insert({
            ...notification,
        });

        if (error) {
            console.error('Error creating notification:', error);
            return false;
        }
        return true;
    } catch (error) {
        console.error('Error creating notification:', error);
        return false;
    }
}
