
import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];

export type Entry = {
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

export async function fetchPublicEntries(currentUserId: string | undefined): Promise<Entry[]> {
  try {
    // Fetch public entries not created by the current user
    const { data: publicEntries, error } = await supabase
      .from("entries")
      .select("*")
      .eq("is_public", true)
      .neq("creator_id", currentUserId || "")
      .order("updated_at", { ascending: false });

    if (error) {
      throw error;
    }

    if (!publicEntries || publicEntries.length === 0) {
      return [];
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

    return entriesWithCreators;
  } catch (error) {
    console.error("Error fetching public entries:", error);
    throw error;
  }
}

export async function searchPublicEntries(
  searchQuery: string,
  currentUserId: string | undefined
): Promise<Entry[]> {
  try {
    // Search public entries by title and content
    const { data: searchResults, error } = await supabase
      .from("entries")
      .select("*")
      .eq("is_public", true)
      .neq("creator_id", currentUserId || "")
      .or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`)
      .order("updated_at", { ascending: false });

    if (error) {
      throw error;
    }

    if (!searchResults || searchResults.length === 0) {
      return [];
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

    return entriesWithCreators;
  } catch (error) {
    console.error("Error searching public entries:", error);
    throw error;
  }
}

// Function to strip HTML tags for display in card
export function stripHtmlTags(html: string | null): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "");
}
