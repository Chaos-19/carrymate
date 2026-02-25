import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Calendar,
  Weight,
  DollarSign,
  Plane,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase, TripInsert } from "../lib/supabase";
import {
  validateAirportCode,
  validateFutureDate,
  validateDateRange,
  validatePositiveNumber,
} from "../lib/validation";
import { Header } from "../components/Header";
import { GlassCard } from "../components/GlassCard";
import { GradientButton } from "../components/GradientButton";
import { Input } from "../components/Input";
import { TextArea } from "../components/TextArea";

export function PostTripPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    originCity: "",
    originCode: "",
    destinationCity: "",
    destinationCode: "",
    departureDate: "",
    arrivalDate: "",
    availableWeight: "",
    pricePerKg: "",
    flightNumber: "",
    notes: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.originCity.trim()) {
      setError("Please enter an origin city");
      return false;
    }
    const originCodeErr = validateAirportCode(formData.originCode);
    if (originCodeErr) {
      setError(`Origin code: ${originCodeErr}`);
      return false;
    }
    if (!formData.destinationCity.trim()) {
      setError("Please enter a destination city");
      return false;
    }
    const destCodeErr = validateAirportCode(formData.destinationCode);
    if (destCodeErr) {
      setError(`Destination code: ${destCodeErr}`);
      return false;
    }
    if (formData.originCode.toUpperCase() === formData.destinationCode.toUpperCase()) {
      setError("Origin and destination cannot be the same");
      return false;
    }
    const depDateErr = validateFutureDate(formData.departureDate, 'Departure date');
    if (depDateErr) {
      setError(depDateErr);
      return false;
    }
    const arrDateErr = validateFutureDate(formData.arrivalDate, 'Arrival date');
    if (arrDateErr) {
      setError(arrDateErr);
      return false;
    }
    const dateRangeErr = validateDateRange(formData.departureDate, formData.arrivalDate);
    if (dateRangeErr) {
      setError(dateRangeErr);
      return false;
    }
    const weightErr = validatePositiveNumber(formData.availableWeight, 'Available weight', {
      min: 1,
      max: 50,
      maxDecimals: 1,
    });
    if (weightErr) {
      setError(weightErr);
      return false;
    }
    const priceErr = validatePositiveNumber(formData.pricePerKg, 'Price per kg', {
      min: 0.5,
      max: 500,
      maxDecimals: 2,
    });
    if (priceErr) {
      setError(priceErr);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!user) {
      setError("Please log in to post a trip");
      return;
    }

    if (!validateForm()) return;

    setLoading(true);

    try {
      const tripData: TripInsert = {
        traveler_id: user.id,
        origin_city: formData.originCity,
        origin_code: formData.originCode.toUpperCase(),
        destination_city: formData.destinationCity,
        destination_code: formData.destinationCode.toUpperCase(),
        departure_date: formData.departureDate,
        arrival_date: formData.arrivalDate,
        available_weight: parseFloat(formData.availableWeight),
        price_per_kg: parseFloat(formData.pricePerKg),
        flight_number: formData.flightNumber || null,
        notes: formData.notes || null,
        status: "active",
      };

      const { error: insertError } = await supabase
        .from("trips")
        .insert(tripData);

      if (insertError) throw insertError;

      setSuccess(true);
    } catch (err: any) {
      console.error("Error posting trip:", err);
      setError(err.message || "Failed to post trip");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen pt-3">
        <Header title="Post Trip" />
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-20 h-20 rounded-full bg-accent-teal-bg flex items-center justify-center mb-6">
            <CheckCircle className="w-10 h-10 text-accent-teal-light" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            Trip Posted!
          </h2>
          <p className="text-text-secondary text-center mb-6">
            Your trip is now visible to senders looking for travelers.
          </p>
          <div className="flex gap-3 w-full max-w-xs">
            <GradientButton
              variant="secondary"
              onClick={() => setSuccess(false)}
              fullWidth
            >
              Post Another
            </GradientButton>
            <GradientButton onClick={() => navigate("/my-trips")} fullWidth>
              View Trips
            </GradientButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <Header title="Post Trip" showBack />

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Origin */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-accent-purple" />
            Origin
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input
                name="originCity"
                label="City"
                placeholder="New York"
                value={formData.originCity}
                onChange={handleChange}
                required
              />
            </div>
            <Input
              name="originCode"
              label="Code"
              placeholder="NYC"
              maxLength={3}
              value={formData.originCode}
              onChange={handleChange}
              className="uppercase"
              required
            />
          </div>
        </GlassCard>

        {/* Destination */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-accent-orange" />
            Destination
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input
                name="destinationCity"
                label="City"
                placeholder="Los Angeles"
                value={formData.destinationCity}
                onChange={handleChange}
                required
              />
            </div>
            <Input
              name="destinationCode"
              label="Code"
              placeholder="LAX"
              maxLength={3}
              value={formData.destinationCode}
              onChange={handleChange}
              className="uppercase"
              required
            />
          </div>
        </GlassCard>

        {/* Dates */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-accent-teal" />
            Travel Dates
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              name="departureDate"
              label="Departure"
              value={formData.departureDate}
              onChange={handleChange}
              min={new Date().toISOString().split("T")[0]}
              required
            />
            <Input
              type="date"
              name="arrivalDate"
              label="Arrival"
              value={formData.arrivalDate}
              onChange={handleChange}
              min={
                formData.departureDate || new Date().toISOString().split("T")[0]
              }
              required
            />
          </div>
        </GlassCard>

        {/* Capacity & Price */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Weight className="w-5 h-5 text-accent-purple" />
            Capacity & Pricing
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              name="availableWeight"
              label="Available Weight (kg)"
              placeholder="10"
              min="1"
              max="50"
              value={formData.availableWeight}
              onChange={handleChange}
              required
            />
            <Input
              type="number"
              name="pricePerKg"
              label="Price per kg ($)"
              placeholder="15"
              min="1"
              step="0.5"
              value={formData.pricePerKg}
              onChange={handleChange}
              required
            />
          </div>
        </GlassCard>

        {/* Additional Info */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Plane className="w-5 h-5 text-accent-teal" />
            Additional Info
          </h3>
          <div className="space-y-3">
            <Input
              name="flightNumber"
              label="Flight Number (optional)"
              placeholder="UA 123"
              value={formData.flightNumber}
              onChange={handleChange}
            />
            <TextArea
              name="notes"
              label="Notes (optional)"
              placeholder="Any specific requirements or information..."
              value={formData.notes}
              onChange={handleChange}
            />
          </div>
        </GlassCard>

        {error && (
          <div className="p-3 rounded-md bg-red-500/20 border border-red-500/30">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <GradientButton type="submit" fullWidth loading={loading}>
          Post Trip
        </GradientButton>
      </form>
    </div>
  );
}
