import React, { useRef, useEffect, useCallback } from "react";
import tippy, { Instance, Props } from "tippy.js";
import "tippy.js/dist/tippy.css";

interface TippyDropdownProps {
  children: React.ReactNode;
  content: React.ReactNode;
  placement?:
    | "top"
    | "bottom"
    | "left"
    | "right"
    | "top-start"
    | "top-end"
    | "bottom-start"
    | "bottom-end";
  interactive?: boolean;
  trigger?: "click" | "mouseenter" | "focus";
  hideOnClick?: boolean | "toggle";
  offset?: [number, number];
  zIndex?: number;
  className?: string;
}

export const TippyDropdown: React.FC<TippyDropdownProps> = ({
  children,
  content,
  placement = "bottom-end",
  interactive = true,
  trigger = "click",
  hideOnClick = "toggle",
  offset = [0, 8],
  zIndex = 9999,
  className = "",
}) => {
  const elementRef = useRef<HTMLElement>(null);
  const tippyInstance = useRef<Instance<Props> | null>(null);

  const handleTriggerClick = useCallback(() => {
    if (tippyInstance.current) {
      if (tippyInstance.current.state.isVisible) {
        // If already open, close it
        tippyInstance.current.hide();
      } else {
        // If closed, let Tippy handle the show
        tippyInstance.current.show();
      }
    }
  }, []);

  useEffect(() => {
    if (elementRef.current) {
      // Cleanup previous instance
      if (tippyInstance.current) {
        tippyInstance.current.destroy();
      }

      // Create new instance
      tippyInstance.current = tippy(elementRef.current, {
        content: () => {
          const div = document.createElement("div");
          div.className = `tippy-dropdown-content ${className}`;
          return div;
        },
        allowHTML: true,
        placement,
        interactive,
        trigger: "manual", // Manual trigger control
        hideOnClick: true, // Always hide on click
        offset,
        zIndex,
        theme: "custom",
        arrow: false,
        onShow: () => {
          // Render React content into the tooltip
          if (tippyInstance.current?.popper) {
            const contentElement = tippyInstance.current.popper.querySelector(
              ".tippy-dropdown-content"
            );
            if (contentElement) {
              // Use React's createRoot for React 18+
              import("react-dom/client").then(({ createRoot }) => {
                const root = createRoot(contentElement);
                root.render(content);
              });
            }
          }
        },
        onClickOutside: () => {
          // Close when clicking outside
          if (tippyInstance.current) {
            tippyInstance.current.hide();
          }
        },
      });

      // Add click handler to the trigger element
      if (elementRef.current) {
        elementRef.current.addEventListener("click", handleTriggerClick);
      }

      // Cleanup
      return () => {
        if (elementRef.current) {
          elementRef.current.removeEventListener("click", handleTriggerClick);
        }
        if (tippyInstance.current) {
          tippyInstance.current.destroy();
          tippyInstance.current = null;
        }
      };
    }
  }, [
    content,
    placement,
    interactive,
    trigger,
    hideOnClick,
    offset,
    zIndex,
    className,
    handleTriggerClick,
  ]);

  return (
    <div ref={elementRef as React.RefObject<HTMLDivElement>}>{children}</div>
  );
};

// CSS for the dropdown content
const dropdownStyles = `
.tippy-dropdown-content {
  background: hsl(var(--popover));
  border: 1px solid hsl(var(--border));
  border-radius: 0.5rem;
  box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
  padding: 0.5rem;
  min-width: 12rem;
}

.tippy-dropdown-content .dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem 1rem;
  text-align: left;
  font-size: 0.875rem;
  color: hsl(var(--foreground));
  background: transparent;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  text-decoration: none;
  outline: none;
}

.tippy-dropdown-content .dropdown-item:hover {
  background: hsl(var(--muted)) !important;
  color: hsl(var(--foreground)) !important;
}

.tippy-dropdown-content .dropdown-item:focus {
  background: hsl(var(--muted)) !important;
  color: hsl(var(--foreground)) !important;
  outline: none;
}

.tippy-dropdown-content .dropdown-item.destructive {
  color: hsl(var(--destructive));
}

.tippy-dropdown-content .dropdown-item.destructive:hover {
  background: hsl(var(--muted)) !important;
  color: hsl(var(--destructive)) !important;
}

.tippy-dropdown-content .dropdown-item.destructive:focus {
  background: hsl(var(--muted)) !important;
  color: hsl(var(--destructive)) !important;
}

.tippy-dropdown-content .dropdown-separator {
  height: 1px;
  background: hsl(var(--border) / 0.6);
  margin: 0.25rem 0;
}
`;

// Inject styles with higher specificity
if (typeof document !== "undefined") {
  // Check if styles already exist
  if (!document.querySelector("#tippy-dropdown-styles")) {
    const styleSheet = document.createElement("style");
    styleSheet.id = "tippy-dropdown-styles";
    styleSheet.textContent = dropdownStyles;
    document.head.appendChild(styleSheet);
  }
}
