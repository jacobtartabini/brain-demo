
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-background to-muted p-4">
      <div className="text-center max-w-3xl mx-auto">
        <h1 className="text-4xl font-extrabold tracking-tight mb-4 sm:text-5xl">Welcome to Brain</h1>
        <p className="text-xl text-muted-foreground mb-8">
          Your personal knowledge base for storing and organizing information
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg">
            <Link to="/auth">Get Started</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link to="/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      </div>
      <div className="mt-16 text-center text-sm text-muted-foreground">
        <p>Powered by Lovable - Your personal AI development platform</p>
      </div>
    </div>
  );
};

export default Index;
