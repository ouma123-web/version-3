import React from "react";
import { ProviderMachine } from "../../../../types/provider-machine.types";

interface ProviderMachineRowProps {
  machine: ProviderMachine;
  onModalOpen: (machine: ProviderMachine) => void;
  onRentClick: (machine: ProviderMachine) => void;
}

const ProviderMachineRow: React.FC<ProviderMachineRowProps> = ({
  machine,
  onModalOpen,
  onRentClick,
}) => {
  return (
    <tr
      className="hover:bg-muted/20 transition-colors duration-150 cursor-pointer"
      onClick={() => onModalOpen(machine)}
    >
      {/* Provider Username */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[120px] sm:w-[130px] lg:w-[140px]">
        <div
          className="text-xs sm:text-sm font-semibold text-black truncate whitespace-nowrap"
          title={`@${machine.provider_username || "Unknown"}`}
        >
          @{machine.provider_username || "Unknown"}
        </div>
      </td>

      {/* Location */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[100px] sm:w-[110px] lg:w-[120px]">
        <div
          className="text-xs sm:text-sm font-medium text-black truncate whitespace-nowrap"
          title={machine.location_display}
        >
          {`${machine.location_city}, ${machine.location_country_code}`}
        </div>
      </td>

      {/* GPU */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[160px] sm:w-[180px] lg:w-[200px]">
        <div
          className="text-xs sm:text-sm font-medium text-black whitespace-nowrap"
          title={machine.gpu}
        >
          <span className="sm:hidden">
            {machine.gpu.length > 12
              ? machine.gpu.substring(0, 12) + "..."
              : machine.gpu}
          </span>
          <span className="hidden sm:block lg:hidden">
            {machine.gpu.length > 15
              ? machine.gpu.substring(0, 15) + "..."
              : machine.gpu}
          </span>
          <span className="hidden lg:block">
            {machine.gpu.length > 18
              ? machine.gpu.substring(0, 18) + "..."
              : machine.gpu}
          </span>
        </div>
      </td>

      {/* CPU */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[200px] sm:w-[240px] lg:w-[280px]">
        <div
          className="text-xs sm:text-sm font-medium text-black whitespace-nowrap"
          title={`${machine.cpu_type} (${machine.cpu_cores} cores)`}
        >
          <span className="sm:hidden">
            {`${machine.cpu_type} (${machine.cpu_cores} cores)`.length > 15
              ? `${machine.cpu_type} (${machine.cpu_cores} cores)`.substring(
                  0,
                  15
                ) + "..."
              : `${machine.cpu_type} (${machine.cpu_cores} cores)`}
          </span>
          <span className="hidden sm:block lg:hidden">
            {`${machine.cpu_type} (${machine.cpu_cores} cores)`.length > 18
              ? `${machine.cpu_type} (${machine.cpu_cores} cores)`.substring(
                  0,
                  18
                ) + "..."
              : `${machine.cpu_type} (${machine.cpu_cores} cores)`}
          </span>
          <span className="hidden lg:block">
            {`${machine.cpu_type} (${machine.cpu_cores} cores)`.length > 22
              ? `${machine.cpu_type} (${machine.cpu_cores} cores)`.substring(
                  0,
                  22
                ) + "..."
              : `${machine.cpu_type} (${machine.cpu_cores} cores)`}
          </span>
        </div>
      </td>

      {/* Uptime */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[60px] sm:w-[70px] lg:w-[80px]">
        <div className="text-xs sm:text-sm font-medium text-green-500 whitespace-nowrap">
          {machine.uptime}%
        </div>
      </td>

      {/* Pricing */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[80px] sm:w-[90px] lg:w-[100px]">
        <div className="text-xs sm:text-sm font-medium text-black whitespace-nowrap">
          ${machine.pricing_hourly}/hr
        </div>
      </td>

      {/* Actions */}
      <td className="px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center w-[80px] sm:w-[90px] lg:w-[100px]">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRentClick(machine);
          }}
          className="px-2 py-1 sm:px-3 sm:py-1.5 lg:px-4 lg:py-2 text-xs sm:text-sm font-medium bg-accent text-white hover:bg-accent/90 hover:scale-105 active:scale-95 transition-all duration-200 rounded-md cursor-pointer shadow-sm hover:shadow-md whitespace-nowrap"
        >
          Rent
        </button>
      </td>
    </tr>
  );
};

export default ProviderMachineRow;
