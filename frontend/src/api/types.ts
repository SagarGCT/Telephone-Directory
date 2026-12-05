/** Shapes returned by telephone_directory.api.v1 (see the app's docs/api.md). */

export interface DirectoryNode {
  id: string;
  title: string;
  parent: string | null;
  is_group: boolean;
  type: string | null;
  display_order: number;
  custom_url: string | null;
}

export interface ExtensionValue {
  label: string;
  value: string;
  kind: string | null;
  is_mobile: boolean;
}

export interface Extension {
  id: string;
  title: string;
  extension_no: string | null;
  node: string;
  type: string;
  designation: string | null;
  person_name: string | null;
  /** Present only for logged-in callers. */
  employee_code?: string | null;
  /** Server decides per role: own entry, office/department scope, or admin. */
  can_act?: boolean;
  values: ExtensionValue[];
}

export interface Suggestion {
  label: string;
  value: string;
}

export interface DirectoryDocument {
  title: string;
  file: string;
  description: string | null;
  is_public: boolean | number;
}

export interface SessionUser {
  user: string;
  is_guest: boolean;
  full_name: string | null;
  roles: string[];
  csrf_token?: string;
}

/** "My details" (get_my_details / save_my_details). */
export interface MyValue {
  field_type: string;
  label: string;
  value: string;
  official_personal: "Official" | "Personal";
  /** Personal values only; official ones change through a correction request. */
  editable: boolean;
  valid_to: string | null;
}

export interface MyExtension {
  id: string;
  title: string;
  extension_no: string | null;
  node: string;
  type: string;
  person_name: string | null;
  designation: string | null;
  modified: string;
  values: MyValue[];
}

export interface MyDetails {
  employee_code: string | null;
  extensions: MyExtension[];
  personal_field_types: { name: string; label: string; is_mobile: boolean }[];
}
