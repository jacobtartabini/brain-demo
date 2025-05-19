
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BookOpen, Settings, BookMarked } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { CategoryList } from "@/components/Categories/CategoryList";

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const navigate = useNavigate();
  
  return (
    <div className={`h-full space-y-4 py-4 ${className}`}>
      <div className="px-3 py-2">
        <h2 className="mb-2 px-2 text-lg font-semibold tracking-tight">
          Discover
        </h2>
        <div className="space-y-1">
          <Button
            variant="ghost"
            className="w-full justify-start gap-2"
            onClick={() => navigate("/dashboard")}
          >
            <BookOpen className="h-4 w-4" />
            <span>My Notes</span>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start gap-2"
            onClick={() => navigate("/shared-notes")}
          >
            <BookMarked className="h-4 w-4" />
            <span>Shared Notes</span>
          </Button>
        </div>
      </div>
      <Separator />
      <div className="px-3 py-2">
        <h2 className="mb-2 px-2 text-lg font-semibold tracking-tight">
          Categories
        </h2>
        <CategoryList />
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2"
          onClick={() => navigate("/dashboard/settings")}
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </Button>
      </div>
    </div>
  );
}
