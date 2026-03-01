import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Booking, Profile, Trip, Message } from '../lib/supabase';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';
import { Avatar } from '../components/Avatar';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingScreen';
import { EmptyState } from '../components/EmptyState';

interface ChatItem {
  booking: Booking;
  trip: Trip;
  otherUser: Profile;
  lastMessage?: Message;
  unreadCount: number;
}

export function ChatListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setChats([]);
      return;
    }

    fetchChats();
    const cleanup = setupRealtimeSubscription();
    return cleanup;
  }, [user]);

  const fetchChats = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: bookings, error: bookingsError } = await supabase
        .from('bookings')
        .select('*')
        .or(`sender_id.eq.${user.id},traveler_id.eq.${user.id}`)
        .order('updated_at', { ascending: false });

      if (bookingsError) throw bookingsError;
      if (!bookings || bookings.length === 0) {
        setChats([]);
        setLoading(false);
        return;
      }

      const bookingIds = bookings.map((b) => b.id);
      const tripIds = [...new Set(bookings.map((b) => b.trip_id))];
      const otherUserIds = [
        ...new Set(
          bookings.map((b) => (b.sender_id === user.id ? b.traveler_id : b.sender_id)),
        ),
      ];

      const [
        { data: trips },
        { data: profiles },
        { data: messages },
        { data: unreadMessages },
      ] = await Promise.all([
        supabase.from('trips').select('*').in('id', tripIds),
        supabase.from('profiles').select('*').in('id', otherUserIds),
        supabase
          .from('messages')
          .select('*')
          .in('booking_id', bookingIds)
          .order('created_at', { ascending: false }),
        supabase
          .from('messages')
          .select('booking_id')
          .in('booking_id', bookingIds)
          .eq('receiver_id', user.id)
          .eq('is_read', false),
      ]);

      const latestMessageByBooking = new Map<string, Message>();
      (messages || []).forEach((message) => {
        if (!latestMessageByBooking.has(message.booking_id)) {
          latestMessageByBooking.set(message.booking_id, message);
        }
      });

      const unreadByBooking = new Map<string, number>();
      (unreadMessages || []).forEach((message) => {
        unreadByBooking.set(
          message.booking_id,
          (unreadByBooking.get(message.booking_id) || 0) + 1,
        );
      });

      const chatItems: ChatItem[] = bookings.map((booking) => {
        const otherUserId =
          booking.sender_id === user.id ? booking.traveler_id : booking.sender_id;
        return {
          booking,
          trip: trips?.find((t) => t.id === booking.trip_id)!,
          otherUser: profiles?.find((p) => p.id === otherUserId)!,
          lastMessage: latestMessageByBooking.get(booking.id),
          unreadCount: unreadByBooking.get(booking.id) || 0,
        };
      });

      chatItems.sort((a, b) => {
        const timeA = a.lastMessage?.created_at || a.booking.created_at;
        const timeB = b.lastMessage?.created_at || b.booking.created_at;
        return new Date(timeB!).getTime() - new Date(timeA!).getTime();
      });

      setChats(chatItems.filter((c) => c.trip && c.otherUser));
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user) return () => {};

    const subscription = supabase
      .channel('messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchChats();
        },
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const formatTime = (date: string) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffDays = Math.floor(
      (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (diffDays === 0) {
      return messageDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return messageDate.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return messageDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  return (
    <div className="min-h-screen">
      <Header title="Messages" />

      <div className="p-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : chats.length > 0 ? (
          <div className="space-y-2">
            {chats.map((chat) => (
              <GlassCard
                key={chat.booking.id}
                onClick={() => navigate(`/chat/${chat.booking.id}`)}
                className="hover:border-border-focus"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar
                      src={chat.otherUser.avatar_url}
                      name={chat.otherUser.full_name}
                      size="lg"
                    />
                    {chat.unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-accent-purple text-white text-xs flex items-center justify-center">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-text-primary truncate">
                        {chat.otherUser.full_name}
                      </span>
                      <span className="text-xs text-text-tertiary">
                        {chat.lastMessage ? formatTime(chat.lastMessage.created_at!) : ''}
                      </span>
                    </div>
                    <p className="text-sm text-text-secondary truncate mb-1">
                      {chat.lastMessage?.content || 'No messages yet'}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-tertiary">
                        {chat.trip.origin_code} {" -> "} {chat.trip.destination_code}
                      </span>
                      <StatusBadge type={chat.booking.status as any} size="sm" />
                    </div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<MessageCircle className="w-8 h-8 text-text-tertiary" />}
            title="No conversations"
            description="Start by finding a trip and sending a booking request"
          />
        )}
      </div>
    </div>
  );
}


