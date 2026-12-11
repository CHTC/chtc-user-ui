import type { ReactNode } from "react";

// API types are generated from the API's OpenAPI spec into src/api by `pnpm gen:api`. These aliases keep the
// names the UI already used; types the API splits by use (create vs update) are imported from "@/src/api".
export type {
  BaseFormGet as BaseForm,
  CollegeAndDepartmentGet as CollegeAndDepartment,
  EntityManagerEnum,
  FieldsOfScienceGet as FieldsOfScience,
  FormStatusEnum,
  GroupGet as Group,
  GroupUserView,
  HttpValidationError as HTTPValidationError,
  JoinedProjectView,
  NoteGetFull as Note,
  PiProjectView,
  PositionEnum,
  ProjectGetFull as Project,
  RoleEnum,
  RouteGet,
  SubmitNodeGet as SubmitNode,
  TokenGet,
  TokenGetFull,
  TokenPermissionGet,
  TokenPermissionPost,
  TokenPost,
  UserApplicationViewFull as UserForm,
  UserFormPatch,
  UserFormPost,
  UserGetFull as User,
  UserGroupView,
  UserPatchFull as UserUpdate,
  UserPostFull as UserCreate,
  UserSubmitGet,
  UserSubmitPost as UserSubmitNodeCreate,
  ValidationError,
} from "@/src/api";

export type FormMode = "create" | "edit";

export interface NavigationItem {
  label: string;
  path?: string;
  icon?: ReactNode;
  children?: NavigationItem[];
}
