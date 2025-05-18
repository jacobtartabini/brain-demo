
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { ArrowLeft, Edit, Share2, Star, StarOff } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Database } from "@/integrations/supabase/types";

type Entry = Database["public"]["Tables"]["entries"]["Row"];

const EntryView = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => {
    if (!id || !user) return;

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
  }, [id, navigate, user]);

  const toggleFavorite = async () => {
    if (!entry) return;
    
    try {
      const { error } = await supabase
        .from("entries")
        .update({ is_favorite: !entry.is_favorite })
        .eq("id", entry.id);

      if (error) throw error;
      
      setEntry({ ...entry, is_favorite: !entry.is_favorite });
      
      toast.success(entry.is_favorite ? 
        "Removed from favorites" : 
        "Added to favorites"
      );
    } catch (error: any) {
      toast.error("Failed to update favorite status");
      console.error("Error updating favorite:", error);
    }
  };

  const copyShareLink = () => {
    if (!entry) return;
    
    const shareUrl = `${window.location.origin}/shared/${entry.share_id}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Share link copied to clipboard");
  };

  if (loading) {
    return (
      <div>
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mr-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-4 w-32 mb-6" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-3/4 mb-8" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-medium mb-2">Entry not found</h3>
        <p className="text-muted-foreground mb-4">
          This entry may have been deleted or you don't have permission to view it
        </p>
        <Button onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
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
          <h1 className="text-2xl font-bold">{entry.title}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={toggleFavorite}>
            {entry.is_favorite ? (
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            ) : (
              <StarOff className="h-4 w-4" />
            )}
          </Button>
          <Button variant="outline" size="icon" onClick={copyShareLink}>
            <Share2 className="h-4 w-4" />
          </Button>
          <Button onClick={() => navigate(`/dashboard/edit/${entry.id}`)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="text-sm text-muted-foreground mb-8">
        {new Date(entry.updated_at).toLocaleDateString()}
        {' · '}
        {entry.entry_type}
        {entry.is_public ? ' · Public' : ' · Private'}
        {entry.password ? ' · Password Protected' : ''}
      </div>

      <div className="prose dark:prose-invert max-w-none">
        <ReactMarkdown>
          {entry.content || "*No content*"}
        </ReactMarkdown>
      </div>
    </div>
  );
};

export default EntryView;
