
import React, { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileUploadButtonProps {
  entryId?: string;
  userId?: string;
  onFileInsert: (tag: string) => void;
  disabled?: boolean;
}

export const FileUploadButton: React.FC<FileUploadButtonProps> = ({
  entryId,
  userId,
  onFileInsert,
  disabled,
}) => {
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File) => {
    if (!userId || !entryId) {
      toast.error("Please save your entry before uploading files.");
      return;
    }
    setUploading(true);
    try {
      const filePath = `${userId}/${entryId}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("entry_attachments")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Store file metadata in the database
      const { error: dbError } = await supabase.from("files").insert({
        entry_id: entryId,
        storage_path: filePath,
        filename: file.name,
        mimetype: file.type,
        size: file.size,
      });
      if (dbError) throw dbError;
      toast.success("File uploaded!");

      const fileUrl = supabase.storage.from("entry_attachments").getPublicUrl(filePath).data.publicUrl;
      const fileExtension = file.name.split('.').pop()?.toLowerCase();

      let tag = "";
      if (fileExtension && ["png", "jpg", "jpeg", "gif", "webp"].includes(fileExtension)) {
        tag = `<img src="${fileUrl}" alt="${file.name}" />`;
      } else {
        tag = `<a href="${fileUrl}" target="_blank">${file.name}</a>`;
      }
      onFileInsert(tag);
    } catch (error: any) {
      toast.error("Error uploading file");
      console.error("File upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await handleUpload(file);
    e.target.value = "";
  };

  return (
    <>
      <input
        type="file"
        ref={fileInput}
        onChange={handleChange}
        className="hidden"
        disabled={uploading || disabled}
      />
      <Button
        variant="ghost"
        size="icon"
        disabled={uploading || disabled}
        onClick={() => fileInput.current?.click()}
        type="button"
        title="Upload File or Image"
      >
        <Upload className="h-4 w-4" />
        <span className="sr-only">Upload File</span>
      </Button>
    </>
  );
};
