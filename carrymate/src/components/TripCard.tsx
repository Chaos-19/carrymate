import { useNavigate } from 'react-router-dom';
import { Plane, Calendar, Weight, DollarSign, Star } from 'lucide-react';
import { GlassCard } from './GlassCard';
import { StatusBadge } from './StatusBadge';
import { Avatar } from './Avatar';
import { Trip, Profile } from '../lib/supabase';

interface TripCardProps {
  trip: Trip;
  traveler?: Profile | null;
  showTraveler?: boolean;
}

export function TripCard({ trip, traveler, showTraveler = true }: TripCardProps) {
  const navigate = useNavigate();

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <GlassCard
      className="hover:shadow-glow-purple transition-all duration-300"
      onClick={() => navigate(`/trip/${trip.id}`)}
    >
      <div className="flex gap-4">
        {/* Date Column */}
        <div className="flex flex-col items-center justify-center min-w-[50px]">
          <span className="text-xs text-text-secondary uppercase">
            {new Date(trip.departure_date).toLocaleDateString('en-US', { month: 'short' })}
          </span>
          <span className="text-2xl font-bold text-text-primary">
            {new Date(trip.departure_date).getDate()}
          </span>
        </div>

        {/* Route Column */}
        <div className="flex-1 min-w-0">
          {/* Route */}
          <div className="flex items-center gap-2 mb-2">
            <span className="font-semibold text-text-primary">{trip.origin_code}</span>
            <div className="flex-1 flex items-center gap-1">
              <div className="h-px flex-1 bg-accent-teal opacity-50" />
              <Plane className="w-4 h-4 text-accent-teal transform rotate-45" />
              <div className="h-px flex-1 bg-accent-teal opacity-50" />
            </div>
            <span className="font-semibold text-text-primary">{trip.destination_code}</span>
          </div>

          {/* City names */}
          <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
            <span className="truncate">{trip.origin_city}</span>
            <span className="truncate text-right">{trip.destination_city}</span>
          </div>

          {/* Trip details */}
          <div className="flex items-center gap-4 text-xs text-text-secondary">
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>{formatDate(trip.departure_date)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Weight className="w-3 h-3" />
              <span>{trip.available_weight}kg</span>
            </div>
            <div className="flex items-center gap-1 text-accent-teal-light font-medium">
              <DollarSign className="w-3 h-3" />
              <span>${trip.price_per_kg}/kg</span>
            </div>
          </div>
        </div>

        {/* Traveler Column */}
        {showTraveler && traveler && (
          <div className="flex flex-col items-center gap-1">
            <Avatar src={traveler.avatar_url} name={traveler.full_name} size="md" />
            <div className="flex items-center gap-0.5">
              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              <span className="text-xs text-text-secondary">
                {traveler.rating?.toFixed(1) || 'New'}
              </span>
            </div>
            {traveler.is_verified && <StatusBadge type="verified" size="sm" />}
          </div>
        )}
      </div>
    </GlassCard>
  );
}
