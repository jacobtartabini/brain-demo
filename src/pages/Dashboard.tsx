
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { Plus, Star, StarOff, Share2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Database } from "@/integrations/supabase/types";

type Entry = Database["public"]["Tables"]["entries"]["Row"];

const Dashboard = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("query") || "";

  useEffect(() => {
    const fetchEntries = async () => {
      if (!user) return;
      
      setLoading(true);
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) {
        toast.error("Failed to load entries");
        console.error("Error fetching entries:", error);
      } else {
        setEntries(data || []);
      }
      setLoading(false);
    };

    fetchEntries();
  }, [user]);

  const toggleFavorite = async (entry: Entry) => {
    const { error } = await supabase
      .from("entries")
      .update({ is_favorite: !entry.is_favorite })
      .eq("id", entry.id);

    if (error) {
      toast.error("Failed to update favorite status");
    } else {
      // Update local state
      setEntries(entries.map(e => 
        e.id === entry.id ? { ...e, is_favorite: !e.is_favorite } : e
      ));
      
      if (!entry.is_favorite) {
        toast.success("Added to favorites");
      } else {
        toast.success("Removed from favorites");
      }
    }
  };

  const copyShareLink = (entry: Entry) => {
    const shareUrl = `${window.location.origin}/shared/${entry.share_id}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Share link copied to clipboard");
  };

  // Clean HTML content for preview
  const stripHtmlTags = (html: string | null) => {
    if (!html) return "";
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || "";
  };

  // Filter entries based on search query
  const filteredEntries = useMemo(() => {
    if (!searchQuery) return entries;
    
    return entries.filter(entry => 
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.entry_type && entry.entry_type.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (entry.content && stripHtmlTags(entry.content).toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [entries, searchQuery]);

  // Separate favorite entries
  const favoriteEntries = useMemo(() => 
    filteredEntries.filter(entry => entry.is_favorite),
    [filteredEntries]
  );
  
  const nonFavoriteEntries = useMemo(() => 
    filteredEntries.filter(entry => !entry.is_favorite),
    [filteredEntries]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Your Knowledge Base</h1>
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
            <CardFooter>
              <Skeleton className="h-10 w-24" />
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }

  // Render "No entries found" message when search has no results
  if (filteredEntries.length === 0 && searchQuery) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Your Knowledge Base</h1>
          <Link to="/dashboard/new-entry">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </Link>
        </div>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium mb-2">No entries found</h3>
          <p className="text-muted-foreground mb-4">
            No entries match your search: "{searchQuery}"
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Your Knowledge Base</h1>
        <Link to="/dashboard/new-entry">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Entry
          </Button>
        </Link>
      </div>

      {entries.length === 0 && !searchQuery ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium mb-2">No entries yet</h3>
          <p className="text-muted-foreground mb-4">
            Start building your knowledge base by creating your first entry
          </p>
          <Link to="/dashboard/new-entry">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Entry
            </Button>
          </Link>
        </div>
      ) : (
        <div>
          {/* Favorites section */}
          {favoriteEntries.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400 mr-2" />
                Favorites
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {favoriteEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    toggleFavorite={toggleFavorite}
                    copyShareLink={copyShareLink}
                    stripHtmlTags={stripHtmlTags}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* All entries or filtered entries */}
          {nonFavoriteEntries.length > 0 && (
            <div>
              {favoriteEntries.length > 0 && (
                <h2 className="text-xl font-semibold mb-4">All Entries</h2>
              )}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {nonFavoriteEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    toggleFavorite={toggleFavorite}
                    copyShareLink={copyShareLink}
                    stripHtmlTags={stripHtmlTags}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Extract entry card into a separate component for better readability
type EntryCardProps = {
  entry: Entry;
  toggleFavorite: (entry: Entry) => void;
  copyShareLink: (entry: Entry) => void;
  stripHtmlTags: (html: string | null) => string;
};

const EntryCard = ({ entry, toggleFavorite, copyShareLink, stripHtmlTags }: EntryCardProps) => {
  return (
    <Card key={entry.id} className="flex flex-col">
      <CardHeader>
        <div className="flex justify-between items-start">
          <Link to={`/dashboard/entry/${entry.id}`}>
            <CardTitle className="text-lg hover:text-blue-600 hover:underline transition-colors">
              {entry.title}
            </CardTitle>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => toggleFavorite(entry)}
          >
            {entry.is_favorite ? (
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            ) : (
              <StarOff className="h-4 w-4" />
            )}
          </Button>
        </div>
        <div className="text-xs text-muted-foreground">
          {new Date(entry.updated_at).toLocaleDateString()}
          {' · '}
          {entry.entry_type}
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className="text-sm line-clamp-3">
          {stripHtmlTags(entry.content) || "No content"}
        </p>
      </CardContent>
      <CardFooter className="border-t pt-4">
        <div className="flex justify-between w-full">
          <Link to={`/dashboard/entry/${entry.id}`}>
            <Button variant="outline" size="sm">
              View
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => copyShareLink(entry)}
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};

export default Dashboard;
