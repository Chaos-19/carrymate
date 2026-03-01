import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, MessageCircle, Plane, DollarSign } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Booking, Trip, Profile } from '../lib/supabase';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { Avatar } from '../components/Avatar';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingScreen';
import { EmptyState } from '../components/EmptyState';

interface BookingWithDetails extends Booking {
  trip: Trip;
  traveler: Profile;
}

export function MyBookingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [toastTimer, setToastTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (toastTimer) {
        clearTimeout(toastTimer);
      }
    };
  }, [toastTimer]);

  const showToast = (message: string, type: 'success' | 'error') => {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    setToast({ message, type });
    const timer = setTimeout(() => setToast(null), 3000);
    setToastTimer(timer);
  };

  const fetchBookings = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: bookingsData, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (bookingsData && bookingsData.length > 0) {
        // Fetch trips
        const tripIds = [...new Set(bookingsData.map(b => b.trip_id))];
        const { data: trips } = await supabase
          .from('trips')
          .select('*')
          .in('id', tripIds);

        // Fetch travelers
        const travelerIds = [...new Set(bookingsData.map(b => b.traveler_id))];
        const { data: travelers } = await supabase
          .from('profiles')
          .select('*')
          .in('id', travelerIds);

        const bookingsWithDetails = bookingsData.map(booking => ({
          ...booking,
          trip: trips?.find(t => t.id === booking.trip_id),
          traveler: travelers?.find(t => t.id === booking.traveler_id),
        }));

        setBookings(bookingsWithDetails.filter(b => b.trip && b.traveler));
      } else {
        setBookings([]);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      const booking = bookings.find(b => b.id === bookingId);
      if (!booking || booking.status !== 'pending') {
        showToast('Only pending requests can be cancelled.', 'error');
        return;
      }

      const { count: readCount, error: readError } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('booking_id', bookingId)
        .eq('receiver_id', booking.traveler_id)
        .eq('is_read', true);

      if (readError) throw readError;

      if ((readCount || 0) > 0) {
        showToast(
          'This request has already been seen by the traveler. Please message them to cancel.',
          'error'
        );
        return;
      }

      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId);

      if (error) throw error;

      await supabase.from('messages').insert({
        booking_id: bookingId,
        sender_id: booking.sender_id,
        receiver_id: booking.traveler_id,
        content: 'The sender has cancelled this booking request.',
      });

      setBookings(bookings.map(b => 
        b.id === bookingId ? { ...b, status: 'cancelled' } : b
      ));
      showToast('Booking request cancelled.', 'success');
    } catch (error) {
      console.error('Error cancelling booking:', error);
      showToast('Could not cancel the request. Please try again.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'pending') return booking.status === 'pending';
    if (filter === 'accepted') return booking.status === 'accepted';
    if (filter === 'completed') return booking.status === 'completed';
    return true;
  });

  return (
    <div className="min-h-screen">
      <Header title="My Bookings" showBack />

      <div className="p-4 space-y-4">
        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {(['all', 'pending', 'accepted', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                filter === f
                  ? 'bg-accent-purple text-white'
                  : 'bg-background-glass text-text-secondary hover:text-text-primary'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredBookings.length > 0 ? (
          <div className="space-y-3">
            {filteredBookings.map((booking) => (
              <GlassCard key={booking.id}>
                {/* Trip Route */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Plane className="w-4 h-4 text-accent-teal" />
                    <span className="font-medium text-text-primary">
                      {booking.trip.origin_code} {" -> "} {booking.trip.destination_code}
                    </span>
                  </div>
                  <StatusBadge type={booking.status as any} size="sm" />
                </div>

                {/* Traveler Info */}
                <div className="flex items-center gap-3 mb-3">
                  <Avatar
                    src={booking.traveler.avatar_url}
                    name={booking.traveler.full_name}
                    size="md"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-text-primary">
                      {booking.traveler.full_name}
                    </p>
                    <p className="text-sm text-text-secondary">
                      {new Date(booking.trip.departure_date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                {/* Booking Details */}
                <div className="flex items-center justify-between py-3 border-t border-border-subtle">
                  <div className="flex items-center gap-4 text-sm text-text-secondary">
                    <span className="flex items-center gap-1">
                      <Package className="w-4 h-4" />
                      {booking.weight_requested}kg
                    </span>
                    <span className="flex items-center gap-1 text-accent-teal-light font-medium">
                      <DollarSign className="w-4 h-4" />
                      ${booking.total_price}
                    </span>
                  </div>
                </div>

                {/* Item Description */}
                {booking.item_description && (
                  <p className="text-sm text-text-secondary pb-3 border-b border-border-subtle">
                    {booking.item_description}
                  </p>
                )}

                {/* Actions */}
                <div className="flex gap-2 mt-3">
                  <GradientButton
                    variant="secondary"
                    className="flex-1"
                    onClick={() => navigate(`/chat/${booking.id}`)}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </GradientButton>
                  {booking.status === 'pending' && (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      disabled={cancellingId === booking.id}
                      aria-label={`Cancel booking ${booking.id}`}
                      className="px-4 py-2 rounded-md bg-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/30 transition-colors disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Package className="w-8 h-8 text-text-tertiary" />}
            title="No bookings found"
            description={
              filter === 'all'
                ? "Find a trip and send your first booking request"
                : `No ${filter} bookings`
            }
            action={
              filter === 'all' ? (
                <GradientButton onClick={() => navigate('/search')}>
                  Find Trips
                </GradientButton>
              ) : undefined
            }
          />
        )}
      </div>

      {toast && (
        <div className="fixed left-0 right-0 bottom-24 px-4 z-50">
          <div
            className={`max-w-md mx-auto px-4 py-3 rounded-lg shadow-lg border ${
              toast.type === 'success'
                ? 'bg-accent-teal/20 border-accent-teal/30 text-accent-teal-light'
                : 'bg-red-500/20 border-red-500/30 text-red-300'
            }`}
          >
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}


