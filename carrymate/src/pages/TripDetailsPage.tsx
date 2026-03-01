import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plane,
  Calendar,
  Weight,
  DollarSign,
  Star,
  MessageCircle,
  Shield,
  Clock,
  MapPin,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Trip, Profile, Review } from '../lib/supabase';
import { isTripExpired } from '../lib/validation';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { Avatar } from '../components/Avatar';
import { StatusBadge } from '../components/StatusBadge';
import { StarRating } from '../components/StarRating';
import { LoadingScreen } from '../components/LoadingScreen';

export function TripDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [traveler, setTraveler] = useState<Profile | null>(null);
  const [reviews, setReviews] = useState<(Review & { reviewer?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasExistingBooking, setHasExistingBooking] = useState(false);
  const [remainingWeight, setRemainingWeight] = useState<number | null>(null);

  useEffect(() => {
    if (id) {
      fetchTripDetails();
    }
  }, [id, user]);

  const fetchTripDetails = async () => {
    if (!id) return;
    setLoading(true);

    try {
      // Fetch trip
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (tripError) throw tripError;
      if (!tripData) {
        navigate('/search');
        return;
      }

      setTrip(tripData);

      const { data: remainingFromDb, error: remainingError } = await supabase.rpc(
        'get_trip_remaining_weight',
        { p_trip_id: tripData.id },
      );
      if (remainingError) {
        console.error('Error fetching remaining weight:', remainingError);
        setRemainingWeight(tripData.available_weight);
      } else if (typeof remainingFromDb === 'number') {
        setRemainingWeight(remainingFromDb);
      } else {
        setRemainingWeight(tripData.available_weight);
      }

      // Fetch traveler profile
      const { data: travelerData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', tripData.traveler_id)
        .maybeSingle();

      setTraveler(travelerData);

      // Fetch reviews for traveler
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('*')
        .eq('reviewee_id', tripData.traveler_id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (reviewsData && reviewsData.length > 0) {
        const reviewerIds = [...new Set(reviewsData.map(r => r.reviewer_id))];
        const { data: reviewers } = await supabase
          .from('profiles')
          .select('*')
          .in('id', reviewerIds);

        const reviewsWithReviewers = reviewsData.map(review => ({
          ...review,
          reviewer: reviewers?.find(r => r.id === review.reviewer_id),
        }));

        setReviews(reviewsWithReviewers);
      }

      // Check for existing booking
      if (user) {
        const { data: existingBooking } = await supabase
          .from('bookings')
          .select('id')
          .eq('trip_id', id)
          .eq('sender_id', user.id)
          .in('status', ['pending', 'accepted'])
          .maybeSingle();

        setHasExistingBooking(!!existingBooking);
      }
    } catch (error) {
      console.error('Error fetching trip details:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isOwnTrip = user?.id === trip?.traveler_id;
  const expired = trip ? isTripExpired(trip.departure_date) : false;

  if (loading) {
    return <LoadingScreen />;
  }

  if (!trip) {
    return (
      <div className="min-h-screen pb-24">
        <Header title="Trip Details" showBack />
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh]">
          <AlertTriangle className="w-12 h-12 text-text-tertiary mb-4" />
          <h2 className="text-lg font-semibold text-text-primary mb-2">Trip Not Found</h2>
          <p className="text-text-secondary text-center mb-4">
            This trip may have been removed or the link is invalid.
          </p>
          <GradientButton onClick={() => navigate('/search')} variant="secondary">
            Browse Trips
          </GradientButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <Header title="Trip Details" showBack />

      <div className="p-4 space-y-4">
        {/* Route Card */}
        <GlassCard heavy className="p-6">
          <div className="flex items-center justify-between mb-6">
            {expired && (
              <span className="absolute top-4 right-4 px-2 py-1 text-xs font-semibold rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                Expired
              </span>
            )}
            <div className="text-center">
              <p className="text-2xl font-bold text-text-primary">{trip.origin_code}</p>
              <p className="text-sm text-text-secondary">{trip.origin_city}</p>
            </div>
            <div className="flex-1 flex items-center justify-center gap-2 px-4">
              <div className="h-px flex-1 bg-accent-teal opacity-50" />
              <Plane className="w-6 h-6 text-accent-teal transform rotate-45" />
              <div className="h-px flex-1 bg-accent-teal opacity-50" />
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-text-primary">{trip.destination_code}</p>
              <p className="text-sm text-text-secondary">{trip.destination_city}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent-purple/20 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-accent-purple" />
              </div>
              <div>
                <p className="text-xs text-text-secondary">Departure</p>
                <p className="font-medium text-text-primary">
                  {new Date(trip.departure_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent-orange/20 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-accent-orange" />
              </div>
              <div>
                <p className="text-xs text-text-secondary">Arrival</p>
                <p className="font-medium text-text-primary">
                  {new Date(trip.arrival_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Trip Info */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4">Trip Details</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-text-secondary">
                <Weight className="w-4 h-4" />
                <span>Remaining Space</span>
              </div>
              <div className="text-right">
                <p className="font-medium text-text-primary">
                  {remainingWeight ?? trip.available_weight} kg
                </p>
                <p className="text-xs text-text-tertiary">of {trip.available_weight} kg total</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-text-secondary">
                <DollarSign className="w-4 h-4" />
                <span>Price per kg</span>
              </div>
              <span className="font-semibold text-accent-teal-light">${trip.price_per_kg}</span>
            </div>
            {trip.flight_number && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-text-secondary">
                  <Plane className="w-4 h-4" />
                  <span>Flight Number</span>
                </div>
                <span className="font-medium text-text-primary">{trip.flight_number}</span>
              </div>
            )}
          </div>
          {trip.notes && (
            <div className="mt-4 pt-4 border-t border-border-subtle">
              <p className="text-sm text-text-secondary">{trip.notes}</p>
            </div>
          )}
        </GlassCard>

        {/* Traveler Card */}
        {traveler && (
          <GlassCard>
            <h3 className="font-semibold text-text-primary mb-4">Traveler</h3>
            <div className="flex items-center gap-4">
              <Avatar src={traveler.avatar_url} name={traveler.full_name} size="lg" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-text-primary">{traveler.full_name}</p>
                  {traveler.is_verified && <StatusBadge type="verified" size="sm" />}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <StarRating rating={traveler.rating || 0} size="sm" readonly />
                  <span className="text-sm text-text-secondary">
                    ({traveler.total_reviews || 0} reviews)
                  </span>
                </div>
                <p className="text-sm text-text-secondary mt-1">
                  {traveler.total_trips || 0} trips completed
                </p>
              </div>
            </div>
            {traveler.bio && (
              <p className="mt-4 text-sm text-text-secondary">{traveler.bio}</p>
            )}
          </GlassCard>
        )}

        {/* Reviews */}
        {reviews.length > 0 && (
          <GlassCard>
            <h3 className="font-semibold text-text-primary mb-4">Recent Reviews</h3>
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="pb-4 border-b border-border-subtle last:border-0 last:pb-0">
                  <div className="flex items-center gap-3 mb-2">
                    <Avatar
                      src={review.reviewer?.avatar_url}
                      name={review.reviewer?.full_name}
                      size="sm"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">
                        {review.reviewer?.full_name || 'Anonymous'}
                      </p>
                      <StarRating rating={review.rating} size="sm" readonly />
                    </div>
                    <span className="text-xs text-text-tertiary">
                      {new Date(review.created_at!).toLocaleDateString()}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-text-secondary">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>

      {/* Fixed Bottom CTA */}
      {!isOwnTrip && (
        <div className="fixed bottom-20 left-0 right-0 p-4 bg-gradient-to-t from-background-app to-transparent">
          <div className="max-w-md mx-auto">
            {expired ? (
              <GradientButton variant="secondary" fullWidth disabled>
                Trip Expired
              </GradientButton>
            ) : hasExistingBooking ? (
              <GradientButton variant="secondary" fullWidth disabled>
                Request Already Sent
              </GradientButton>
            ) : remainingWeight !== null && remainingWeight <= 0 ? (
              <GradientButton variant="secondary" fullWidth disabled>
                No Capacity Left
              </GradientButton>
            ) : (
              <GradientButton
                fullWidth
                onClick={() => navigate(`/booking/${trip.id}`)}
              >
                Request to Book
              </GradientButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
