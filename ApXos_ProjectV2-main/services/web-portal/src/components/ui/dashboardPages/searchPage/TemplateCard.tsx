import React from "react";
import { ArrowRight } from "lucide-react";
import { ConsumerTemplate } from "../../../../types/template.types";
import { useTippy } from "../../../../hooks/useTippy";

interface TemplateCardProps {
  template: ConsumerTemplate;
  onSelect: (template: ConsumerTemplate) => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({ template, onSelect }) => {
  // Create tooltip content for hidden categories only
  const getTooltipContent = () => {
    if (!template.categories || template.categories.length <= 3) return "";

    // Only show categories that are NOT displayed in the card (beyond first 3)
    const hiddenCategories = template.categories.slice(3);
    const hiddenCategoriesHtml = hiddenCategories
      .map(
        (category) =>
          `<span class="inline-flex items-center px-2 py-1 text-xs font-medium text-muted-foreground bg-muted/20 border border-muted-foreground/30 rounded-full">${category}</span>`
      )
      .join("");

    return `
      <div class="flex flex-wrap gap-2 max-w-xs">
        ${hiddenCategoriesHtml}
      </div>
    `;
  };

  // Setup tooltip for "+X more" text
  const tooltipRef = useTippy({
    content: getTooltipContent,
    placement: "top",
    allowHTML: true,
    interactive: true,
    maxWidth: 320,
    delay: [150, 0],
    duration: [200, 150],
    dependencies: [template.categories],
  });

  return (
    <div
      className="group relative bg-card border border-border/60 rounded-xl hover:border-accent hover:shadow-md transition-colors duration-200 cursor-pointer h-64 flex flex-col"
      onClick={() => onSelect(template)}
    >
      {/* Header - 20% */}
      <div
        className="flex-shrink-0 px-4 py-3 relative flex items-center justify-center"
        style={{ height: "20%" }}
      >
        <h3 className="font-semibold text-lg text-foreground text-center">
          {template.name}
        </h3>
      </div>

      {/* Separator Line */}
      <div className="border-t border-border/20 mx-4"></div>

      {/* Main Content - 65% */}
      <div
        className="flex-1 px-4 py-3 flex flex-col justify-between overflow-hidden"
        style={{ height: "65%" }}
      >
        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
          {template.description}
        </p>

        {/* Categories - Bottom Left */}
        {template.categories && template.categories.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto">
            {template.categories.slice(0, 3).map((category, index) => (
              <span
                key={index}
                className="px-2 py-1 text-xs font-medium text-muted-foreground bg-muted/20 border border-muted-foreground/30 rounded-full"
              >
                {category}
              </span>
            ))}
            {template.categories.length > 3 && (
              <span
                ref={tooltipRef}
                className="px-2 py-1 text-xs font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors duration-200"
              >
                +{template.categories.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Separator Line */}
      <div className="border-t border-border/20 mx-4"></div>

      {/* Footer - 15% */}
      <div
        className="flex-shrink-0 px-4 py-3 flex items-center justify-end text-xs text-muted-foreground"
        style={{ height: "15%" }}
      >
        <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-all duration-200" />
      </div>
    </div>
  );
};

export default TemplateCard;
