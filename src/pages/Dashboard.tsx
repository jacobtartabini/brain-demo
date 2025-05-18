import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { Plus, Star, StarOff, Share2, Pin, PinOff } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Database } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

type Entry = Database["public"]["Tables"]["entries"]["Row"] & {
  creator_email?: string;
  last_editor_email?: string;
};

const Dashboard = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("query") || "";
  const [stats, setStats] = useState({
    total: 0,
    favorites: 0,
    recentUpdates: 0,
    lastEditedDate: "",
  });

  useEffect(() => {
    const fetchEntries = async () => {
      if (!user) return;
      
      setLoading(true);
      
      // Get entries with creator profile information
      const { data, error } = await supabase
        .from("entries")
        .select(`
          *,
          creator:profiles!entries_creator_id_fkey(id, email)
        `)
        .order("updated_at", { ascending: false });

      if (error) {
        toast.error("Failed to load entries");
        console.error("Error fetching entries:", error);
      } else {
        // Transform data to include email from profiles
        const entriesWithEmail = data?.map(entry => {
          // Access email from auth.users through profiles if available
          let creatorEmail = "Unknown";
          if (entry.creator && entry.creator.id) {
            // Get email from the auth system if possible
            creatorEmail = user.id === entry.creator.id ? user.email || "Unknown" : "Unknown";
          }
          
          return {
            ...entry,
            creator_email: creatorEmail,
          };
        }) || [];
        
        setEntries(entriesWithEmail);
        
        // Calculate stats
        const now = new Date();
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        setStats({
          total: entriesWithEmail.length,
          favorites: entriesWithEmail.filter(e => e.is_favorite).length,
          recentUpdates: entriesWithEmail.filter(e => 
            new Date(e.updated_at) > oneWeekAgo
          ).length,
          lastEditedDate: entriesWithEmail.length > 0 ? 
            new Date(entriesWithEmail[0].updated_at).toLocaleDateString() : 
            "No entries yet",
        });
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
      
      // Update stats
      setStats(prev => ({
        ...prev,
        favorites: entry.is_favorite 
          ? prev.favorites - 1 
          : prev.favorites + 1
      }));
      
      if (!entry.is_favorite) {
        toast.success("Added to favorites");
      } else {
        toast.success("Removed from favorites");
      }
    }
  };

  const togglePinned = async (entry: Entry) => {
    // Use optional chaining for type safety
    const isPinned = entry.is_pinned || false;
    
    const { error } = await supabase
      .from("entries")
      .update({ is_pinned: !isPinned })
      .eq("id", entry.id);

    if (error) {
      toast.error("Failed to update pinned status");
    } else {
      // Update local state
      setEntries(entries.map(e => 
        e.id === entry.id ? { ...e, is_pinned: !isPinned } : e
      ));
      
      if (!isPinned) {
        toast.success("Entry pinned to dashboard");
      } else {
        toast.success("Entry unpinned");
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

  // Group entries by categories
  const pinnedEntries = useMemo(() => 
    filteredEntries.filter(entry => entry.is_pinned),
    [filteredEntries]
  );
  
  const favoriteEntries = useMemo(() => 
    filteredEntries.filter(entry => entry.is_favorite && !entry.is_pinned),
    [filteredEntries]
  );
  
  const recentEntries = useMemo(() => 
    filteredEntries.filter(entry => !entry.is_favorite && !entry.is_pinned),
    [filteredEntries]
  );

  // Get a random entry for the spotlight
  const spotlightEntry = useMemo(() => {
    if (entries.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * entries.length);
    return entries[randomIndex];
  }, [entries]);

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
          <div className="mb-6">
            <div className="inline-block p-6 rounded-full bg-primary/10 mb-4">
              <div className="text-4xl">💡</div>
            </div>
            <h3 className="text-lg font-medium mb-2">Your Brain is empty right now</h3>
            <p className="text-muted-foreground mb-6">
              Start adding your first idea or knowledge entry
            </p>
          </div>
          <Link to="/dashboard/new-entry">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              Create First Entry
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Welcome section with metrics */}
          <Card className="bg-gradient-to-r from-primary/10 to-secondary/10">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between">
                <div className="mb-4 md:mb-0">
                  <h2 className="text-2xl font-bold mb-1">
                    {new Date().getHours() < 12
                      ? "Good morning"
                      : new Date().getHours() < 18
                      ? "Good afternoon"
                      : "Good evening"}
                    , {user?.email?.split('@')[0]}!
                  </h2>
                  <p className="text-muted-foreground">
                    {new Date().toLocaleDateString(undefined, { 
                      weekday: 'long', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="p-3 bg-background rounded-lg">
                    <div className="text-2xl font-bold">{stats.total}</div>
                    <div className="text-xs text-muted-foreground">Total Entries</div>
                  </div>
                  <div className="p-3 bg-background rounded-lg">
                    <div className="text-2xl font-bold">{stats.favorites}</div>
                    <div className="text-xs text-muted-foreground">Favorites</div>
                  </div>
                  <div className="p-3 bg-background rounded-lg">
                    <div className="text-2xl font-bold">{stats.recentUpdates}</div>
                    <div className="text-xs text-muted-foreground">Recent Updates</div>
                  </div>
                  <div className="p-3 bg-background rounded-lg">
                    <div className="text-sm font-bold">{stats.lastEditedDate}</div>
                    <div className="text-xs text-muted-foreground">Last Edit</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pinned entries section */}
          {pinnedEntries.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Pin className="h-5 w-5 mr-2" />
                Pinned Entries
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pinnedEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    toggleFavorite={toggleFavorite}
                    togglePinned={togglePinned}
                    copyShareLink={copyShareLink}
                    stripHtmlTags={stripHtmlTags}
                    currentUserId={user?.id}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* Recently Updated Section (horizontal scroll) */}
          {recentEntries.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Recently Updated</h2>
              <ScrollArea className="whitespace-nowrap pb-4">
                <div className="flex space-x-4">
                  {recentEntries.slice(0, Math.min(8, recentEntries.length)).map((entry) => (
                    <Card key={entry.id} className="w-[300px] flex-shrink-0">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <Link to={`/dashboard/entry/${entry.id}`}>
                            <CardTitle className="text-lg hover:text-blue-600 hover:underline transition-colors line-clamp-1">
                              {entry.title}
                            </CardTitle>
                          </Link>
                        </div>
                        <div className="flex flex-wrap gap-1 my-1">
                          <Badge variant="outline" className="text-xs">
                            {entry.entry_type}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(entry.updated_at).toLocaleDateString()}
                        </div>
                      </CardHeader>
                      <CardContent className="h-16 overflow-hidden">
                        <p className="text-sm line-clamp-3">
                          {stripHtmlTags(entry.content) || "No content"}
                        </p>
                      </CardContent>
                      <CardFooter className="border-t pt-3">
                        <Button variant="outline" size="sm" asChild className="w-full">
                          <Link to={`/dashboard/entry/${entry.id}`}>View</Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </div>
          )}
          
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
                    togglePinned={togglePinned}
                    copyShareLink={copyShareLink}
                    stripHtmlTags={stripHtmlTags}
                    currentUserId={user?.id}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* All entries or filtered entries */}
          {recentEntries.length > 0 && (favoriteEntries.length > 0 || pinnedEntries.length > 0) && (
            <div>
              <h2 className="text-xl font-semibold mb-4">All Entries</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {recentEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    toggleFavorite={toggleFavorite}
                    togglePinned={togglePinned}
                    copyShareLink={copyShareLink}
                    stripHtmlTags={stripHtmlTags}
                    currentUserId={user?.id}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* Entry Spotlight */}
          {spotlightEntry && entries.length > 3 && (
            <div className="mt-10">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <div className="mr-2">✨</div>
                Entry Spotlight
              </h2>
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle>{spotlightEntry.title}</CardTitle>
                  <div className="flex flex-wrap gap-1 my-1">
                    <Badge variant="outline">
                      {spotlightEntry.entry_type}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-3">
                    {stripHtmlTags(spotlightEntry.content) || "No content"}
                  </p>
                </CardContent>
                <CardFooter className="border-t pt-4">
                  <Link to={`/dashboard/entry/${spotlightEntry.id}`}>
                    <Button>Read More</Button>
                  </Link>
                </CardFooter>
              </Card>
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
  togglePinned: (entry: Entry) => void;
  copyShareLink: (entry: Entry) => void;
  stripHtmlTags: (html: string | null) => string;
  currentUserId: string | undefined;
};

const EntryCard = ({ 
  entry, 
  toggleFavorite, 
  togglePinned,
  copyShareLink, 
  stripHtmlTags,
  currentUserId
}: EntryCardProps) => {
  const isPinned = entry.is_pinned || false;
  const isCreator = currentUserId === entry.creator_id;
  
  // If password protected, don't show content preview
  const hasPassword = !!entry.password;
  
  return (
    <Card key={entry.id} className={`flex flex-col ${isPinned ? 'border-primary/50' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <Link to={`/dashboard/entry/${entry.id}`}>
            <CardTitle className="text-lg hover:text-blue-600 hover:underline transition-colors line-clamp-2">
              {entry.title}
              {hasPassword && <span className="ml-2">🔒</span>}
            </CardTitle>
          </Link>
          <div className="flex">
            {isCreator && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => togglePinned(entry)}
                className="h-8 w-8"
              >
                {isPinned ? (
                  <PinOff className="h-4 w-4" />
                ) : (
                  <Pin className="h-4 w-4" />
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => toggleFavorite(entry)}
              className="h-8 w-8"
            >
              {entry.is_favorite ? (
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              ) : (
                <StarOff className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 my-1">
          <Badge variant="outline" className="text-xs">
            {entry.entry_type}
          </Badge>
        </div>
        <div className="text-xs text-muted-foreground flex flex-wrap justify-between">
          <span>
            {new Date(entry.updated_at).toLocaleDateString()}
          </span>
          {entry.creator_email && (
            <span className="text-xs">
              by {entry.creator_email.split('@')[0]}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        {!hasPassword && (
          <p className="text-sm line-clamp-3">
            {stripHtmlTags(entry.content) || "No content"}
          </p>
        )}
        {hasPassword && (
          <p className="text-sm italic text-muted-foreground">
            This entry is password protected
          </p>
        )}
      </CardContent>
      <CardFooter className="border-t pt-3">
        <div className="flex justify-between w-full">
          <Link to={`/dashboard/entry/${entry.id}`}>
            <Button variant="outline" size="sm">
              {isCreator ? "View/Edit" : "View"}
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => copyShareLink(entry)}
            className="h-8 w-8"
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};

export default Dashboard;
