
-- Create profile for existing admin user
INSERT INTO public.profiles (id, email, full_name)
VALUES ('05d9c6d5-0080-4990-a9aa-429dd33c8a5a', 'queijomineiro@gmail.com', 'Admin Empório')
ON CONFLICT (id) DO NOTHING;

-- Assign admin role
INSERT INTO public.user_roles (user_id, role)
VALUES ('05d9c6d5-0080-4990-a9aa-429dd33c8a5a', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
