import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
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
import { Save, ArrowLeft, Trash2, Upload, Pin, Star, Lock, CheckCircle, Lightbulb } from "lucide-react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Database } from "@/integrations/supabase/types";
import { Constants } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";
import { useSecureAdmin } from "@/hooks/useSecureAdmin";
import { sanitizeHtml, sanitizeInput, validateTitle, validatePassword } from "@/utils/sanitization";

type EntryType = Database["public"]["Enums"]["entry_type"];
type Entry = Database["public"]["Tables"]["entries"]["Row"];
type EntryInsert = Database["public"]["Tables"]["entries"]["Insert"];

const EntryEditor = () => {
  const { id } = useParams<{ id: string }>();
  const isNewEntry = !id || id === "new-entry";
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Use secure admin check
  const { isAdmin, loading: adminLoading } = useSecureAdmin();
  
  const [loading, setLoading] = useState(!isNewEntry);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [autoSaving, setAutoSaving] = useState(false);
  const [entry, setEntry] = useState<EntryInsert & { is_pinned?: boolean }>({
    title: "",
    content: "",
    creator_id: user?.id || "",
    entry_type: "General Note",
    is_public: false,
    is_favorite: false,
    is_pinned: false,
  });

  // Timer ref for autosave
  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const contentChangedRef = useRef(false);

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

      // Check if user is the creator of this entry
      if (data.creator_id !== user.id) {
        toast.error("You can only edit entries you've created");
        navigate(`/dashboard/entry/${id}`);
        return;
      }

      setEntry(data);
      setLastSaved(new Date(data.updated_at));
      setLoading(false);
    };

    fetchEntry();
  }, [id, isNewEntry, navigate, user]);

  // Set up autosave when entry content changes
  useEffect(() => {
    if (!isNewEntry && !loading && user && entry.id) {
      // Clear any existing timer
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }

      // Only set the timer if content has changed
      if (contentChangedRef.current) {
        autosaveTimerRef.current = setTimeout(() => {
          handleAutosave();
        }, 5000); // Autosave after 5 seconds of inactivity
      }
    }

    // Cleanup function
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [entry, loading, user, isNewEntry]);

  const handleAutosave = async () => {
    if (isNewEntry || !entry.id || !user) return;
    
    if (!entry.title?.trim()) return;
    
    try {
      setAutoSaving(true);
      
      // Sanitize content before saving
      const sanitizedContent = sanitizeHtml(entry.content || '');
      
      const { error } = await supabase
        .from("entries")
        .update({
          title: sanitizeInput(entry.title),
          content: sanitizedContent,
          entry_type: entry.entry_type,
          is_public: entry.is_public,
          is_favorite: entry.is_favorite,
          is_pinned: entry.is_pinned,
          password: entry.password,
          updated_at: new Date().toISOString(),
        })
        .eq("id", entry.id);

      if (error) throw error;
      
      const now = new Date();
      setLastSaved(now);
      contentChangedRef.current = false;
      
      // Show a subtle toast message
      toast.success("Changes autosaved", {
        duration: 2000,
      });
    } catch (error: any) {
      console.error("Error autosaving entry:", error);
    } finally {
      setAutoSaving(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error("You must be logged in to save entries");
      return;
    }
    
    // Validate title
    const titleValidation = validateTitle(entry.title || '');
    if (!titleValidation.isValid) {
      toast.error(titleValidation.error);
      return;
    }

    // Validate password if provided
    const passwordValidation = validatePassword(entry.password || '');
    if (!passwordValidation.isValid) {
      toast.error(passwordValidation.error);
      return;
    }

    if (!entry.entry_type) {
      toast.error("Please select a category");
      return;
    }

    setSaving(true);

    try {
      // Sanitize inputs
      const sanitizedTitle = sanitizeInput(entry.title);
      const sanitizedContent = sanitizeHtml(entry.content || '');
      const sanitizedPassword = entry.password ? sanitizeInput(entry.password) : null;

      if (isNewEntry) {
        // Ensure creator_id is set properly before insert
        const entryToInsert: EntryInsert & { is_pinned?: boolean; is_postscript?: boolean } = {
          ...entry,
          title: sanitizedTitle,
          content: sanitizedContent,
          password: sanitizedPassword,
          creator_id: user.id,
        };

        const { data, error } = await supabase
          .from("entries")
          .insert(entryToInsert)
          .select();

        if (error) throw error;
        
        // Update the entry ID for autosave functionality
        if (data && data.length > 0) {
          setEntry(prev => ({ ...prev, id: data[0].id }));
        }
        
        toast.success("Entry created successfully");
        
        // Navigate back to the previous page after save
        navigate("/dashboard");
      } else {
        const { error } = await supabase
          .from("entries")
          .update({
            title: sanitizedTitle,
            content: sanitizedContent,
            entry_type: entry.entry_type,
            is_public: entry.is_public,
            is_favorite: entry.is_favorite,
            is_pinned: entry.is_pinned,
            is_postscript: entry.is_postscript,
            password: sanitizedPassword,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);

        if (error) throw error;
        
        const now = new Date();
        setLastSaved(now);
        contentChangedRef.current = false;
        
        toast.success("Entry saved successfully");
        
        // Navigate back to the previous page after save
        if (location.state && location.state.from) {
          navigate(location.state.from);
        } else {
          navigate("/dashboard");
        }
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
    if (!user) {
      toast.error("You must be logged in to upload files");
      return;
    }
    
    // For new entries, we need to save the entry first
    if (isNewEntry) {
      toast.error("Please save the entry before uploading files");
      return;
    }
    
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    
    try {
      // Upload the file to storage
      const filePath = `${user.id}/${id}/${file.name}`;
      const { error: uploadError, data } = await supabase.storage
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
      
      let contentUpdate = '';
      
      if (fileExtension && ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(fileExtension)) {
        contentUpdate = `<img src="${fileUrl}" alt="${file.name}" />`;
      } else {
        contentUpdate = `<a href="${fileUrl}" target="_blank">${file.name}</a>`;
      }
      
      const newContent = (entry.content || '') + contentUpdate;
      setEntry(prev => ({
        ...prev,
        content: newContent
      }));
      
      // Mark content as changed for autosave
      contentChangedRef.current = true;
      
    } catch (error: any) {
      toast.error("Error uploading file");
      console.error("Error uploading file:", error);
    } finally {
      // Reset the file input
      e.target.value = '';
    }
  }, [id, isNewEntry, user, entry.content]);

  // Handle content changes and mark for autosave
  const handleContentChange = (newContent: string) => {
    // Sanitize content in real-time
    const sanitizedContent = sanitizeHtml(newContent);
    setEntry(prev => ({ ...prev, content: sanitizedContent }));
    contentChangedRef.current = true;
  };

  // Handle field changes and mark for autosave
  const handleFieldChange = (field: string, value: any) => {
    // Sanitize text inputs
    if (field === 'title' && typeof value === 'string') {
      value = sanitizeInput(value);
    }
    if (field === 'password' && typeof value === 'string') {
      value = sanitizeInput(value);
    }
    
    setEntry(prev => ({ ...prev, [field]: value }));
    contentChangedRef.current = true;
  };

  if (loading || adminLoading) {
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
          <Button variant="ghost" onClick={() => navigate(-1)} className="mr-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">
            {isNewEntry ? "Create New Entry" : "Edit Entry"}
          </h1>
        </div>
        <div className="flex gap-2 items-center">
          {!isNewEntry && lastSaved && (
            <div className="text-xs text-muted-foreground flex items-center">
              {autoSaving ? (
                <>Saving...</>
              ) : (
                <>
                  <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                  Last saved: {lastSaved.toLocaleTimeString()}
                </>
              )}
            </div>
          )}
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
            onChange={(e) => handleFieldChange("title", e.target.value)}
            placeholder="Enter a title"
            className="max-w-2xl mt-1"
            maxLength={200}
          />
        </div>

        <div>
          <Label htmlFor="type">Category</Label>
          <Select
            value={entry.entry_type}
            onValueChange={(value) => handleFieldChange("entry_type", value as EntryType)}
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
              onChange={handleContentChange}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-medium mb-4">Entry Status</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="public" 
                    checked={entry.is_public || false}
                    onCheckedChange={(checked) => 
                      handleFieldChange("is_public", checked === true)
                    }
                  />
                  <Label htmlFor="public" className="flex items-center">
                    Make Public
                  </Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="favorite" 
                    checked={entry.is_favorite || false}
                    onCheckedChange={(checked) => 
                      handleFieldChange("is_favorite", checked === true)
                    }
                  />
                  <Label htmlFor="favorite" className="flex items-center">
                    <Star className="h-4 w-4 mr-2" />
                    Add to Favorites
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="pinned" 
                    checked={entry.is_pinned || false}
                    onCheckedChange={(checked) => 
                      handleFieldChange("is_pinned", checked === true)
                    }
                  />
                  <Label htmlFor="pinned" className="flex items-center">
                    <Pin className="h-4 w-4 mr-2" />
                    Pin to Dashboard
                  </Label>
                </div>

                {isAdmin && (
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="postscript" 
                      checked={entry.is_postscript || false}
                      onCheckedChange={(checked) => 
                        handleFieldChange("is_postscript", checked === true)
                      }
                    />
                    <Label htmlFor="postscript" className="flex items-center">
                      <Lightbulb className="h-4 w-4 mr-2" />
                      Add to Postscript
                    </Label>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <h3 className="flex items-center text-lg font-medium mb-4">
                <Lock className="h-4 w-4 mr-2" />
                Password Protection
              </h3>
              <div className="space-y-4">
                <Label htmlFor="password">Password (Optional)</Label>
                <Input
                  id="password"
                  type="password"
                  value={entry.password || ""}
                  onChange={(e) => handleFieldChange("password", e.target.value)}
                  placeholder="Leave blank for no password"
                  className="max-w-full"
                  maxLength={50}
                />
                <p className="text-sm text-muted-foreground">
                  Add a password to protect this entry when shared. When protected:
                </p>
                <ul className="text-sm list-disc list-inside text-muted-foreground">
                  <li>Content preview will be hidden on dashboard</li>
                  <li>Password entry will be required to view content</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EntryEditor;
