-- Add webhook_secret column to payment_gateway_config for HMAC-SHA256 signature verification
ALTER TABLE public.payment_gateway_config
ADD COLUMN IF NOT EXISTS webhook_secret text NOT NULL DEFAULT '';
