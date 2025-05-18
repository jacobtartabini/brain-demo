
import React, { useState } from "react";
import { X, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type OnboardingStep = {
  title: string;
  description: React.ReactNode;
  image?: string;
};

type FirstTimeOnboardingProps = {
  onComplete: () => void;
  onSkip: () => void;
};

export const FirstTimeOnboarding: React.FC<FirstTimeOnboardingProps> = ({
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isOpen, setIsOpen] = useState(true);

  const handleClose = () => {
    setIsOpen(false);
    onSkip();
  };

  const handleNext = () => {
    if (currentStep === steps.length - 1) {
      setIsOpen(false);
      onComplete();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const steps: OnboardingStep[] = [
    {
      title: "Welcome to Brain!",
      description: (
        <div className="space-y-2">
          <p>
            Brain is your personal knowledge management system that helps you organize and recall important information.
          </p>
          <p>
            Let's take a quick tour to get you started.
          </p>
        </div>
      ),
    },
    {
      title: "Create Entries",
      description: (
        <div className="space-y-2">
          <p>
            Entries are the core of your knowledge base. Create new entries for any piece of information you want to remember.
          </p>
          <p>
            You can create different types of entries: notes, contacts, company information, interview prep, and more.
          </p>
        </div>
      ),
    },
    {
      title: "Organize with Categories",
      description: (
        <div className="space-y-2">
          <p>
            Use categories to organize your entries. Default categories are provided, but you can create custom ones too.
          </p>
          <p>
            Click on a category in the sidebar to filter your entries.
          </p>
        </div>
      ),
    },
    {
      title: "Pin, Favorite, and Protect",
      description: (
        <div className="space-y-2">
          <p>
            <strong>Pin</strong> important entries to keep them at the top of your dashboard.
          </p>
          <p>
            <strong>Favorite</strong> entries you access frequently.
          </p>
          <p>
            <strong>Password protect</strong> sensitive information.
          </p>
        </div>
      ),
    },
    {
      title: "Ready to Get Started",
      description: (
        <div className="space-y-2">
          <p>
            You're all set! Start adding entries to build your personal knowledge base.
          </p>
          <p>
            Click "Get Started" to begin using Brain.
          </p>
        </div>
      ),
    },
  ];

  const currentStepData = steps[currentStep];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{currentStepData.title}</DialogTitle>
        </DialogHeader>
        
        <div className="py-6">
          {currentStepData.image && (
            <div className="flex justify-center mb-4">
              <img 
                src={currentStepData.image} 
                alt={currentStepData.title} 
                className="max-h-48 rounded-lg" 
              />
            </div>
          )}
          <div className="text-sm">{currentStepData.description}</div>
        </div>
        
        <div className="flex justify-center mb-4">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`h-2 w-2 rounded-full mx-1 ${
                index === currentStep ? "bg-primary" : "bg-gray-300 dark:bg-gray-700"
              }`}
            />
          ))}
        </div>
        
        <DialogFooter className="flex justify-between">
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose}>
              Skip
            </Button>
            {currentStep > 0 && (
              <Button variant="outline" onClick={handlePrevious}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>
            )}
          </div>
          <Button onClick={handleNext}>
            {currentStep === steps.length - 1 ? "Get Started" : "Next"}
            {currentStep !== steps.length - 1 && <ArrowRight className="ml-2 h-4 w-4" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
