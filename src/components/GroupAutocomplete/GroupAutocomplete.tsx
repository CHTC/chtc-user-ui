import { GenericAutocomplete } from "@/src/components/GenericAutocomplete/GenericAutocomplete";
import type { Group } from "@/types";

interface GroupAutocompleteProps {
  label?: string;
  value?: Partial<Group> | null;
  onSelect: (group: Group | null) => void;
  defaultFilter?: Record<string, string>;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
}

/** A group in a picker: its display name, with the unix name after it when it has one that differs */
export const groupOptionLabel = (group?: Partial<Group> | null): string => {
  const displayName = group?.display_name ?? "";
  return group?.unix_name && group.unix_name !== displayName ? `${displayName} (${group.unix_name})` : displayName;
};

/** A stand-in for a group known only by id, shown until the real one loads */
export const placeholderGroup = (id: number): Partial<Group> => ({ id, display_name: `Group ${id}` });

const searchFields = ["display_name", "unix_name"];

const GroupAutocomplete = ({
  label,
  value,
  onSelect,
  defaultFilter,
  helperText,
  required,
  disabled,
}: GroupAutocompleteProps) => {
  return (
    <GenericAutocomplete<Group>
      endpoint="/groups"
      label={label ?? "Select Group"}
      value={value}
      onSelect={onSelect}
      defaultFilter={defaultFilter}
      getOptionLabel={groupOptionLabel}
      searchFields={searchFields}
      helperText={helperText}
      required={required}
      disabled={disabled}
    />
  );
};

export default GroupAutocomplete;
