
import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Star, Pin, MoreVertical, Share, Lock, Plus } from "lucide-react";
import { toast } from "@/components/ui/sonner";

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
};

type EntryCardProps = {
  entry: Entry;
  currentUserId?: string;
  toggleFavorite: (entry: Entry) => void;
  togglePinned: (entry: Entry) => void;
  copyShareLink: (entry: Entry) => void;
  stripHtmlTags: (html: string | null) => string;
  addToPersonalDashboard?: (entry: Entry) => void;
};

export const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  currentUserId,
  toggleFavorite,
  togglePinned,
  copyShareLink,
  stripHtmlTags,
  addToPersonalDashboard
}) => {
  const isOwner = currentUserId === entry.creator_id;
  const entryDate = new Date(entry.updated_at).toLocaleDateString();
  
  // Check if native sharing is available
  const canShare = !!navigator.share;

  // Handle share functionality
  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/shared/${entry.share_id}`;
    
    // Try using the native share API if available
    if (canShare) {
      try {
        await navigator.share({
          title: entry.title,
          text: `Check out my note: ${entry.title}`,
          url: shareUrl,
        });
      } catch (err) {
        // Fallback to copy to clipboard if sharing is cancelled or fails
        navigator.clipboard.writeText(shareUrl);
        toast.success("Share link copied to clipboard");
      }
    } else {
      // Fallback for browsers that don't support the share API
      navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied to clipboard");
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
            {isOwner && (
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

        {isOwner && (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 flex items-center justify-center mr-2" 
            asChild
          >
            <Link to={`/dashboard/edit/${entry.id}`}>Edit</Link>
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
