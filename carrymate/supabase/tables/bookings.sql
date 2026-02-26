CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    sender_id UUID NOT NULL,
    traveler_id UUID NOT NULL,
    weight_requested DECIMAL(5,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    item_description TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending',
    'accepted',
    'rejected',
    'completed',
    'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);