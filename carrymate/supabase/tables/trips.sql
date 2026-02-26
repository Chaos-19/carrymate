CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    traveler_id UUID NOT NULL,
    origin_city TEXT NOT NULL,
    origin_code TEXT NOT NULL,
    destination_city TEXT NOT NULL,
    destination_code TEXT NOT NULL,
    departure_date DATE NOT NULL,
    arrival_date DATE NOT NULL,
    available_weight DECIMAL(5,2) NOT NULL,
    price_per_kg DECIMAL(10,2) NOT NULL,
    flight_number TEXT,
    notes TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active',
    'completed',
    'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);