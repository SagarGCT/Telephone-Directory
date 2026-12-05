"""Cached snapshot of the whole directory (replaces the legacy `phoneMasters` application cache)."""

import frappe

CACHE_KEY = "telephone_directory:snapshot"


def get_snapshot() -> dict:
	"""Nodes, extensions (with values) and type flags, built once and shared by all requests."""
	return frappe.cache.get_value(CACHE_KEY, generator=build_snapshot)


def clear(*args, **kwargs):
	"""Hooked to on_update / on_trash / after_rename of directory DocTypes."""
	frappe.cache.delete_value(CACHE_KEY)


def build_snapshot() -> dict:
	nodes = frappe.get_all(
		"Directory Node",
		fields=[
			"name",
			"node_name",
			"node_type",
			"parent_directory_node",
			"is_group",
			"is_visible",
			"display_order",
			"report_display_order",
			"custom_url",
			"eis_deptcode",
			"lft",
			"rgt",
		],
		order_by="lft asc",
	)
	extension_types = {
		row.name: row
		for row in frappe.get_all("Extension Type", fields=["name", "show_to_public", "display_order"])
	}
	field_types = {
		row.name: row
		for row in frappe.get_all(
			"Contact Field Type",
			fields=["name", "official_personal", "is_mobile", "google_contact_desc", "display_order"],
		)
	}
	return {
		"nodes": nodes,
		"extension_types": extension_types,
		"field_types": field_types,
		"extensions": _load_extensions(field_types),
	}


def _load_extensions(field_types: dict) -> list[dict]:
	extensions = frappe.get_all(
		"Phone Extension",
		filters={"enabled": 1},
		fields=[
			"name",
			"extension_title",
			"extension_no",
			"directory_node",
			"extension_type",
			"person_name",
			"employee_code",
			"designation",
		],
	)
	values_by_parent: dict[str, list] = {}
	for row in frappe.get_all(
		"Extension Value",
		filters={"parenttype": "Phone Extension"},
		fields=["parent", "contact_field_type", "value", "display_in_public", "valid_from", "valid_to", "idx"],
		order_by="idx asc",
	):
		field_type = field_types.get(row.contact_field_type) or {}
		row.official_personal = field_type.get("official_personal")
		row.is_mobile = field_type.get("is_mobile")
		row.google_contact_desc = field_type.get("google_contact_desc")
		values_by_parent.setdefault(row.parent, []).append(row)
	for extension in extensions:
		extension["values"] = values_by_parent.get(extension.name, [])
	return extensions
