-- Run this script in your Supabase SQL Editor

-- 1. Enable PostGIS extension for spatial queries (though H3 logic in Node will do heavy lifting)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(15) UNIQUE,
  avatar_url TEXT,
  city VARCHAR(100),
  total_distance_km FLOAT DEFAULT 0,
  total_zones_owned INT DEFAULT 0,
  is_pro BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Zones Table (H3 hexagonal grid cells)
CREATE TABLE zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  h3_index VARCHAR(20) UNIQUE NOT NULL,  -- Uber H3 hex cell ID
  city VARCHAR(100),
  locality_name VARCHAR(100),           -- "Bandra West", "Koregaon Park"
  owner_id UUID REFERENCES users(id),
  owner_name VARCHAR(100),
  captured_at TIMESTAMP,
  color_hex VARCHAR(7) DEFAULT '#FF6B35',
  is_sponsored BOOLEAN DEFAULT false,
  sponsor_name VARCHAR(100),
  sponsor_logo_url TEXT
);

-- Indexes for performance
CREATE INDEX idx_zones_h3_index ON zones(h3_index);
CREATE INDEX idx_zones_city ON zones(city);

-- 4. Runs Table
CREATE TABLE runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  distance_km FLOAT,
  route_geojson JSONB,                  -- Full GPS path as GeoJSON
  zones_captured INT DEFAULT 0,
  zones_stolen INT DEFAULT 0,
  city VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Zone History Table
CREATE TABLE zone_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID REFERENCES zones(id),
  previous_owner_id UUID REFERENCES users(id),
  new_owner_id UUID REFERENCES users(id),
  stolen_at TIMESTAMP DEFAULT NOW()
);

-- 6. Notifications Table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  type VARCHAR(50),                     -- 'zone_stolen', 'achievement', 'challenge'
  message TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 7. Subscriptions Table
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  plan VARCHAR(20),                     -- 'free', 'pro'
  razorpay_subscription_id VARCHAR(100),
  started_at TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- 8. Challenges Table
CREATE TABLE challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200),
  description TEXT,
  city VARCHAR(100),
  sponsor_name VARCHAR(100),
  prize_description TEXT,
  entry_fee_inr INT DEFAULT 0,
  start_time TIMESTAMP,
  end_time TIMESTAMP,
  max_participants INT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 9. Challenge Participants
CREATE TABLE challenge_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID REFERENCES challenges(id),
  user_id UUID REFERENCES users(id),
  zones_captured INT DEFAULT 0,
  distance_km FLOAT DEFAULT 0,
  joined_at TIMESTAMP DEFAULT NOW()
);
