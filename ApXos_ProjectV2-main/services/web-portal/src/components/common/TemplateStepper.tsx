import React from "react";
import { Check } from "lucide-react";

interface Step {
  id: number;
  title: string;
  icon: React.ReactNode;
}

interface TemplateStepperProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (step: Step) => void;
}

export const Stepper: React.FC<TemplateStepperProps> = ({
  steps,
  currentStep,
  onStepClick,
}) => {
  return (
    <div className="w-full">
      <div className="flex items-center justify-center">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            {/* Step Circle and Content */}
            <div className="flex flex-col items-center">
              {/* Step Circle */}
              <div
                className={`flex items-center justify-center w-14 h-14 aspect-square rounded-full border-2 transition-all duration-300 ease-in-out cursor-pointer transform hover:scale-105 ${
                  currentStep >= step.id
                    ? "bg-primary border-primary text-primary-foreground scale-105"
                    : "bg-background border-border text-muted-foreground hover:border-primary/50"
                }`}
                onClick={() => onStepClick?.(step)}
              >
                <div className="transition-all duration-300 ease-in-out">
                  {currentStep > step.id ? (
                    <Check className="w-7 h-7" />
                  ) : (
                    <div className="transition-transform duration-300 ease-in-out">
                      {step.icon}
                    </div>
                  )}
                </div>
              </div>

              {/* Step Content */}
              <div className="mt-4 text-center">
                <h3
                  className={`text-sm font-semibold transition-all duration-300 ease-in-out whitespace-nowrap ${
                    currentStep >= step.id
                      ? "text-foreground scale-105"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.title}
                </h3>
              </div>
            </div>

            {/* Connector Line - Only between steps */}
            {index < steps.length - 1 && (
              <div
                className={`w-16 h-0.5 mx-4 transition-all duration-500 ease-in-out ${
                  currentStep > step.id ? "bg-primary scale-x-110" : "bg-border"
                }`}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
