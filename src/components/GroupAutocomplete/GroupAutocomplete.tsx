import { GenericAutocomplete } from "@/src/components/GenericAutocomplete/GenericAutocomplete";
import type { GroupGet } from "@/src/api";

interface GroupAutocompleteProps {
  value?: Partial<GroupGet>;
  onSelect: (group: GroupGet | null) => void;
  defaultFilter?: Record<string, string>;
  required?: boolean;
  disabled?: boolean;
}

const GroupAutocomplete = ({ value, onSelect, defaultFilter, required, disabled }: GroupAutocompleteProps) => {
  return (
    <GenericAutocomplete<GroupGet>
      endpoint="/groups"
      label="Select Group"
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

export default GroupAutocomplete;
