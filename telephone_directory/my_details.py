"""My details: a logged-in employee maintains the contact details of their own extensions.

Legacy: adminTelephone/personalContactDtls.jsp. Same rules:
- "Own" extension = Phone Extension.employee_code equals the user's employee code.
- Personal values (Contact Field Type = Personal) can be added, changed or removed by the owner.
- Official values, name, number and department are read-only here; the owner asks
  for a change with a correction (Directory Feedback), which the exchange approves.

Employees have no Desk/REST permission on Phone Extension (see the permission fix), so
the save runs with ignore_permissions, but only after the ownership check below.
"""

import re

import frappe
from frappe import _

PHONE_PATTERN = re.compile(r"^\+?[0-9][0-9 -]{5,18}[0-9]$")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MAX_VALUE_LENGTH = 50


def current_employee_code() -> str | None:
	"""User.employee_code, or the part of the email before "@" (IITB SSO: <empcode>@iitb.ac.in)."""
	user = frappe.session.user
	if user in ("Guest", "Administrator"):
		return None
	code = frappe.db.get_value("User", user, "employee_code")
	if not code and "@" in user:
		code = user.split("@", 1)[0]
	return (code or "").strip() or None


def _own_extension_names(code: str) -> list[str]:
	# "=" is case-insensitive under MariaDB's default collation, like the legacy
	# equalsIgnoreCase; "like" would let % or _ in a code act as wildcards.
	return frappe.get_all(
		"Phone Extension",
		filters={"employee_code": code, "enabled": 1},
		pluck="name",
		order_by="extension_no asc",
	)


def _field_types() -> dict[str, dict]:
	return {
		row.name: row
		for row in frappe.get_all(
			"Contact Field Type",
			fields=["name", "field_label", "official_personal", "is_mobile", "google_contact_desc", "display_order"],
			order_by="display_order asc",
		)
	}


def get_my_details() -> dict:
	code = current_employee_code()
	types = _field_types()
	personal_types = [name for name, row in types.items() if row.official_personal == "Personal"]
	extensions = []
	for name in _own_extension_names(code) if code else []:
		doc = frappe.get_doc("Phone Extension", name)
		values = []
		for row in doc.contact_values:
			field_type = types.get(row.contact_field_type)
			if not field_type:
				continue
			values.append(
				{
					"field_type": row.contact_field_type,
					"label": field_type.field_label or row.contact_field_type,
					"value": row.value,
					"official_personal": field_type.official_personal,
					"editable": field_type.official_personal == "Personal",
					"valid_to": str(row.valid_to) if row.valid_to else None,
				}
			)
		extensions.append(
			{
				"id": doc.name,
				"title": doc.extension_title,
				"extension_no": doc.extension_no,
				"node": doc.directory_node,
				"type": doc.extension_type,
				"person_name": doc.person_name,
				"designation": doc.designation,
				"modified": str(doc.modified),
				"values": values,
			}
		)
	return {
		"employee_code": code,
		"extensions": extensions,
		"personal_field_types": [
			{"name": name, "label": types[name].field_label or name, "is_mobile": bool(types[name].is_mobile)}
			for name in personal_types
		],
	}


def _check_value(field_type: dict, value: str) -> str:
	value = (value or "").strip()
	if len(value) > MAX_VALUE_LENGTH:
		frappe.throw(_("{0} is too long (max {1} characters)").format(field_type.field_label, MAX_VALUE_LENGTH))
	if field_type.google_contact_desc == "Email":
		if not EMAIL_PATTERN.match(value):
			frappe.throw(_("{0}: enter a valid email address").format(field_type.field_label))
	elif field_type.is_mobile or field_type.google_contact_desc in ("Work", "Home", "Mobile"):
		if not PHONE_PATTERN.match(value):
			frappe.throw(_("{0}: enter a valid phone number (digits, spaces, - or a leading +)").format(field_type.field_label))
	return value


def save_my_details(extension: str, values: dict) -> dict:
	"""Set the owner's Personal values on one extension. `values` maps field type -> value ("" removes it)."""
	code = current_employee_code()
	if not code:
		frappe.throw(_("Your login has no employee code"), frappe.PermissionError)
	if extension not in _own_extension_names(code):
		frappe.throw(_("You can only change your own extensions"), frappe.PermissionError)
	if not isinstance(values, dict):
		frappe.throw(_("values must be an object of field type -> value"))

	types = _field_types()
	for field_type in values:
		row = types.get(field_type)
		if not row:
			frappe.throw(_("Unknown contact type {0}").format(field_type))
		if row.official_personal != "Personal":
			frappe.throw(
				_("{0} is an official value. Use 'Request a change' so the telephone office can update it.").format(
					row.field_label or field_type
				),
				frappe.PermissionError,
			)

	doc = frappe.get_doc("Phone Extension", extension)
	changed = []
	for field_type, raw in values.items():
		existing = [row for row in doc.contact_values if row.contact_field_type == field_type]
		value = (raw or "").strip()
		if not value:
			for row in existing:
				doc.remove(row)
			if existing:
				changed.append(f"{field_type}: removed")
			continue
		value = _check_value(types[field_type], value)
		if existing:
			if existing[0].value != value:
				existing[0].value = value
				changed.append(f"{field_type}: changed")
			for row in existing[1:]:
				doc.remove(row)
		else:
			doc.append(
				"contact_values",
				{
					"contact_field_type": field_type,
					"value": value,
					"official_personal": "Personal",
					"display_in_public": 0,
					"owner_employee": code,
				},
			)
			changed.append(f"{field_type}: added")

	if changed:
		# Ownership was checked above; employees have no direct write permission on Phone Extension.
		doc.flags.ignore_permissions = True
		doc.save()
		doc.add_comment("Info", _("Updated by the owner ({0}) via My details: {1}").format(frappe.session.user, ", ".join(changed)))
	return {"changed": changed, "details": get_my_details()}
