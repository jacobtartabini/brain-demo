
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import ServiceWorkerManager from "@/components/ServiceWorkerManager";

// Pages
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import EntryEditor from "./pages/EntryEditor";
import EntryView from "./pages/EntryView";
import SharedEntry from "./pages/SharedEntry";
import ShareTarget from "./pages/ShareTarget";
import ProtocolHandler from "./pages/ProtocolHandler";
import NotFound from "./pages/NotFound";

// Layouts
import DashboardLayout from "./components/layouts/DashboardLayout";

// Protected route component
import ProtectedRoute from "./components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ServiceWorkerManager />
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/auth" element={<Auth />} />
              <Route path="/shared/:shareId" element={<SharedEntry />} />
              
              {/* Special PWA routes */}
              <Route path="/dashboard/share-target" element={<ShareTarget />} />
              <Route path="/protocol" element={<ProtocolHandler />} />
              
              {/* Protected routes */}
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="new-entry" element={<EntryEditor />} />
                <Route path="entry/:id" element={<EntryView />} />
                <Route path="edit/:id" element={<EntryEditor />} />
              </Route>
              
              {/* Redirect root to dashboard or auth */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              
              {/* 404 Route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
