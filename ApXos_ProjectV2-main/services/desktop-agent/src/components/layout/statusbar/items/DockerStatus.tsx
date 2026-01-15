/**
 * Docker Status Bar Item Component
 *
 * Displays real-time Docker daemon status with professional tooltip.
 * Uses clean JSX with our design system colors.
 */

import React, { useCallback } from "react";
import { useDockerStatus, useTippy } from "../../../../hooks";

/**
 * Docker Status Bar Item Component
 */
export const DockerStatus: React.FC = () => {
  // Get Docker status
  const { docker, isLoading } = useDockerStatus();

  // Generate tooltip content using hardcoded colors that match our design system
  const getTooltipContent = useCallback(() => {
    if (isLoading) {
      return `
        <div style="
          background: #0a0a0a;
          border: 1px solid #333333;
          padding: 0;
          min-width: 300px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          color: #ffffff;
          position: relative;
          overflow: hidden;
          border-radius: 8px;
        ">
          <!-- Top highlight line -->
          <div style="
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
            pointer-events: none;
          "></div>
          
          <!-- Header Section -->
          <div style="
            padding: 20px 24px 16px 24px;
            border-bottom: 1px solid #333333;
            text-align: center;
          ">
            <div style="
              font-weight: 600;
              font-size: 11px;
              color: #ffffff;
              letter-spacing: 0.2px;
              text-transform: uppercase;
              opacity: 0.8;
            ">
              Docker Information
            </div>
          </div>
          
          <!-- Content Section -->
          <div style="padding: 16px 24px 20px 24px;">
            <div style="
              display: flex;
              align-items: center;
              justify-content: center;
              color: #a3a3a3;
              font-size: 13px;
              font-weight: 400;
              padding: 0 4px;
            ">
              Checking Docker status...
            </div>
          </div>
        </div>
      `;
    }

    const isRunning = docker.status === "Running" && docker.version;
    return `
      <div style="
        background: #0a0a0a;
        border: 1px solid #333333;
        padding: 0;
        min-width: 300px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        color: #ffffff;
        position: relative;
        overflow: hidden;
        border-radius: 8px;
      ">
        <!-- Top highlight line -->
        <div style="
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
          pointer-events: none;
        "></div>
        
        <!-- Header Section -->
        <div style="
          padding: 20px 24px 16px 24px;
          border-bottom: 1px solid #333333;
          text-align: center;
        ">
          <div style="
            font-weight: 600;
            font-size: 11px;
            color: #ffffff;
            letter-spacing: 0.2px;
            text-transform: uppercase;
            opacity: 0.8;
          ">
            Docker Information
          </div>
        </div>
        
        <!-- Content Section -->
        <div style="padding: 16px 24px 20px 24px;">
          <!-- Status Row -->
          <div style="
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
            padding: 0 4px;
          ">
            <span style="
              color: #a3a3a3;
              font-size: 13px;
              font-weight: 400;
            ">
              Daemon Status
            </span>
            <span style="
              color: #ffffff;
              font-size: 13px;
              font-weight: 500;
            ">
              ${isRunning ? "Running" : "Not Running"}
            </span>
          </div>
          
          ${
            isRunning
              ? `
            <!-- Version Row -->
            <div style="
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 16px 4px 0 4px;
              border-top: 1px solid #333333;
            ">
              <span style="
                color: #a3a3a3;
                font-size: 13px;
                font-weight: 400;
              ">
                Engine Version
              </span>
              <span style="
                color: #ffffff;
                font-size: 13px;
                font-weight: 500;
                font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New', monospace;
              ">
                ${docker.version}
              </span>
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;
  }, [docker, isLoading]);

  // Create tooltip
  const tooltipRef = useTippy({
    content: getTooltipContent,
    dependencies: [docker.status, docker.version, docker.color, isLoading],
  });

  return (
    <div
      ref={tooltipRef}
      className="flex items-center space-x-2 px-3 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-150 ease-out cursor-pointer"
    >
      {/* Glowing Circle */}
      <div
        className={`w-2 h-2 rounded-full ${
          docker.status === "Running" || docker.status === "Stopped"
            ? "animate-pulse"
            : ""
        }`}
        style={{
          backgroundColor: docker.color,
          boxShadow: `0 0 0 2px ${docker.color}20, 0 0 8px ${docker.color}40`,
        }}
      />

      {/* Status Text */}
      <span className="text-xs font-medium transition-colors duration-150 ease-out">
        Docker
      </span>
    </div>
  );
};

export default DockerStatus;
