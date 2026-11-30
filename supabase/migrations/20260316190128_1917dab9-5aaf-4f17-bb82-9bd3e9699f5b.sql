
ALTER TABLE public.marketplace_links
  ADD COLUMN affiliate_code text NOT NULL DEFAULT '',
  ADD COLUMN link_type text NOT NULL DEFAULT 'direct',
  ADD COLUMN show_on_product boolean NOT NULL DEFAULT true;
