-- DEX Order Execution System Database Schema
-- This migration creates the initial tables for order management and event tracking

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'market',
  token_in TEXT NOT NULL,
  token_out TEXT NOT NULL,
  amount_in NUMERIC(20, 8) NOT NULL,
  slippage NUMERIC(5, 4) NOT NULL DEFAULT 0.01,
  status TEXT NOT NULL DEFAULT 'created',
  attempts INT DEFAULT 0,
  error TEXT,
  executed_price NUMERIC(20, 8),
  tx_hash TEXT,
  chosen_dex TEXT,
  raydium_quote JSONB,
  meteora_quote JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create order_events table for audit trail
CREATE TABLE IF NOT EXISTS order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  payload JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_created_at ON order_events(created_at DESC);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing (optional)
-- Uncomment if you want some initial test data
-- INSERT INTO orders (id, user_id, type, token_in, token_out, amount_in, slippage, status)
-- VALUES 
--   (gen_random_uuid(), gen_random_uuid(), 'market', 'SOL', 'USDC', 1.5, 0.01, 'created'),
--   (gen_random_uuid(), gen_random_uuid(), 'market', 'SOL', 'USDT', 2.0, 0.015, 'created');
