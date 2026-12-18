import { GenericAutocomplete } from "@/src/components/GenericAutocomplete/GenericAutocomplete";
import type { ProjectGetFull } from "@/src/api";

interface ProjectAutocompleteProps {
  value?: Partial<ProjectGetFull>;
  onSelect: (project: ProjectGetFull | null) => void;
  defaultFilter?: Record<string, string>;
  required?: boolean;
  disabled?: boolean;
}

const ProjectAutocomplete = ({ value, onSelect, defaultFilter, required, disabled }: ProjectAutocompleteProps) => {
  return (
    <GenericAutocomplete<ProjectGetFull>
      endpoint="/projects"
      label="Select Project"
      value={value}
      onSelect={onSelect}
      defaultFilter={defaultFilter}
      getOptionLabel={(option) => option?.name ?? ""}
      searchFields={["name"]}
      required={required}
      disabled={disabled}
    />
  );
};

export default ProjectAutocomplete;
