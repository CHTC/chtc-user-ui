import { GenericAutocomplete } from "@/src/components/GenericAutocomplete/GenericAutocomplete";
import type { CollegeAndDepartmentGet } from "@/src/api";

interface CollegeDepartmentAutocompleteProps {
  value?: Partial<CollegeAndDepartmentGet>;
  onSelect: (collegeAndDepartment: CollegeAndDepartmentGet | null) => void;
  defaultFilter?: Record<string, string>;
  required?: boolean;
  disabled?: boolean;
}

const CollegeDepartmentAutocomplete = ({
  value,
  onSelect,
  defaultFilter,
  required,
  disabled,
}: CollegeDepartmentAutocompleteProps) => {
  return (
    <GenericAutocomplete<CollegeAndDepartmentGet>
      endpoint="/college_and_departments"
      label="College / Department"
      value={value}
      onSelect={onSelect}
      defaultFilter={defaultFilter}
      getOptionLabel={(option) => [option.college, option.department].filter(Boolean).join(", ")}
      staticOptions
      required={required}
      disabled={disabled}
    />
  );
};

export default CollegeDepartmentAutocomplete;
