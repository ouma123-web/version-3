/**
 * useTippy Hook - Reusable Tooltip Hook
 * 
 * A clean, reusable hook for creating Tippy.js tooltips.
 * Each component can define its own tooltip content and styling.
 * 
 * Features:
 * - Supports both string and function content
 * - Configurable placement, timing, and sizing
 * - Proper cleanup and memory management
 * - Works with our design system colors
 * 
 * Usage:
 * - For simple tooltips: pass content as string
 * - For dynamic tooltips: pass content as function
 * - Each component handles its own tooltip design
 */

import { useEffect, useRef, useCallback } from "react";
import tippy, { Instance, Props } from "tippy.js";
import "tippy.js/dist/tippy.css";

interface UseTippyOptions {
  content: string | (() => string);
  placement?: "top" | "bottom" | "left" | "right";
  delay?: [number, number];
  duration?: [number, number];
  maxWidth?: number;
  offset?: [number, number];
  theme?: string;
  dependencies?: any[];
}

export const useTippy = <T extends HTMLElement = HTMLDivElement>({
  content,
  placement = "top",
  delay = [150, 0],
  duration = [200, 150],
  maxWidth = 320,
  offset = [0, 8],
  theme = "custom",
  dependencies = [],
}: UseTippyOptions) => {
  const elementRef = useRef<T>(null);
  const tippyInstance = useRef<Instance<Props> | null>(null);

  // Memoized content generator
  const getContent = useCallback(() => {
    return typeof content === "function" ? content() : content;
  }, [content]);

  // Side effect management
  useEffect(() => {
    if (elementRef.current) {
      // Cleanup previous instance
      if (tippyInstance.current) {
        tippyInstance.current.destroy();
      }

      // Create new instance
      tippyInstance.current = tippy(elementRef.current, {
        content: getContent,
        allowHTML: true,
        placement,
        delay,
        duration,
        interactive: false,
        maxWidth,
        offset,
        zIndex: 9999,
        theme,
        arrow: false, // Disable arrow
      });

      // Cleanup
      return () => {
        if (tippyInstance.current) {
          tippyInstance.current.destroy();
          tippyInstance.current = null;
        }
      };
    }
  }, [getContent, placement, delay, duration, maxWidth, offset, theme, ...dependencies]);

  return elementRef;
};