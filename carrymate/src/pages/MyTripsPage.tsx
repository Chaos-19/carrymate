import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Briefcase, Edit2, Trash2, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Trip, Booking } from '../lib/supabase';
import { createNotification } from '../hooks/useNotifications';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { TripCard } from '../components/TripCard';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingScreen';
import { EmptyState } from '../components/EmptyState';

interface TripWithBookings extends Trip {
  bookings: Booking[];
}

export function MyTripsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripWithBookings[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    if (user) {
      fetchTrips();
    }
  }, [user]);

  const fetchTrips = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: tripsData, error } = await supabase
        .from('trips')
        .select('*')
        .eq('traveler_id', user.id)
        .order('departure_date', { ascending: false });

      if (error) throw error;

      if (tripsData && tripsData.length > 0) {
        // Fetch bookings for each trip
        const tripIds = tripsData.map(t => t.id);
        const { data: bookings } = await supabase
          .from('bookings')
          .select('*')
          .in('trip_id', tripIds);

        const tripsWithBookings = tripsData.map(trip => ({
          ...trip,
          bookings: bookings?.filter(b => b.trip_id === trip.id) || [],
        }));

        setTrips(tripsWithBookings);
      } else {
        setTrips([]);
      }
    } catch (error) {
      console.error('Error fetching trips:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (tripId: string) => {
    if (!confirm('Are you sure you want to delete this trip?')) return;

    try {
      const { error } = await supabase
        .from('trips')
        .delete()
        .eq('id', tripId);

      if (error) throw error;

      setTrips(trips.filter(t => t.id !== tripId));
    } catch (error) {
      console.error('Error deleting trip:', error);
    }
  };

  const handleCancel = async (tripId: string) => {
    if (!confirm('Are you sure you want to cancel this trip?')) return;

    try {
      const { error } = await supabase
        .from('trips')
        .update({ status: 'cancelled' })
        .eq('id', tripId);

      if (error) throw error;

      // Notify users with active bookings
      const trip = trips.find(t => t.id === tripId);
      if (trip) {
        const activeBookings = trip.bookings.filter(
          b => b.status === 'pending' || b.status === 'accepted'
        );

        for (const booking of activeBookings) {
          await createNotification({
            user_id: booking.sender_id,
            type: 'booking_cancelled',
            title: 'Trip Cancelled',
            body: `The trip from ${trip.origin_code} to ${trip.destination_code} has been cancelled by the traveler.`,
            data: { trip_id: trip.id, booking_id: booking.id },
          });
        }
      }

      setTrips(trips.map(t => t.id === tripId ? { ...t, status: 'cancelled' } : t));
    } catch (error) {
      console.error('Error cancelling trip:', error);
    }
  };

  const filteredTrips = trips.filter(trip => {
    if (filter === 'active') return trip.status === 'active';
    if (filter === 'completed') return trip.status === 'completed';
    return true;
  });

  const getPendingBookingsCount = (trip: TripWithBookings) => {
    return trip.bookings.filter(b => b.status === 'pending').length;
  };

  return (
    <div className="min-h-screen">
      <Header title="My Trips" showBack />

      <div className="p-4 space-y-4">
        {/* Filter Tabs */}
        <div className="flex gap-2">
          {(['all', 'active', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-accent-purple text-white'
                  : 'bg-background-glass text-text-secondary hover:text-text-primary'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Trips List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredTrips.length > 0 ? (
          <div className="space-y-3">
            {filteredTrips.map((trip) => (
              <GlassCard key={trip.id}>
                <TripCard trip={trip} showTraveler={false} />
                
                {/* Booking Info */}
                <div className="mt-3 pt-3 border-t border-border-subtle">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-text-tertiary" />
                      <span className="text-sm text-text-secondary">
                        {trip.bookings.length} booking{trip.bookings.length !== 1 ? 's' : ''}
                      </span>
                      {getPendingBookingsCount(trip) > 0 && (
                        <span className="bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded-full">
                          {getPendingBookingsCount(trip)} pending
                        </span>
                      )}
                    </div>
                    <StatusBadge type={trip.status as any} size="sm" />
                  </div>
                </div>

                {/* Actions */}
                {trip.status === 'active' && (
                  <div className="flex gap-2 mt-3">
                    {getPendingBookingsCount(trip) > 0 && (
                      <GradientButton
                        variant="secondary"
                        className="flex-1"
                        onClick={() => {
                          const pendingBooking = trip.bookings.find(b => b.status === 'pending');
                          if (pendingBooking) navigate(`/chat/${pendingBooking.id}`);
                        }}
                      >
                        Review Requests
                      </GradientButton>
                    )}
                    <button
                      onClick={() => handleCancel(trip.id)}
                      className="w-10 h-10 rounded-md bg-red-500/20 flex items-center justify-center hover:bg-red-500/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                )}
              </GlassCard>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Briefcase className="w-8 h-8 text-text-tertiary" />}
            title="No trips found"
            description={
              filter === 'all'
                ? "Post your first trip to start earning"
                : `No ${filter} trips`
            }
            action={
              filter === 'all' ? (
                <GradientButton onClick={() => navigate('/post')}>
                  <Plus className="w-5 h-5" /> Post Trip
                </GradientButton>
              ) : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
