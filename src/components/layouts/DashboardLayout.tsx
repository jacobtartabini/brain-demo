
import { useState, useEffect } from "react";
import { Outlet, useLocation, Link, useNavigate } from "react-router-dom";
import { Menu, X, Sun, Moon, LogOut, Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { SearchBar } from "@/components/SearchBar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { CategoryList } from "@/components/Categories/CategoryList";
import { FirstTimeOnboarding } from "@/components/Onboarding/FirstTimeOnboarding";

const DashboardLayout = () => {
  const { signOut, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Check if user needs onboarding
  useEffect(() => {
    if (user) {
      // Check if the user has completed onboarding
      const checkOnboardingStatus = async () => {
        // First check local storage
        const onboardingCompleted = localStorage.getItem(`onboarding-completed-${user.id}`);
        
        if (!onboardingCompleted) {
          // If not in local storage, check on profile
          try {
            const { data, error } = await supabase
              .from('profiles')
              .select('onboarding_completed')
              .eq('id', user.id)
              .single();
            
            if (error) {
              console.error("Error checking onboarding status:", error);
              return;
            }
            
            if (!data?.onboarding_completed) {
              setShowOnboarding(true);
            } else {
              // Save to local storage for future reference
              localStorage.setItem(`onboarding-completed-${user.id}`, 'true');
            }
          } catch (error) {
            console.error("Error in checkOnboardingStatus:", error);
          }
        }
      };
      
      checkOnboardingStatus();
    }
  }, [user]);

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    
    // Save to local storage
    if (user) {
      localStorage.setItem(`onboarding-completed-${user.id}`, 'true');
      
      // Update the user's profile
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ onboarding_completed: true })
          .eq('id', user.id);
          
        if (error) {
          console.error("Error updating onboarding status:", error);
        }
      } catch (error) {
        console.error("Error in handleOnboardingComplete:", error);
      }
    }
  };

  const SidebarContent = () => (
    <div className="h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center mb-6">
          <Link to="/dashboard" className="text-2xl font-bold flex-1">Brain</Link>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mb-4">
          <SearchBar />
        </div>

        <div className="space-y-1 mb-6">
          <Link to="/dashboard/new-entry">
            <Button variant="outline" className="w-full justify-start gap-2">
              <Plus className="h-4 w-4" />
              New Entry
            </Button>
          </Link>
        </div>

        {/* Categories Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-sm font-medium">Categories</h3>
          </div>
          <CategoryList />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            {user?.email}
          </div>
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={signOut}>
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* First Time Onboarding */}
      {showOnboarding && user && (
        <FirstTimeOnboarding onComplete={handleOnboardingComplete} onSkip={handleOnboardingComplete} />
      )}

      <div className="flex h-screen overflow-hidden">
        {/* Mobile sidebar */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="absolute top-4 left-4 lg:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-6">
            <SidebarContent />
          </SheetContent>
        </Sheet>

        {/* Desktop sidebar */}
        <div className="hidden lg:flex w-64 shrink-0 border-r p-6 flex-col">
          <SidebarContent />
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-auto">
          <div className="lg:hidden h-16 border-b flex items-center px-4">
            <Button variant="outline" size="icon" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div className="ml-4 text-xl font-bold">Brain</div>
          </div>
          <main className="p-4 lg:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default DashboardLayout;
