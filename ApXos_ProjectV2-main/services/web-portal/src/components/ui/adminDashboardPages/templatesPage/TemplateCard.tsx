import React from "react";
import { SquarePen, Trash, Eye, EyeOff } from "lucide-react";
import { BackendTemplate } from "../../../../types/template.types";
import { useTippy } from "../../../../hooks/useTippy";

interface TemplateCardProps {
  template: BackendTemplate;
  onEdit?: (template: BackendTemplate) => void;
  onDelete?: (template: BackendTemplate) => void;
  onToggleActive?: (template: BackendTemplate) => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({
  template,
  onEdit,
  onDelete,
  onToggleActive,
}) => {
  // Create tooltip content for hidden categories only
  const getTooltipContent = () => {
    if (!template.categories || template.categories.length <= 3) return "";

    // Only show categories that are NOT displayed in the card (beyond first 3)
    const hiddenCategories = template.categories.slice(3);
    const hiddenCategoriesHtml = hiddenCategories
      .map(
        (category) =>
          `<span class="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 border border-gray-300 rounded-full">${category}</span>`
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
    <div className="relative group/card">
      {/* Gradient background effect */}
      <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover/card:opacity-30 transition-opacity duration-500" />
      
      {/* Main card */}
      <div className="relative bg-white rounded-3xl border border-gray-200 p-8 group-hover/card:scale-[1.02] transition-all duration-300">
        {/* Header with title and status */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 truncate" title={template.name}>
              {template.name}
            </h3>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-gray-500 font-medium">
                {template.docker_repository}
              </span>
            </div>
          </div>

          {/* Status badge */}
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-white ${
            template.is_active 
              ? 'bg-gradient-to-r from-green-500 to-green-600' 
              : 'bg-gradient-to-r from-red-500 to-red-600'
          }`}>
            <span className="text-sm font-bold">
              {template.is_active ? "Active" : "Inactive"}
            </span>
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
            {template.description}
          </p>
        </div>

        {/* Categories */}
        {template.categories && template.categories.length > 0 && (
          <div className="mb-6">
            <div className="flex flex-wrap gap-2">
              {template.categories.slice(0, 3).map((category, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 border border-gray-300 rounded-full"
                >
                  {category}
                </span>
              ))}
              {template.categories.length > 3 && (
                <span
                  ref={tooltipRef}
                  className="inline-flex items-center px-3 py-1 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700"
                >
                  +{template.categories.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Footer with actions */}
        <div className="border-t border-gray-100 pt-6">
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500">
              Created: {new Date(template.created_at).toLocaleDateString()}
            </div>
            
            <div className="flex items-center gap-2">
              {/* Edit Button */}
              {onEdit && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(template);
                  }}
                  className="p-2.5 text-blue-600 hover:bg-blue-50 rounded-xl hover:scale-110 border border-transparent hover:border-blue-200"
                  title="Edit Template"
                >
                  <SquarePen className="h-5 w-5" />
                </button>
              )}

              {/* Toggle Active Button */}
              {onToggleActive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleActive(template);
                  }}
                  className="p-2.5 text-green-600 hover:bg-green-50 rounded-xl hover:scale-110 border border-transparent hover:border-green-200"
                  title={template.is_active ? "Deactivate Template" : "Activate Template"}
                >
                  {template.is_active ? (
                    <Eye className="h-5 w-5" />
                  ) : (
                    <EyeOff className="h-5 w-5" />
                  )}
                </button>
              )}

              {/* Delete Button */}
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(template);
                  }}
                  className="p-2.5 text-red-600 hover:bg-red-50 rounded-xl hover:scale-110 border border-transparent hover:border-red-200"
                  title="Delete Template"
                >
                  <Trash className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateCard;