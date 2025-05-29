
import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { EntryList } from "@/components/Entries/EntryList";
import { EmptyState } from "@/components/Entries/EmptyState";
import { LoadingState } from "@/components/SharedNotes/LoadingState";
import { useEntryActions } from "@/hooks/useEntryActions";
import { Database } from "@/integrations/supabase/types";

type Entry = Database["public"]["Tables"]["entries"]["Row"] & {
  creator_email?: string;
  last_editor_email?: string;
};

const Postscript = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  
  const {
    toggleFavorite,
    togglePinned,
    copyShareLink,
    stripHtmlTags
  } = useEntryActions();

  useEffect(() => {
    fetchPostscriptEntries();
  }, []);

  const fetchPostscriptEntries = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("entries")
        .select(`
          *,
          profiles!entries_creator_id_fkey(full_name)
        `)
        .eq("is_postscript", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching postscript entries:", error);
        return;
      }

      const entriesWithEmails = data?.map(entry => ({
        ...entry,
        creator_email: entry.profiles?.full_name || "Unknown Author"
      })) || [];

      setEntries(entriesWithEmails);
    } catch (error) {
      console.error("Error in fetchPostscriptEntries:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex items-baseline gap-3 mb-6">
        <h1 className="text-3xl font-bold">Postscript</h1>
        <span className="text-lg text-muted-foreground">by Jacob</span>
      </div>
      
      <div className="mb-6">
        <p className="text-muted-foreground">
          Curated thoughts and insights shared with the community.
        </p>
      </div>

      {entries.length === 0 ? (
        <EmptyState 
          title="No Postscript entries yet"
          description="Check back later for new insights and thoughts."
        />
      ) : (
        <EntryList
          entries={entries}
          currentUserId={user?.id}
          toggleFavorite={toggleFavorite}
          togglePinned={togglePinned}
          copyShareLink={copyShareLink}
          stripHtmlTags={stripHtmlTags}
        />
      )}
    </div>
  );
};

export default Postscript;
