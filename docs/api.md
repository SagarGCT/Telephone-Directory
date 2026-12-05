# Telephone Directory API v1

Base path: `/api/method/telephone_directory.api.v1.<function>`

Responses are Frappe-standard: `{"message": <result>}`. Errors return HTTP 4xx with `exc_type` and `_server_messages`.

## Authentication

| Caller | How |
|---|---|
| Browser (Kinetic MFE) | Session cookie (`/api/method/login`, or SSO in production). Send `credentials: "include"`. For POST calls, send the `csrf_token` from `get_session_user` as the `X-Frappe-CSRF-Token` header. |
| Another service (e.g. Infra Support / Complaints) | `Authorization: token <api_key>:<api_secret>` of a user with the **API Consumer** role. |
| Public | No auth; only public data is returned. |

## Visibility rules (applied to every response)

- Guests see only extensions whose **Extension Type** has `show_to_public`, and only values flagged `display_in_public` that are not mobiles.
- Logged-in users and API consumers see all official values, including mobiles.
- **Personal** values are never returned.
- Values whose `valid_to` is in the past are hidden.
- Hidden directory nodes (and everything under them) are excluded.

## Endpoints

| Function | Method | Auth | Params | Returns |
|---|---|---|---|---|
| `get_tree` | GET | public | – | `[{id, title, parent, is_group, type, display_order, custom_url}]` |
| `get_extensions` | GET | public | `node` | `[Extension]` for the node and all descendants |
| `suggest` | GET | public | `term` (≥ 3 chars, `[A-Za-z0-9 ._-]`) | `[{label, value}]` (max 15); `value` is what to search for: the extension number, else the title made search-safe |
| `search` | GET | public | `q` (same rules) | `[Extension]` (max 100) |
| `list_documents` | GET | public | – | `[{title, file, description, is_public}]` |
| `open_document` | GET | public / login | `title` | The file (PDF inline). Private documents return 403 to guests. |
| `get_session_user` | GET | public | – | `{user, is_guest, full_name, roles, csrf_token}` |
| `get_extension` | GET | public | `extn` (number or ID) | `Extension` or 404 |
| `validate_extension` | GET | public | `extn` | `{valid, id?, title?, node?}` |
| `get_feedback_types` | GET | login | – | `[name]` allowed for the caller's roles |
| `submit_feedback` | POST | login | `feedback_type, message, ref_node?, ref_extension?` | feedback ID |
| `get_my_details` | GET | login | – | `{employee_code, extensions: [{id, title, extension_no, node, type, person_name, designation, modified, values: [{field_type, label, value, official_personal, editable, valid_to}]}], personal_field_types: [{name, label, is_mobile}]}`: the caller's own extensions, matched by `User.employee_code` (or the email before `@`). Includes the caller's personal values. |
| `save_my_details` | POST | login | `extension, values` (`{field type: value}`, `""` removes) | `{changed, details}`. Only the owner, only **Personal** field types; official ones → 403 (use `submit_feedback`). Phone numbers and emails are validated. |
| `lookup_person` | GET | login / token | `employee_code` | `{employee_code, found, extensions: [Extension]}` |
| `export_csv` | GET | login | `node?`, `include_mobile` (0/1) | Google Contacts CSV download |
| `export_pdf` | GET | login | `node?` | PDF download |
| `export_docx` | GET | login | `node?` | Word (.docx) download, same rows as PDF |
| `export_xlsx` | GET | login | `node?` | Excel (.xlsx) download, same rows as PDF |

### Extension object

```json
{
  "id": "EXT-00023",
  "title": "Head of Department, Computer Science & Engineering",
  "extension_no": "7161",
  "node": "Computer Science & Engineering",
  "type": "Head",
  "designation": "Head of Department",
  "person_name": "Asha Kulkarni",
  "employee_code": "EMP10012",
  "values": [
    {"label": "Office Direct", "value": "022-2576-7161", "kind": "Work", "is_mobile": false},
    {"label": "Official Mobile", "value": "9000000012", "kind": "Mobile", "is_mobile": true}
  ]
}
```

`employee_code` is present only for logged-in callers.

## Examples

```bash
# Public
curl 'http://telephone.localhost:8000/api/method/telephone_directory.api.v1.search?q=hostel'

# Service-to-service
curl -H 'Authorization: token <key>:<secret>' \
  'http://telephone.localhost:8000/api/method/telephone_directory.api.v1.lookup_person?employee_code=EMP10012'
```

### `can_act` on every extension
Each extension returned by `get_extensions`, `search` and the other card endpoints carries `can_act: bool`. It is true when the caller may "Report a problem" or "Suggest a correction" for that entry:
- admin roles: every entry
- HOD / Directory Office User: their User Permission nodes (sub-sections unless Hide Descendants)
- anyone logged in: their own entries by employee code

`submit_feedback` with `ref_extension` enforces the same rule.
