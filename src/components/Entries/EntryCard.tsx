
import React from "react";
import { Link } from "react-router-dom";
import { Star, StarOff, Share2, Pin, PinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Database } from "@/integrations/supabase/types";

type Entry = Database["public"]["Tables"]["entries"]["Row"] & {
  creator_email?: string;
  last_editor_email?: string;
};

type EntryCardProps = {
  entry: Entry;
  toggleFavorite: (entry: Entry) => void;
  togglePinned: (entry: Entry) => void;
  copyShareLink: (entry: Entry) => void;
  stripHtmlTags: (html: string | null) => string;
  currentUserId: string | undefined;
};

export const EntryCard = ({ 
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
