"""Who may see which extension and which value. Every API goes through these rules."""

import frappe
from frappe.utils import getdate, today


def is_guest() -> bool:
	return frappe.session.user == "Guest"


def can_see_extension(extension: dict, snapshot: dict, guest: bool) -> bool:
	"""Guests only see extension types marked `show_to_public` (legacy PHONE_EXTN_LIST_PUBLIC)."""
	if not guest:
		return True
	extension_type = snapshot["extension_types"].get(extension["extension_type"])
	return bool(extension_type and extension_type.show_to_public)


def can_see_value(value: dict, guest: bool) -> bool:
	"""Personal values are never shown (contact groups are out of scope).

	Guests see only values flagged public and never mobiles (legacy rule since April 2024).
	Expired values (valid_to in the past) are hidden for everyone.
	"""
	if value.get("official_personal") == "Personal":
		return False
	if value.get("valid_to") and getdate(value["valid_to"]) < getdate(today()):
		return False
	if guest:
		return bool(value.get("display_in_public")) and not value.get("is_mobile")
	return True


def visible_nodes(snapshot: dict) -> list[dict]:
	"""Nodes that are visible and whose ancestors are all visible."""
	hidden_ranges = [(node.lft, node.rgt) for node in snapshot["nodes"] if not node.is_visible]
	return [
		node
		for node in snapshot["nodes"]
		if not any(left <= node.lft and node.rgt <= right for left, right in hidden_ranges)
	]


def present_extension(extension: dict, guest: bool) -> dict:
	"""Public JSON shape of an extension, with only the values this viewer may see."""
	data = {
		"id": extension["name"],
		"title": extension["extension_title"],
		"extension_no": extension["extension_no"],
		"node": extension["directory_node"],
		"type": extension["extension_type"],
		"designation": extension.get("designation"),
		"person_name": extension.get("person_name"),
		"values": [
			{
				"label": value["contact_field_type"],
				"value": value["value"],
				"kind": value.get("google_contact_desc"),
				"is_mobile": bool(value.get("is_mobile")),
			}
			for value in extension["values"]
			if can_see_value(value, guest)
		],
	}
	if not guest:
		data["employee_code"] = extension.get("employee_code")
	return data


# Who may act on an entry ("Report a problem", "Suggest a correction").
ADMIN_ROLES = {"System Manager", "Telephone Admin"}
SCOPED_ROLES = {"Department Manager", "Directory Office User"}


def action_scope(snapshot: dict) -> dict:
	"""What the current user may act on.

	- Guest: nothing.
	- ROOT (System Manager) and Telephone Admin: every entry.
	- Department Manager (HOD): every entry in their department and everything under it.
	- Directory Office User: every entry of their own office only (User Permission with
	  "Hide Descendants" ticked, so sub-sections are not included).
	- Everyone logged in: their own entries (Phone Extension.employee_code = their code).
	"""
	from telephone_directory.my_details import current_employee_code

	user = frappe.session.user
	if user == "Guest":
		return {"all": False, "nodes": set(), "code": None}
	roles = set(frappe.get_roles(user))
	if user == "Administrator" or roles & ADMIN_ROLES:
		return {"all": True, "nodes": set(), "code": None}
	nodes: set[str] = set()
	if roles & SCOPED_ROLES:
		ranges = {node.name: (node.lft, node.rgt) for node in snapshot["nodes"]}
		for perm in frappe.get_all(
			"User Permission",
			filters={"user": user, "allow": "Directory Node"},
			fields=["for_value", "hide_descendants"],
		):
			nodes.add(perm.for_value)
			if not perm.hide_descendants and perm.for_value in ranges:
				left, right = ranges[perm.for_value]
				nodes.update(name for name, (l, r) in ranges.items() if left < l and r < right)
	code = current_employee_code()
	return {"all": False, "nodes": nodes, "code": code.upper() if code else None}


def can_act(extension: dict, scope: dict) -> bool:
	if scope["all"]:
		return True
	if extension["directory_node"] in scope["nodes"]:
		return True
	return bool(scope["code"]) and (extension.get("employee_code") or "").upper() == scope["code"]
