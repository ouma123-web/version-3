import React, { useState, useEffect, useRef } from "react";
import {
  Check,
  ChevronDown,
  Loader2,
  AlertCircle,
  Calendar,
  HardDrive,
} from "lucide-react";
import {
  ConsumerTemplate,
  DockerTagInfo,
} from "../../../../types/template.types";
import { apiService } from "../../../../services/api";
import {
  formatBytes,
  formatRelativeTime,
  formatDate,
} from "../../../../utils/formatUtils";

interface TemplateConfigurationProps {
  template: ConsumerTemplate;
  onBack: () => void;
  onTagSelect: (selectedTag: DockerTagInfo) => void;
}

const TemplateConfiguration: React.FC<TemplateConfigurationProps> = ({
  template,
  onBack,
  onTagSelect,
}) => {
  const [selectedTag, setSelectedTag] = useState<DockerTagInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [availableTags, setAvailableTags] = useState<DockerTagInfo[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch template info when component mounts
  useEffect(() => {
    const fetchTemplateInfo = async () => {
      // Always fetch fresh data from API
      setIsLoading(true);
      setError(null);

      try {
        // Extract namespace and repository from dockerImage
        const [namespace, repository] = template.dockerImage.split("/");

        const response = await apiService.getTemplateInfo(
          namespace,
          repository
        );

        if (response.success && response.data) {
          // Update state with fetched data
          setAvailableTags(response.data.availableTags);

          // Don't auto-select any tag - let user choose
        } else {
          setError(response.error || "Failed to fetch template information");
        }
      } catch (err) {
        setError("Network error occurred");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTemplateInfo();
  }, [template.dockerImage]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowTagDropdown(false);
      }
    };

    if (showTagDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showTagDropdown]);

  const handleTagSelect = (tag: DockerTagInfo) => {
    setSelectedTag(tag);
    setShowTagDropdown(false);
    onTagSelect(tag);
  };

  // Group tags by version for better organization
  const groupTagsByVersion = (tags: DockerTagInfo[]) => {
    const groups: { [key: string]: DockerTagInfo[] } = {};

    tags.forEach((tag) => {
      // Safety check for tag structure
      if (!tag || typeof tag !== "object" || !tag.name) {
        return;
      }

      // Extract version (e.g., "2.8.0" from "2.8.0-cuda12.9-cudnn9-runtime")
      const versionMatch = tag.name.match(/^(\d+\.\d+\.\d+)/);
      const version = versionMatch ? versionMatch[1] : "other";

      if (!groups[version]) {
        groups[version] = [];
      }
      groups[version].push(tag);
    });

    // Sort versions in descending order
    const sortedVersions = Object.keys(groups).sort((a, b) => {
      if (a === "other") return 1;
      if (b === "other") return -1;
      return b.localeCompare(a, undefined, { numeric: true });
    });

    return sortedVersions.map((version) => ({
      version,
      tags: groups[version].sort((a, b) => {
        // Sort by last updated date (newest first)
        const dateA = new Date(a.lastUpdated);
        const dateB = new Date(b.lastUpdated);
        return dateB.getTime() - dateA.getTime();
      }),
    }));
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-xl font-semibold text-foreground mb-2">
          Loading {template.name} Configuration
        </h3>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-500" />
        <h3 className="text-xl font-semibold text-foreground mb-2">
          Error Loading Configuration
        </h3>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
      </div>
    );
  }

  // Group tags for display - use state instead of template.availableTags
  const tagGroups =
    availableTags.length > 0 ? groupTagsByVersion(availableTags) : [];

  return (
    <div className="space-y-6">
      {/* Docker Image Path - Read Only Field */}
      <div>
        <label className="block text-sm font-medium text-white mb-2 text-left">
          Docker Image Path
        </label>
        <div className="relative">
          <input
            type="text"
            value={template.dockerImage}
            readOnly
            onMouseDown={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-600 rounded-lg shadow-sm text-sm text-gray-400 bg-gray-700 cursor-not-allowed select-none"
            style={{ backgroundColor: "#1a1a1a", borderWidth: "1px" }}
          />
        </div>
      </div>

      {/* Tag Selection - Real Data from Docker Hub API */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white mb-2 text-left">
            Select Version <span className="text-blue-400">*</span>
          </label>
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setShowTagDropdown(!showTagDropdown)}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 flex items-center justify-between ${
                showTagDropdown
                  ? "border-blue-500 focus:ring-blue-500 focus:border-blue-500"
                  : "border-gray-600 hover:border-gray-500"
              }`}
              style={{ backgroundColor: "#212121", borderWidth: "1px" }}
            >
              <span className="font-mono text-sm text-left truncate">
                {selectedTag ? selectedTag.name : "Choose a version..."}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0 ml-2" />
            </button>

            {showTagDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-2xl max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-muted-foreground/30 scrollbar-track-transparent">
                {tagGroups.length > 0 ? (
                  tagGroups.map(({ version, tags }) => (
                    <div key={version}>
                      <div className="sticky top-0 px-4 py-2 text-xs font-semibold text-muted-foreground bg-card border-b border-border/20">
                        {version === "other"
                          ? "Other Versions"
                          : `Version ${version}`}
                      </div>
                      {tags.map((tag) => (
                        <button
                          key={tag.name}
                          onClick={() => handleTagSelect(tag)}
                          className="w-full px-4 py-3 text-left focus:outline-none flex items-center justify-between group border-b border-border/20 last:border-b-0"
                          style={{ backgroundColor: "transparent" }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.backgroundColor = "#333333")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.backgroundColor =
                              "transparent")
                          }
                        >
                          <div className="flex-1 min-w-0">
                            <div className="font-mono text-sm text-foreground truncate">
                              {tag.name}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                              <span className="flex items-center gap-1">
                                <HardDrive className="h-3 w-3" />
                                {formatBytes(tag.imageSize)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatRelativeTime(tag.lastUpdated)}
                              </span>
                            </div>
                          </div>
                          {selectedTag?.name === tag.name && (
                            <Check className="h-4 w-4 text-foreground flex-shrink-0 ml-2" />
                          )}
                        </button>
                      ))}
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center">
                    <div className="text-muted-foreground text-sm">
                      {isLoading
                        ? "Loading versions..."
                        : "No versions available"}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Version Info Display - Only when a version is selected */}
        {selectedTag && (
          <div className="flex justify-between items-center mt-2 px-1">
            <div className="text-xs text-muted-foreground">
              <span className="font-medium">Image Size:</span>{" "}
              {formatBytes(selectedTag.imageSize)}
            </div>
            <div className="text-xs text-muted-foreground">
              <span className="font-medium">Last Updated:</span>{" "}
              {formatRelativeTime(selectedTag.lastUpdated)}
            </div>
          </div>
        )}
      </div>

      {/* Selected Version Information */}
      {!selectedTag && availableTags.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
            <span className="text-sm font-medium text-amber-500">
              Version Selection Required
            </span>
          </div>
          <p className="text-sm text-amber-500/80">
            Please select a version from the dropdown above to see detailed
            information and proceed with deployment.
          </p>
        </div>
      )}

      {selectedTag && (
        <div className="bg-card border border-border/60 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Check className="h-4 w-4 text-foreground" />
            <span className="text-sm font-medium text-foreground">
              Selected Version
            </span>
          </div>

          <div className="space-y-3">
            {/* Tag Name */}
            <div>
              <div className="text-xs text-muted-foreground mb-1">Tag Name</div>
              <div className="font-mono text-sm text-foreground bg-muted/50 px-3 py-2 rounded border border-border/20">
                {selectedTag.name}
              </div>
            </div>

            {/* Image Size and Last Updated */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">
                  Image Size
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <HardDrive className="h-4 w-4 text-foreground" />
                  {formatBytes(selectedTag.imageSize)}
                </div>
              </div>

              <div>
                <div className="text-xs text-muted-foreground mb-1">
                  Last Updated
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Calendar className="h-4 w-4 text-foreground" />
                  {formatDate(selectedTag.lastUpdated)}
                </div>
              </div>
            </div>

            {/* Full Image Path */}
            <div>
              <div className="text-xs text-muted-foreground mb-1">
                Full Image Path
              </div>
              <div className="font-mono text-sm text-foreground bg-muted/50 px-3 py-2 rounded border border-border/20">
                {template.dockerImage}:{selectedTag.name}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplateConfiguration;
