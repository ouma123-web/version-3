import React from "react";
import {
  X,
  Cpu,
  HardDrive,
  MemoryStick,
  Wifi,
  MapPin,
  Clock,
  Star,
  CheckCircle,
} from "lucide-react";
import { ProviderMachine } from "../../../../types/provider-machine.types";
import { useModal } from "../../../../contexts/ModalContext";

interface ProviderMachineDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  machine: ProviderMachine;
}

const ProviderMachineDetailsModal: React.FC<
  ProviderMachineDetailsModalProps
> = ({ isOpen, onClose, machine }) => {
  const { openModal, closeModal } = useModal();

  if (!isOpen) return null;

  const handleRentClick = () => {
    // Close the details modal first
    closeModal();
    // Open the template selection modal
    openModal({
      type: "templateSelection",
      props: {
        machine: machine,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
              <Cpu className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {machine.gpu}
              </h2>
              <p className="text-sm text-muted-foreground">
                @{machine.provider_username}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-8">
            {/* Machine Overview */}
            <div className="bg-gradient-to-r from-accent/5 to-accent/10 border border-accent/20 rounded-xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center">
                  <Cpu className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Machine Overview
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Complete hardware specifications and capabilities
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <Cpu className="w-6 h-6 text-accent mx-auto mb-2" />
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Processor
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {machine.cpu_type} ({machine.cpu_cores} cores)
                  </p>
                </div>
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <MemoryStick className="w-6 h-6 text-accent mx-auto mb-2" />
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    GPU
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {machine.gpu}
                  </p>
                </div>
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <HardDrive className="w-6 h-6 text-accent mx-auto mb-2" />
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Uptime
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {machine.uptime}%
                  </p>
                </div>
                <div className="text-center p-3 bg-background/50 rounded-lg">
                  <Wifi className="w-6 h-6 text-accent mx-auto mb-2" />
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Location
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {machine.location_display}
                  </p>
                </div>
              </div>
            </div>

            {/* Pricing & Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Pricing Section */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <span className="text-green-600 dark:text-green-400 text-sm font-bold">
                      $
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      Pricing Plans
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Flexible pricing options for your needs
                    </p>
                  </div>
                </div>

                <div className="p-6 bg-accent/5 border-2 border-accent/30 rounded-xl">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-accent mb-2">
                      ${machine.pricing_hourly}
                    </div>
                    <p className="text-lg text-muted-foreground mb-4">
                      per hour
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Pay only for what you use - no daily or monthly
                      commitments
                    </p>
                  </div>
                </div>
              </div>

              {/* Performance & Location Section */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      Performance & Location
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Reliability metrics and server location
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-muted/30 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">
                          Uptime Guarantee
                        </span>
                      </div>
                      <span className="text-2xl font-bold text-foreground">
                        {machine.uptime}%
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${machine.uptime}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Based on 30-day average
                    </p>
                  </div>

                  <div className="p-4 bg-muted/30 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">
                          Status
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-green-500">
                          Available
                        </span>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Machine is ready for deployment
                    </p>
                  </div>

                  <div className="p-4 bg-muted/30 rounded-xl">
                    <div className="flex items-center gap-3">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          Server Location
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {machine.location_display}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {machine.location_city}, {machine.location_country}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Included Features */}
            <div className="bg-muted/20 border border-border/40 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Included Features
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Everything you need for your projects
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="flex items-center gap-3 p-3 bg-background/50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      24/7 Support
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Technical assistance
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-background/50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Auto Backups
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Every 6 hours
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-background/50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      SLA Guarantee
                    </p>
                    <p className="text-xs text-muted-foreground">
                      99.9% uptime
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-background/50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Instant Deploy
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ready in minutes
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-border bg-muted/10">
          <div className="text-sm text-muted-foreground">
            Machine ID: {machine.id}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleRentClick}
              className="px-6 py-2 text-sm bg-accent text-accent-foreground rounded-lg hover:bg-accent/90 transition-colors font-medium"
            >
              Rent Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderMachineDetailsModal;
