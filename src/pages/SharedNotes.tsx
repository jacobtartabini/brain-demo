
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { EntryCard } from "@/components/Entries/EntryCard";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookMarked, Search, RefreshCw } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];

type Entry = {
  id: string;
  title: string;
  content: string | null;
  entry_type: EntryType;
  creator_id: string;
  creator_email?: string;
  is_favorite: boolean;
  is_pinned?: boolean;
  password?: string | null;
  share_id: string;
  updated_at: string;
};

const SharedNotes = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (user) {
      fetchPublicEntries();
    }
  }, [user]);

  const fetchPublicEntries = async () => {
    setLoading(true);
    try {
      // Fetch public entries not created by the current user
      const { data: publicEntries, error } = await supabase
        .from("entries")
        .select("*")
        .eq("is_public", true)
        .neq("creator_id", user?.id || "")
        .order("updated_at", { ascending: false });

      if (error) {
        throw error;
      }

      console.log("Found public entries:", publicEntries?.length);

      if (!publicEntries || publicEntries.length === 0) {
        setEntries([]);
        setLoading(false);
        return;
      }

      // Get creator information for each entry
      const entriesWithCreators = await Promise.all(
        publicEntries.map(async (entry) => {
          // Get creator profile info
          const { data: creatorData, error: creatorError } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", entry.creator_id)
            .single();

          if (creatorError) {
            console.error("Error fetching creator info:", creatorError);
            return {
              ...entry,
              creator_email: "Unknown User",
            };
          }

          return {
            ...entry,
            creator_email: creatorData?.full_name || "Unknown User",
          };
        })
      );

      setEntries(entriesWithCreators);
    } catch (error: any) {
      console.error("Error fetching public entries:", error);
      toast.error("Failed to load public entries");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchPublicEntries();
      return;
    }

    setSearching(true);
    try {
      // Search public entries by title and content
      const { data: searchResults, error } = await supabase
        .from("entries")
        .select("*")
        .eq("is_public", true)
        .neq("creator_id", user?.id || "")
        .or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`)
        .order("updated_at", { ascending: false });

      if (error) {
        throw error;
      }

      if (!searchResults || searchResults.length === 0) {
        setEntries([]);
        setSearching(false);
        return;
      }

      // Get creator info for search results
      const entriesWithCreators = await Promise.all(
        searchResults.map(async (entry) => {
          const { data: creatorData } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", entry.creator_id)
            .single();

          return {
            ...entry,
            creator_email: creatorData?.full_name || "Unknown User",
          };
        })
      );

      setEntries(entriesWithCreators);
    } catch (error: any) {
      console.error("Error searching public entries:", error);
      toast.error("Failed to search public entries");
    } finally {
      setSearching(false);
    }
  };

  // Function to strip HTML tags for display in card
  const stripHtmlTags = (html: string | null) => {
    if (!html) return "";
    return html.replace(/<[^>]*>/g, "");
  };

  const copyShareLink = (entry: Entry) => {
    const shareUrl = `${window.location.origin}/shared/${entry.share_id}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Share link copied to clipboard");
  };

  const addToPersonalDashboard = async (entry: Entry) => {
    if (!user) {
      toast.error("You must be logged in to add entries");
      return;
    }

    try {
      // Create a new entry for the current user based on the shared entry
      const { data, error } = await supabase
        .from("entries")
        .insert({
          title: `${entry.title} (Shared)`,
          content: entry.content,
          entry_type: entry.entry_type,
          creator_id: user.id,
          is_public: false,
          is_favorite: false,
        })
        .select();

      if (error) throw error;

      toast.success("Added to your dashboard");
    } catch (error) {
      console.error("Error adding to dashboard:", error);
      toast.error("Failed to add entry to dashboard");
    }
  };

  const toggleFavorite = async (entry: Entry) => {
    // This is a placeholder function for EntryCard compatibility
    return;
  };

  const togglePinned = async (entry: Entry) => {
    // This is a placeholder function for EntryCard compatibility
    return;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center">
            <BookMarked className="h-6 w-6 mr-2" />
            Shared Public Notes
          </h1>
          <p className="text-muted-foreground mt-1">
            Discover and explore public notes shared by other users
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={fetchPublicEntries}
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-grow">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search public notes..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
        </div>
        <Button onClick={handleSearch} disabled={searching}>
          {searching ? "Searching..." : "Search"}
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border rounded-lg p-4">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2 mb-4" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <BookMarked className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">No public notes found</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery
              ? "No public notes match your search criteria"
              : "There are no public notes shared by other users yet"}
          </p>
          <Button onClick={fetchPublicEntries} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <div key={entry.id} className="relative group">
              <EntryCard
                entry={entry}
                currentUserId={user?.id}
                stripHtmlTags={stripHtmlTags}
                toggleFavorite={toggleFavorite}
                togglePinned={togglePinned}
                copyShareLink={copyShareLink}
                addToPersonalDashboard={addToPersonalDashboard}
              />
              <Button
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                size="sm"
                onClick={() => addToPersonalDashboard(entry)}
              >
                Add to My Notes
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SharedNotes;
