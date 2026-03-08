-- Migration 004: Create avatars bucket and update players table

-- 1. Update players table
-- Change avatar column from varchar(10) to text to accommodate full URLs
ALTER TABLE public.players ALTER COLUMN avatar TYPE text;

-- 2. Create Storage Bucket
-- Ensure the avatars bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Storage Security Policies
-- Note: RLS is managed by Supabase on storage.objects, no need to ALTER TABLE

DROP POLICY IF EXISTS "Avatar Public Access" ON storage.objects;
-- Allow public read access to avatars
CREATE POLICY "Avatar Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Avatar Public Insert" ON storage.objects;
-- Allow anyone to upload avatars (since users might not be authenticated with full accounts to join a room)
CREATE POLICY "Avatar Public Insert"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Avatar Public Update" ON storage.objects;
-- Allow anyone to update avatars
CREATE POLICY "Avatar Public Update"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Avatar Public Delete" ON storage.objects;
-- Allow anyone to delete avatars
CREATE POLICY "Avatar Public Delete"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars');
