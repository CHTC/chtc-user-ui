import { GenericAutocomplete } from "@/src/components/GenericAutocomplete/GenericAutocomplete";
import type { SubmitNodeGet } from "@/src/api";

interface SubmitNodeAutocompleteProps {
  value?: Partial<SubmitNodeGet>;
  onSelect: (submitNode: SubmitNodeGet | null) => void;
  defaultFilter?: Record<string, string>;
  required?: boolean;
  disabled?: boolean;
}

const SubmitNodeAutocomplete = ({ value, onSelect, defaultFilter, required, disabled }: SubmitNodeAutocompleteProps) => {
  return (
    <GenericAutocomplete<SubmitNodeGet>
      endpoint="/submit_nodes"
      label="Select Submit Node"
      value={value}
      onSelect={onSelect}
      defaultFilter={defaultFilter}
      getOptionLabel={(option) => option.name}
      searchFields={["name"]}
      required={required}
      disabled={disabled}
    />
  );
};

export default SubmitNodeAutocomplete;
