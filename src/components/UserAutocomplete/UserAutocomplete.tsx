import { GenericAutocomplete } from "@/src/components/GenericAutocomplete/GenericAutocomplete";
import type { UserGetFull } from "@/src/api";

interface UserAutoCompleteProps {
  label?: string;
  value?: Partial<UserGetFull>;
  onSelect: (user: UserGetFull | null) => void;
  defaultFilter?: Record<string, string>;
  disabled?: boolean;
}

const UserAutocomplete = ({ label, value, onSelect, defaultFilter, disabled = false }: UserAutoCompleteProps) => {
  return (
    <GenericAutocomplete<UserGetFull>
      endpoint="/users"
      label={label ?? "Select User"}
      value={value}
      onSelect={onSelect}
      defaultFilter={defaultFilter}
      getOptionLabel={(option) => option?.name ? option.netid ? `${option.name} (${option.netid})` : option.name : option.email1 || ""}
      searchFields={["name", "netid"]}
      disabled={disabled}
    />
  );
};

export default UserAutocomplete;