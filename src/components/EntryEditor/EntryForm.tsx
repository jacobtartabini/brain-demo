
import React, { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Upload } from "lucide-react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Constants } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { sanitizeHtml } from "@/utils/sanitization";
import { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];
type EntryInsert = Database["public"]["Tables"]["entries"]["Insert"];

interface EntryFormProps {
  entry: EntryInsert & { is_pinned?: boolean };
  isNewEntry: boolean;
  userId?: string;
  onFieldChange: (field: string, value: any) => void;
  onContentChange: (content: string) => void;
  markContentChanged: () => void;
}

export const EntryForm: React.FC<EntryFormProps> = ({
  entry,
  isNewEntry,
  userId,
  onFieldChange,
  onContentChange,
  markContentChanged
}) => {
  const entryTypes = Constants.public.Enums.entry_type;

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!userId) {
      toast.error("You must be logged in to upload files");
      return;
    }
    
    if (isNewEntry) {
      toast.error("Please save the entry before uploading files");
      return;
    }
    
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    
    try {
      const filePath = `${userId}/${entry.id}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("entry_attachments")
        .upload(filePath, file);
        
      if (uploadError) throw uploadError;
      
      const { error: dbError } = await supabase
        .from("files")
        .insert({
          entry_id: entry.id,
          storage_path: filePath,
          filename: file.name,
          mimetype: file.type,
          size: file.size
        });
        
      if (dbError) throw dbError;
      
      toast.success("File uploaded successfully");
      
      const fileUrl = supabase.storage.from("entry_attachments").getPublicUrl(filePath).data.publicUrl;
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      
      let contentUpdate = '';
      
      if (fileExtension && ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(fileExtension)) {
        contentUpdate = `<img src="${fileUrl}" alt="${file.name}" />`;
      } else {
        contentUpdate = `<a href="${fileUrl}" target="_blank">${file.name}</a>`;
      }
      
      const newContent = (entry.content || '') + contentUpdate;
      onContentChange(newContent);
      markContentChanged();
      
    } catch (error: any) {
      toast.error("Error uploading file");
      console.error("Error uploading file:", error);
    } finally {
      e.target.value = '';
    }
  }, [entry.id, isNewEntry, userId, entry.content, onContentChange, markContentChanged]);

  const handleContentChangeInternal = (newContent: string) => {
    const sanitizedContent = sanitizeHtml(newContent);
    onContentChange(sanitizedContent);
    markContentChanged();
  };

  const handleFieldChangeInternal = (field: string, value: any) => {
    onFieldChange(field, value);
    markContentChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={entry.title || ""}
          onChange={(e) => handleFieldChangeInternal("title", e.target.value)}
          placeholder="Enter a title"
          className="max-w-2xl mt-1"
          maxLength={200}
        />
      </div>

      <div>
        <Label htmlFor="type">Category</Label>
        <Select
          value={entry.entry_type}
          onValueChange={(value) => handleFieldChangeInternal("entry_type", value as EntryType)}
          required
        >
          <SelectTrigger className="max-w-xs mt-1">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {entryTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="mt-2">
          <Badge variant="outline">{entry.entry_type}</Badge>
        </div>
      </div>

      <div>
        <Label htmlFor="content">Content</Label>
        <div className="mt-1">
          <RichTextEditor
            content={entry.content || ''}
            onChange={handleContentChangeInternal}
          />
        </div>
      </div>

      <div>
        <Label>File Upload</Label>
        <div className="mt-1">
          <Label htmlFor="file-upload" className="cursor-pointer">
            <div className="flex items-center gap-2 py-2 px-4 border rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 max-w-xs">
              <Upload className="h-4 w-4" />
              <span>Upload File</span>
            </div>
            <input
              id="file-upload"
              type="file"
              onChange={handleFileUpload}
              className="hidden"
            />
          </Label>
          <p className="text-sm text-muted-foreground mt-1">
            Upload images, PDFs, or other files to include in your entry
          </p>
        </div>
      </div>
    </div>
  );
};
