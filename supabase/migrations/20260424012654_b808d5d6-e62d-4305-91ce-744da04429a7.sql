-- Create email-assets bucket for storing logos and images used in email templates
INSERT INTO storage.buckets (id, name, public)
VALUES ('email-assets', 'email-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Public read access (necessary for email clients to load images)
CREATE POLICY "Public read email-assets"
ON storage.objects
FOR SELECT
USING (bucket_id = 'email-assets');

-- Only admins can upload
CREATE POLICY "Admins upload email-assets"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'email-assets' AND has_role(auth.uid(), 'admin'::app_role));

-- Only admins can update
CREATE POLICY "Admins update email-assets"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'email-assets' AND has_role(auth.uid(), 'admin'::app_role));

-- Only admins can delete
CREATE POLICY "Admins delete email-assets"
ON storage.objects
FOR DELETE
USING (bucket_id = 'email-assets' AND has_role(auth.uid(), 'admin'::app_role));