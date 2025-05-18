
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { SidebarInput } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/components/ui/sonner";
import { Database } from "@/integrations/supabase/types";

type Entry = Database["public"]["Tables"]["entries"]["Row"];

export const SearchBar = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  
  const handleSearch = async () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    
    setLoading(true);
    try {
      // Search by title using ilike for case-insensitive search
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .ilike("title", `%${query}%`);
        
      if (error) throw error;
      
      setResults(data || []);
      setOpen(true);
      
      if (data && data.length === 0) {
        toast.info("No matching entries found");
      }
    } catch (error) {
      console.error("Search error:", error);
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };
  
  const navigateToEntry = (id: string) => {
    navigate(`/dashboard/entry/${id}`);
    setOpen(false);
    setQuery("");
  };
  
  const clearSearch = () => {
    setQuery("");
    setResults([]);
  };
  
  return (
    <div className="relative w-full">
      <div className="flex gap-1">
        <Popover open={open && results.length > 0} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div className="flex-1">
              <SidebarInput
                placeholder="Search entries..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <div className="max-h-[60vh] overflow-y-auto py-1">
              {results.map((entry) => (
                <button
                  key={entry.id}
                  className="w-full text-left px-3 py-2 hover:bg-accent flex items-center justify-between"
                  onClick={() => navigateToEntry(entry.id)}
                >
                  <div className="truncate">
                    {entry.title}
                    <div className="text-xs text-muted-foreground">
                      {entry.entry_type}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        {query ? (
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 shrink-0"
            onClick={clearSearch}
          >
            <X className="h-4 w-4" />
          </Button>
        ) : (
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 shrink-0"
            onClick={handleSearch}
            disabled={!query.trim() || loading}
          >
            <Search className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
};
