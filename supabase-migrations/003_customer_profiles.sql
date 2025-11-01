-- Customer Profiles Table
-- Tracks customer behavior, preferences, and history for personalized recommendations

CREATE TABLE IF NOT EXISTS customer_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Customer Identification
  instagram_id TEXT UNIQUE NOT NULL,
  phone_number TEXT,
  customer_name TEXT,
  
  -- Profile Status
  first_contact_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_contact_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  total_interactions INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Customer Preferences
  preferred_language TEXT DEFAULT 'ar', -- 'ar' or 'en'
  preferred_branch_id UUID REFERENCES branches(id),
  preferred_communication_style TEXT, -- 'formal', 'casual', 'mixed'
  
  -- Shopping Behavior
  budget_range_min DECIMAL(10, 2),
  budget_range_max DECIMAL(10, 2),
  average_order_value DECIMAL(10, 2),
  total_purchases INTEGER DEFAULT 0,
  
  -- Product Interests (JSONB for flexibility)
  product_categories_interested JSONB DEFAULT '[]'::jsonb, -- ["laptops", "gaming", "accessories"]
  brands_preferred JSONB DEFAULT '[]'::jsonb, -- ["Dell", "HP", "ASUS"]
  use_cases JSONB DEFAULT '[]'::jsonb, -- ["gaming", "work", "editing"]
  
  -- Conversation Intelligence
  common_questions JSONB DEFAULT '[]'::jsonb, -- Track what they usually ask
  pain_points JSONB DEFAULT '[]'::jsonb, -- ["price", "availability", "delivery"]
  objections_raised JSONB DEFAULT '[]'::jsonb, -- ["too expensive", "out of stock"]
  
  -- Purchase Journey
  viewed_products JSONB DEFAULT '[]'::jsonb, -- Track product interest
  abandoned_cart JSONB DEFAULT '[]'::jsonb, -- Products they showed interest but didn't buy
  wish_list JSONB DEFAULT '[]'::jsonb,
  last_viewed_product TEXT,
  last_inquiry_date TIMESTAMP WITH TIME ZONE,
  
  -- Customer Sentiment
  satisfaction_score DECIMAL(3, 2), -- 0.00 to 5.00
  is_vip BOOLEAN DEFAULT FALSE,
  needs_follow_up BOOLEAN DEFAULT FALSE,
  escalation_count INTEGER DEFAULT 0,
  
  -- Marketing
  accepts_promotions BOOLEAN DEFAULT TRUE,
  responds_to_urgency BOOLEAN, -- Do urgency tactics work on them?
  responds_to_discounts BOOLEAN,
  
  -- Notes & Tags
  agent_notes TEXT,
  tags JSONB DEFAULT '[]'::jsonb, -- ["high-value", "price-sensitive", "tech-savvy"]
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX idx_customer_instagram_id ON customer_profiles(instagram_id);
CREATE INDEX idx_customer_last_contact ON customer_profiles(last_contact_at DESC);
CREATE INDEX idx_customer_branch ON customer_profiles(preferred_branch_id);
CREATE INDEX idx_customer_active ON customer_profiles(is_active);
CREATE INDEX idx_customer_vip ON customer_profiles(is_vip);

-- Product Inquiry History Table
CREATE TABLE IF NOT EXISTS product_inquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_profile_id UUID REFERENCES customer_profiles(id) ON DELETE CASCADE,
  
  -- Inquiry Details
  product_name TEXT NOT NULL,
  product_category TEXT,
  brand TEXT,
  inquiry_type TEXT, -- 'availability', 'price', 'specs', 'comparison'
  
  -- Context
  mentioned_budget DECIMAL(10, 2),
  mentioned_branch TEXT,
  inquiry_message TEXT,
  
  -- Response
  was_available BOOLEAN,
  quoted_price DECIMAL(10, 2),
  resulted_in_purchase BOOLEAN DEFAULT FALSE,
  
  -- Timing
  inquired_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_inquiry_customer ON product_inquiries(customer_profile_id);
CREATE INDEX idx_inquiry_product ON product_inquiries(product_name);
CREATE INDEX idx_inquiry_date ON product_inquiries(inquired_at DESC);

-- Customer Interactions Log
CREATE TABLE IF NOT EXISTS customer_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_profile_id UUID REFERENCES customer_profiles(id) ON DELETE CASCADE,
  
  -- Interaction Details
  interaction_type TEXT NOT NULL, -- 'product_inquiry', 'price_objection', 'purchase', 'complaint'
  message_content TEXT,
  
  -- Sentiment Analysis
  detected_sentiment TEXT, -- 'positive', 'neutral', 'negative', 'frustrated'
  detected_intent TEXT, -- 'browse', 'research', 'ready_to_buy', 'comparison'
  
  -- Agent Response
  agent_response TEXT,
  response_quality_score DECIMAL(3, 2), -- Self-scored by AI
  
  -- Outcome
  was_resolved BOOLEAN,
  escalated_to_human BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_interaction_customer ON customer_interactions(customer_profile_id);
CREATE INDEX idx_interaction_date ON customer_interactions(created_at DESC);
CREATE INDEX idx_interaction_sentiment ON customer_interactions(detected_sentiment);

-- Function to update last_contact_at
CREATE OR REPLACE FUNCTION update_customer_last_contact()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE customer_profiles
  SET 
    last_contact_at = NOW(),
    total_interactions = total_interactions + 1,
    updated_at = NOW()
  WHERE id = NEW.customer_profile_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update on new interaction
CREATE TRIGGER trigger_update_customer_contact
AFTER INSERT ON customer_interactions
FOR EACH ROW
EXECUTE FUNCTION update_customer_last_contact();

-- Comments for documentation
COMMENT ON TABLE customer_profiles IS 'Stores comprehensive customer profiles for personalized service';
COMMENT ON TABLE product_inquiries IS 'Tracks all product inquiries for trend analysis and follow-ups';
COMMENT ON TABLE customer_interactions IS 'Logs all customer interactions for quality monitoring';

-- Sample VIP customer detection query (can be scheduled)
-- UPDATE customer_profiles SET is_vip = TRUE 
-- WHERE total_purchases > 3 OR average_order_value > 500 OR satisfaction_score > 4.5;
