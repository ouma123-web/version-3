import { ProviderMachine } from './provider-machine.types';

// Docker tag info from API
export interface DockerTagInfo {
  name: string;
  lastUpdated: string;
  imageSize: number;
}

// Docker template info from API
export interface DockerTemplateInfo {
  imagePath: string;
  availableTags: DockerTagInfo[];
  categories: string[];
}

// Consumer template interface (simplified for consumer use)
export interface ConsumerTemplate {
  id: string;
  name: string;
  description: string;
  dockerImage: string; // namespace/repository format
  categories: string[];
  // Dynamic data from API
  availableTags?: DockerTagInfo[];
  isLoading?: boolean;
  error?: string;
  // Selected configuration
  selectedTag?: DockerTagInfo;
  fullImagePath?: string;
}

// Template selection modal props
export interface TemplateSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateSelected?: (deploymentId: string) => void;
  machine: ProviderMachine;
}

// Backend template interface (matches our API response)
export interface BackendTemplate {
  id: string;
  created_by: string;
  name: string;
  description: string;
  docker_namespace: string;
  docker_repository: string;
  docker_image: string; // namespace/repository format
  categories: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Admin template creation types
export interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated: (template: BackendTemplate) => void;
}

export interface CreateTemplateFormData {
  name: string;
  description: string;
  dockerImagePath: string; // namespace/repository format
}
