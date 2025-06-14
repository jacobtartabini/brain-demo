
-- 1. Make the storage bucket public (this does not affect security, only the UI)
UPDATE storage.buckets 
SET public = true 
WHERE id = 'entry_attachments';

-- 2. Allow anyone to view (SELECT) files in this bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE policyname = 'Allow public read access to attachments'
      AND tablename = 'objects'
      AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Allow public read access to attachments"
    ON storage.objects
    FOR SELECT
    USING (bucket_id = 'entry_attachments');
  END IF;
END $$;

-- 3. Allow authenticated users to upload files (for completeness, ensure policy exists)
DO $$
BEGIN 
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE policyname = 'Allow authenticated upload to attachments'
      AND tablename = 'objects'
      AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Allow authenticated upload to attachments"
    ON storage.objects
    FOR INSERT 
    WITH CHECK (
      bucket_id = 'entry_attachments'
      AND auth.role() = 'authenticated'
    );
  END IF;
END $$;
