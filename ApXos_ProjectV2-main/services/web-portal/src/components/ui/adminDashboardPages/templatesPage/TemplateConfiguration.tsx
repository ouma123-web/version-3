import React, { useState, useEffect, useRef } from "react";
import {
  Loader2,
  AlertCircle,
  Calendar,
  HardDrive,
  X,
  Plus,
} from "lucide-react";
import { DockerTagInfo } from "../../../../types/template.types";
import { apiService } from "../../../../services/api";
import { formatBytes, formatRelativeTime } from "../../../../utils/formatUtils";

interface TemplateConfigurationProps {
  dockerImagePath: string;
  onBack: () => void;
  onNext: (selectedTag: DockerTagInfo, categories: string[]) => void;
  onLoadingChange: (isLoading: boolean) => void;
  onErrorChange: (hasError: boolean) => void;
  onCategoriesChange: (categories: string[]) => void;
  initialCategories?: string[]; // For edit mode - use existing template categories
}

const TemplateConfiguration: React.FC<TemplateConfigurationProps> = ({
  dockerImagePath,
  onBack,
  onNext,
  onLoadingChange,
  onErrorChange,
  onCategoriesChange,
  initialCategories,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableTags, setAvailableTags] = useState<DockerTagInfo[]>([]);
  const [editableCategories, setEditableCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState<string>("");
  const [showAddCategory, setShowAddCategory] = useState(false);
  const hasFetched = useRef(false);

  // Convert single word to library/ format
  const convertImagePath = (imagePath: string): string => {
    if (!imagePath.includes("/")) {
      return "library/" + imagePath;
    }
    return imagePath;
  };

  // Fetch template info when component mounts
  useEffect(() => {
    // Only fetch if dockerImagePath is valid and not empty
    if (!dockerImagePath) {
      return;
    }

    // Prevent duplicate API calls in React StrictMode
    if (hasFetched.current) {
      return;
    }

    const fetchTemplateInfo = async () => {
      hasFetched.current = true;
      setIsLoading(true);
      setError(null);

      try {
        // Extract namespace and repository from dockerImagePath - convert single words to library/ format
        const convertedPath = convertImagePath(dockerImagePath);
        const [namespace, repository] = convertedPath.split("/");

        const response = await apiService.getTemplateInfo(
          namespace,
          repository
        );

        if (response.success && response.data) {
          setAvailableTags(response.data.availableTags);
          const fetchedCategories = response.data.categories || [];

          // Use initialCategories if provided (edit mode), otherwise use fetched categories
          const categoriesToUse =
            initialCategories && initialCategories.length > 0
              ? initialCategories
              : fetchedCategories;
          setEditableCategories([...categoriesToUse]);
        } else {
          setError("Please make sure the Docker Image Path is correct");
        }
      } catch (err) {
        setError("Network error. Please check your connection and try again");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTemplateInfo();
  }, [dockerImagePath]); // eslint-disable-line react-hooks/exhaustive-deps
  // Note: initialCategories intentionally excluded to prevent resetting user changes

  // Notify parent component about loading state changes
  useEffect(() => {
    onLoadingChange(isLoading);
  }, [isLoading, onLoadingChange]);

  // Notify parent component about error state changes
  useEffect(() => {
    onErrorChange(!!error);
  }, [error, onErrorChange]);

  // Notify parent component about categories changes
  useEffect(() => {
    onCategoriesChange(editableCategories);
  }, [editableCategories, onCategoriesChange]);

  // Category management functions
  const removeCategory = (indexToRemove: number) => {
    setEditableCategories((prev) =>
      prev.filter((_, index) => index !== indexToRemove)
    );
  };

  const addCategory = () => {
    if (
      newCategory.trim() &&
      !editableCategories.includes(newCategory.trim())
    ) {
      setEditableCategories((prev) => [...prev, newCategory.trim()]);
      setNewCategory("");
      setShowAddCategory(false);
    }
  };

  const handleAddCategoryKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCategory();
    } else if (e.key === "Escape") {
      setNewCategory("");
      setShowAddCategory(false);
    }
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
          Loading Template Configuration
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

  // Group tags for display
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
            value={dockerImagePath}
            readOnly
            onMouseDown={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-600 rounded-lg shadow-sm text-sm text-gray-400 bg-gray-700 cursor-not-allowed select-none"
            style={{ backgroundColor: "#1a1a1a", borderWidth: "1px" }}
          />
        </div>
      </div>

      {/* Categories Section */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white mb-3 text-left">
            Categories
          </label>
          <div className="border border-gray-600 rounded-lg bg-card/50 p-4">
            <div className="flex flex-wrap gap-2">
              {editableCategories.map((category, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground bg-muted/20 border border-muted-foreground/30 rounded-full hover:bg-muted/30 transition-colors duration-200 group"
                >
                  <span>{category}</span>
                  <button
                    onClick={() => removeCategory(index)}
                    className="opacity-100 hover:bg-red-500/20 rounded-full p-1 transition-colors duration-200 flex-shrink-0 flex items-center justify-center w-5 h-5"
                    title="Remove category"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              {/* Add Category Button - Inline with categories */}
              {!showAddCategory ? (
                <button
                  onClick={() => setShowAddCategory(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground bg-muted/10 border border-dashed border-muted-foreground/30 rounded-full hover:bg-muted/20 transition-colors duration-200"
                  title="Add custom category"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              ) : (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={handleAddCategoryKeyPress}
                    onBlur={() => {
                      if (!newCategory.trim()) {
                        setShowAddCategory(false);
                      }
                    }}
                    placeholder="Enter category name"
                    className="px-2 py-1 text-xs text-white bg-gray-700 border border-gray-600 rounded placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                    style={{
                      backgroundColor: "#212121",
                      borderWidth: "1px",
                    }}
                    autoFocus
                  />
                  <button
                    onClick={addCategory}
                    disabled={!newCategory.trim()}
                    className="px-2 py-1 text-xs font-medium text-white rounded hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ backgroundColor: "#333333" }}
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Available Versions - Read Only List */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white mb-2 text-left">
            Available Versions
          </label>
          <div className="max-h-64 overflow-y-auto border border-gray-600 rounded-lg bg-card">
            {tagGroups.length > 0 ? (
              tagGroups.map(({ version, tags }) => (
                <div key={version}>
                  <div
                    className="sticky top-0 px-4 py-2 text-xs font-semibold text-muted-foreground border-b border-border/20"
                    style={{ backgroundColor: "#333333", zIndex: 10 }}
                  >
                    {version === "other"
                      ? "Other Versions"
                      : `Version ${version}`}
                  </div>
                  {tags.map((tag) => (
                    <div
                      key={tag.name}
                      className="px-4 py-3 border-b border-border/20 last:border-b-0 hover:bg-muted/20 transition-colors duration-200"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-mono text-sm text-foreground truncate">
                          {tag.name}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-4">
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
                    </div>
                  ))}
                </div>
              ))
            ) : (
              <div className="px-4 py-8 text-center">
                <div className="text-muted-foreground text-sm">
                  No versions available
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateConfiguration;
