import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Star, Pin, MoreVertical, Share, Lock, Plus, Trash, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { isSharedEntry, removeSharedEntry } from "@/services/sharedNotes.service";
import { SaveCountDisplay } from "./SaveCountDisplay";
import { supabase } from "@/integrations/supabase/client";

type Entry = {
  id: string;
  title: string;
  content: string | null;
  entry_type: string;
  creator_id: string;
  creator_email?: string;
  is_favorite: boolean;
  is_pinned?: boolean;
  password?: string | null;
  share_id: string;
  updated_at: string;
  is_shared_entry?: boolean;
  is_postscript?: boolean;
  save_count?: number;
};

type EntryCardProps = {
  entry: Entry;
  currentUserId?: string;
  toggleFavorite: (entry: Entry) => void;
  togglePinned: (entry: Entry) => void;
  copyShareLink: (entry: Entry) => void;
  stripHtmlTags: (html: string | null) => string;
  addToPersonalDashboard?: (entry: Entry) => void;
  onRemove?: (entryId: string) => void;
};

export const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  currentUserId,
  toggleFavorite,
  togglePinned,
  copyShareLink,
  stripHtmlTags,
  addToPersonalDashboard,
  onRemove
}) => {
  const isOwner = currentUserId === entry.creator_id;
  const entryDate = new Date(entry.updated_at).toLocaleDateString();
  const [isSharedEntryState, setIsSharedEntryState] = useState(false);
  
  // Check if current user is admin
  const [isAdmin, setIsAdmin] = useState(false);
  
  useEffect(() => {
    const checkAdminStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setIsAdmin(user?.email === "jacobtart8@gmail.com");
    };
    
    checkAdminStatus();
  }, []);
  
  useEffect(() => {
    if (isOwner && !entry.is_shared_entry) {
      const checkIfShared = async () => {
        const shared = await isSharedEntry(entry.id);
        setIsSharedEntryState(shared);
      };
      
      checkIfShared();
    }
  }, [entry.id, isOwner, entry.is_shared_entry]);
  
  const canShare = !!navigator.share;

  const togglePostscript = async () => {
    try {
      const { error } = await supabase
        .from("entries")
        .update({ is_postscript: !entry.is_postscript })
        .eq("id", entry.id);

      if (error) throw error;
      
      toast.success(
        entry.is_postscript 
          ? "Removed from Postscript" 
          : "Added to Postscript"
      );
      
      // Refresh the page to show updated state
      window.location.reload();
    } catch (error) {
      console.error("Error toggling postscript:", error);
      toast.error("Failed to update Postscript status");
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/shared/${entry.share_id}`;
    
    if (canShare) {
      try {
        await navigator.share({
          title: entry.title,
          text: `Check out my note: ${entry.title}`,
          url: shareUrl,
        });
      } catch (err) {
        navigator.clipboard.writeText(shareUrl);
        toast.success("Share link copied to clipboard");
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied to clipboard");
    }
  };
  
  const handleRemoveShared = async () => {
    if (onRemove) {
      onRemove(entry.id);
      return;
    }
    
    const confirmed = window.confirm(
      "Are you sure you want to remove this shared entry from your dashboard?"
    );
    
    if (confirmed) {
      const success = await removeSharedEntry(entry.id);
      if (success) {
        toast.success("Entry removed from your dashboard");
        window.location.reload();
      } else {
        toast.error("Failed to remove entry");
      }
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <Link to={`/dashboard/entry/${entry.id}`}>
            <CardTitle className="text-lg hover:text-blue-600 hover:underline transition-colors line-clamp-1">
              {entry.password && <Lock className="inline h-4 w-4 mr-1" />}
              {entry.title}
            </CardTitle>
          </Link>
          
          <div className="flex items-center gap-1">
            {isOwner && !isSharedEntryState && (
              <>
                {entry.is_favorite && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => toggleFavorite(entry)}
                  >
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="sr-only">Remove from favorites</span>
                  </Button>
                )}
                
                {entry.is_pinned && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => togglePinned(entry)}
                  >
                    <Pin className="h-4 w-4" />
                    <span className="sr-only">Unpin from dashboard</span>
                  </Button>
                )}
                
                {entry.is_postscript && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => togglePostscript()}
                  >
                    <Lightbulb className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="sr-only">Remove from Postscript</span>
                  </Button>
                )}
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                      <span className="sr-only">More options</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => toggleFavorite(entry)}>
                      {entry.is_favorite ? "Remove from favorites" : "Add to favorites"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => togglePinned(entry)}>
                      {entry.is_pinned ? "Unpin from dashboard" : "Pin to dashboard"}
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem onClick={togglePostscript}>
                        {entry.is_postscript ? "Remove from Postscript" : "Add to Postscript"}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                      <Link to={`/dashboard/edit/${entry.id}`}>Edit entry</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => copyShareLink(entry)}>
                      Share entry
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
            
            {isOwner && isSharedEntryState && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-500 hover:text-red-700"
                onClick={handleRemoveShared}
                title="Remove shared entry"
              >
                <Trash className="h-4 w-4" />
                <span className="sr-only">Remove shared entry</span>
              </Button>
            )}
            
            {!isOwner && addToPersonalDashboard && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => addToPersonalDashboard(entry)}
                title="Add to your dashboard"
              >
                <Plus className="h-4 w-4" />
                <span className="sr-only">Add to your notes</span>
              </Button>
            )}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-1 my-1">
          <Badge variant="outline" className="text-xs">
            {entry.entry_type}
          </Badge>
          {isSharedEntryState && (
            <Badge variant="outline" className="text-xs bg-blue-100 text-blue-800 border-blue-300">
              Shared
            </Badge>
          )}
          {entry.is_postscript && (
            <Badge variant="outline" className="text-xs bg-purple-100 text-purple-800 border-purple-300">
              Postscript
            </Badge>
          )}
          <SaveCountDisplay 
            saveCount={entry.save_count || 0} 
            isCreator={isOwner} 
            showInline 
          />
        </div>
        
        <div className="text-xs text-muted-foreground">
          {entryDate}
          {entry.creator_email && entry.creator_id !== currentUserId && (
            <> · {entry.creator_email}</>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {!entry.password && (
          <p className="text-sm line-clamp-3">
            {stripHtmlTags(entry.content) || "No content"}
          </p>
        )}
        {entry.password && (
          <p className="text-sm italic text-muted-foreground">
            Password protected content
          </p>
        )}
      </CardContent>

      <CardFooter className="border-t pt-3 flex justify-between">
        <Button variant="outline" size="sm" asChild className="flex-1 mr-2">
          <Link to={`/dashboard/entry/${entry.id}`}>View</Link>
        </Button>

        {isOwner && !isSharedEntryState && (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 flex items-center justify-center mr-2" 
            asChild
          >
            <Link to={`/dashboard/edit/${entry.id}`}>Edit</Link>
          </Button>
        )}
        
        {isOwner && isSharedEntryState && (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 flex items-center justify-center mr-2 text-red-600 hover:text-red-700" 
            onClick={handleRemoveShared}
          >
            <Trash className="h-4 w-4 mr-1" />
            Remove
          </Button>
        )}
        
        <Button
          variant="outline"
          size="sm"
          className="flex items-center justify-center"
          onClick={handleShare}
        >
          <Share className="h-4 w-4" />
          <span className="sr-only">Share</span>
        </Button>
      </CardFooter>
    </Card>
  );
};
