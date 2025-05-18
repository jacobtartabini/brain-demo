
import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { Save, ArrowLeft, Trash2, Upload } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import ReactMarkdown from 'react-markdown';
import { Database } from "@/integrations/supabase/types";
import { Constants } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];
type Entry = Database["public"]["Tables"]["entries"]["Row"];
type EntryInsert = Database["public"]["Tables"]["entries"]["Insert"];

const EntryEditor = () => {
  const { id } = useParams<{ id: string }>();
  const isNewEntry = !id || id === "new-entry";
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(!isNewEntry);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [entry, setEntry] = useState<EntryInsert>({
    title: "",
    content: "",
    creator_id: user?.id || "",
    entry_type: "General Note",
    is_public: false,
    is_favorite: false,
  });

  // Available entry types from the Supabase constants
  const entryTypes = Constants.public.Enums.entry_type;

  useEffect(() => {
    // Always update creator_id when user changes, especially important for new entries
    if (user) {
      setEntry(prev => ({
        ...prev,
        creator_id: user.id
      }));
    }
  }, [user]);

  useEffect(() => {
    if (isNewEntry) {
      // For new entries, just ensure we're not loading
      setLoading(false);
      return;
    }
    
    if (!user) return;

    const fetchEntry = async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        toast.error("Failed to load entry");
        navigate("/dashboard");
        return;
      }

      setEntry(data);
      setLoading(false);
    };

    fetchEntry();
  }, [id, isNewEntry, navigate, user]);

  const handleSave = async () => {
    if (!user) {
      toast.error("You must be logged in to save entries");
      return;
    }
    
    if (!entry.title?.trim()) {
      toast.error("Please enter a title");
      return;
    }

    setSaving(true);

    try {
      if (isNewEntry) {
        // Ensure creator_id is set properly before insert
        const entryToInsert: EntryInsert = {
          ...entry,
          creator_id: user.id,
        };

        const { data, error } = await supabase
          .from("entries")
          .insert(entryToInsert)
          .select();

        if (error) throw error;
        
        toast.success("Entry created successfully");
        // Only navigate if we have data returned
        if (data && data.length > 0) {
          navigate(`/dashboard/entry/${data[0].id}`);
        } else {
          console.error("No entry ID returned after creation");
          navigate("/dashboard");
        }
      } else {
        const { error } = await supabase
          .from("entries")
          .update({
            title: entry.title,
            content: entry.content,
            entry_type: entry.entry_type,
            is_public: entry.is_public,
            is_favorite: entry.is_favorite,
            password: entry.password,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);

        if (error) throw error;
        
        toast.success("Entry saved successfully");
      }
    } catch (error: any) {
      toast.error("Error saving entry");
      console.error("Error saving entry:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || isNewEntry || !confirm("Are you sure you want to delete this entry?")) return;
    
    try {
      const { error } = await supabase
        .from("entries")
        .delete()
        .eq("id", id);

      if (error) throw error;
      
      toast.success("Entry deleted successfully");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error("Error deleting entry");
      console.error("Error deleting entry:", error);
    }
  };

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !id || isNewEntry) {
      toast.error("Please save the entry before uploading files");
      return;
    }
    
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    
    try {
      // Upload the file to storage
      const filePath = `${user.id}/${id}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("entry_attachments")
        .upload(filePath, file);
        
      if (uploadError) throw uploadError;
      
      // Create a record in the files table
      const { error: dbError } = await supabase
        .from("files")
        .insert({
          entry_id: id,
          storage_path: filePath,
          filename: file.name,
          mimetype: file.type,
          size: file.size
        });
        
      if (dbError) throw dbError;
      
      toast.success("File uploaded successfully");
      
      // Add the file reference to the editor
      const fileUrl = supabase.storage.from("entry_attachments").getPublicUrl(filePath).data.publicUrl;
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      
      let markdownInsert = '';
      
      if (fileExtension && ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(fileExtension)) {
        markdownInsert = `\n![${file.name}](${fileUrl})\n`;
      } else {
        markdownInsert = `\n[${file.name}](${fileUrl})\n`;
      }
      
      setEntry(prev => ({
        ...prev,
        content: (prev.content || '') + markdownInsert
      }));
      
    } catch (error: any) {
      toast.error("Error uploading file");
      console.error("Error uploading file:", error);
    } finally {
      // Reset the file input
      e.target.value = '';
    }
  }, [id, isNewEntry, user]);

  if (loading) {
    return (
      <div>
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mr-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Skeleton className="h-8 w-64" />
        </div>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-8 w-full mb-4" />
            <Skeleton className="h-4 w-3/4 mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-1/2 mb-8" />
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mr-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">
            {isNewEntry ? "Create New Entry" : "Edit Entry"}
          </h1>
        </div>
        <div className="flex gap-2">
          {!isNewEntry && (
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          )}
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={entry.title || ""}
            onChange={(e) => setEntry({ ...entry, title: e.target.value })}
            placeholder="Enter a title"
            className="max-w-2xl mt-1"
          />
        </div>

        <div>
          <Label htmlFor="type">Type</Label>
          <Select
            value={entry.entry_type}
            onValueChange={(value) => setEntry({ ...entry, entry_type: value as EntryType })}
          >
            <SelectTrigger className="max-w-xs mt-1">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {entryTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="content">Content</Label>
            <Button variant="outline" size="sm" onClick={() => setPreviewMode(!previewMode)}>
              {previewMode ? "Edit Mode" : "Preview Mode"}
            </Button>
          </div>
          
          <div className="mt-1">
            {previewMode ? (
              <Card className="p-4 min-h-[400px] overflow-auto prose dark:prose-invert max-w-none">
                <ReactMarkdown>{entry.content || ''}</ReactMarkdown>
              </Card>
            ) : (
              <Textarea
                id="content"
                value={entry.content || ""}
                onChange={(e) => setEntry({ ...entry, content: e.target.value })}
                placeholder="Write your content in Markdown..."
                className="min-h-[400px] font-mono"
              />
            )}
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

        <div className="flex space-x-8 mt-4">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="public" 
              checked={entry.is_public || false}
              onCheckedChange={(checked) => 
                setEntry({ ...entry, is_public: checked === true })
              }
            />
            <Label htmlFor="public">Make Public</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="favorite" 
              checked={entry.is_favorite || false}
              onCheckedChange={(checked) => 
                setEntry({ ...entry, is_favorite: checked === true })
              }
            />
            <Label htmlFor="favorite">Add to Favorites</Label>
          </div>
        </div>

        <div>
          <Label htmlFor="password">Password Protection (Optional)</Label>
          <Input
            id="password"
            type="password"
            value={entry.password || ""}
            onChange={(e) => setEntry({ ...entry, password: e.target.value })}
            placeholder="Leave blank for no password"
            className="max-w-xs mt-1"
          />
          <p className="text-sm text-muted-foreground mt-1">
            Add a password to protect this entry when shared
          </p>
        </div>
      </div>
    </div>
  );
};

export default EntryEditor;
