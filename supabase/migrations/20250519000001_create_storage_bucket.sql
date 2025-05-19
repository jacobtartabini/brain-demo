
-- Create a storage bucket for entry attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('entry_attachments', 'Entry Attachments', true);

-- Set up access control for the bucket
CREATE POLICY "Public Access" ON storage.objects
  FOR SELECT USING (bucket_id = 'entry_attachments');

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated Users can upload files" ON storage.objects
  FOR INSERT 
  WITH CHECK (
    bucket_id = 'entry_attachments' AND 
    auth.role() = 'authenticated'
  );

-- Allow users to update and delete their own files
CREATE POLICY "Users can update their own files" ON storage.objects
  FOR UPDATE 
  USING (
    bucket_id = 'entry_attachments' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own files" ON storage.objects
  FOR DELETE 
  USING (
    bucket_id = 'entry_attachments' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );
