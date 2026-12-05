"""Telephone Directory API v1: the stable contract used by the Kinetic MFEs and other services.

Call as /api/method/telephone_directory.api.v1.<function>.
"""

import re

import frappe
from frappe import _

from telephone_directory import directory_cache, export, my_details
from telephone_directory.visibility import (
	can_see_extension,
	is_guest,
	action_scope,
	can_act,
	present_extension,
	visible_nodes,
)

MIN_SEARCH_LENGTH = 3
SEARCH_PATTERN = re.compile(r"^[A-Za-z0-9 ._-]+$")
SUGGEST_LIMIT = 15
SEARCH_LIMIT = 100


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_tree() -> list[dict]:
	"""Visible directory nodes in tree order (client builds the tree from `parent`)."""
	return [
		{
			"id": node.name,
			"title": node.node_name,
			"parent": node.parent_directory_node,
			"is_group": bool(node.is_group),
			"type": node.node_type,
			"display_order": node.display_order,
			"custom_url": node.custom_url,
		}
		for node in visible_nodes(directory_cache.get_snapshot())
	]


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_extensions(node: str) -> list[dict]:
	"""Extensions under `node` and all of its descendants."""
	snapshot = directory_cache.get_snapshot()
	nodes = {row.name: row for row in visible_nodes(snapshot)}
	if node not in nodes:
		frappe.throw(_("Directory node not found"), frappe.DoesNotExistError)
	root = nodes[node]
	in_subtree = {name for name, row in nodes.items() if root.lft <= row.lft and row.rgt <= root.rgt}
	return _present(snapshot, [ext for ext in snapshot["extensions"] if ext["directory_node"] in in_subtree])


@frappe.whitelist(allow_guest=True, methods=["GET"])
def suggest(term: str) -> list[dict]:
	"""Autocomplete suggestions (legacy PhoneDirectorySearchResult.jsp)."""
	return [
		{"label": f"{row['title']} ({row['extension_no'] or '-'})", "value": _search_term_for(row)}
		for row in _search(term)[:SUGGEST_LIMIT]
	]


def _search_term_for(row: dict) -> str:
	"""What a picked suggestion searches for: the extension number, else the title made search-safe.

	(The record id, e.g. EXT-00005, means nothing to people and used to give "Nothing found".)
	"""
	if row.get("extension_no"):
		return row["extension_no"]
	return " ".join(re.sub(r"[^A-Za-z0-9 ._-]", " ", row["title"] or "").split())


@frappe.whitelist(allow_guest=True, methods=["GET"])
def search(q: str) -> list[dict]:
	"""Full search results (legacy PHONE_EXTN_LIST_SEARCH / _PUBLIC)."""
	return _search(q)[:SEARCH_LIMIT]


@frappe.whitelist(allow_guest=True, methods=["GET"])
def list_documents() -> list[dict]:
	"""Directory documents; guests see public ones only."""
	filters = {"is_public": 1} if is_guest() else {}
	return frappe.get_all(
		"Directory Document",
		filters=filters,
		fields=["title", "file", "description", "is_public"],
		order_by="display_order asc, title asc",
		ignore_permissions=True,
	)


@frappe.whitelist(allow_guest=True, methods=["GET"])
def open_document(title: str):
	"""Stream a directory document (legacy showPDF.jsp). Private documents need login."""
	doc = frappe.db.get_value("Directory Document", title, ["file", "is_public"], as_dict=True)
	if not doc:
		raise frappe.DoesNotExistError(_("Document not found"))
	if not doc.is_public and is_guest():
		raise frappe.PermissionError(_("Please log in to open this document"))
	file = frappe.get_doc("File", {"file_url": doc.file})
	frappe.response.filename = file.file_name
	frappe.response.filecontent = file.get_content()
	frappe.response.type = "pdf" if file.file_name.lower().endswith(".pdf") else "download"


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_session_user() -> dict:
	"""Who is calling, so the UI can show login state and role-based actions."""
	if is_guest():
		return {"user": "Guest", "is_guest": True, "full_name": None, "roles": []}
	app_roles = {"Telephone Admin", "Department Manager", "Directory Employee", "Directory Office User", "System Manager"}
	return {
		"user": frappe.session.user,
		"is_guest": False,
		"full_name": frappe.utils.get_fullname(frappe.session.user),
		"roles": sorted(app_roles.intersection(frappe.get_roles())),
		# Browser clients send this back as X-Frappe-CSRF-Token on POST calls.
		"csrf_token": frappe.sessions.get_csrf_token(),
	}


@frappe.whitelist(methods=["GET"])
def get_feedback_types() -> list[str]:
	"""Feedback types the current user is allowed to use."""
	user_roles = set(frappe.get_roles())
	allowed = []
	for feedback_type in frappe.get_all("Feedback Type", pluck="name", order_by="name asc"):
		roles = {row.role for row in frappe.get_cached_doc("Feedback Type", feedback_type).allowed_roles}
		if not roles or roles & user_roles:
			allowed.append(feedback_type)
	return allowed


@frappe.whitelist(methods=["POST"])
def submit_feedback(feedback_type: str, message: str, ref_node: str | None = None, ref_extension: str | None = None) -> str:
	"""Report a correction for a node or extension (legacy publicFeedbackInterface.jsp)."""
	if feedback_type not in get_feedback_types():
		frappe.throw(_("You are not allowed to use this feedback type"), frappe.PermissionError)
	if ref_extension:
		snapshot = directory_cache.get_snapshot()
		extension = next((ext for ext in snapshot["extensions"] if ext["name"] == ref_extension), None)
		if not extension or not can_act(extension, action_scope(snapshot)):
			frappe.throw(_("You can suggest corrections only for entries you look after"), frappe.PermissionError)
	doc = frappe.get_doc(
		{
			"doctype": "Directory Feedback",
			"feedback_type": feedback_type,
			"message": message,
			"ref_node": ref_node or None,
			"ref_extension": ref_extension or None,
		}
	).insert()
	return doc.name


@frappe.whitelist(methods=["GET"])
def lookup_person(employee_code: str) -> dict:
	"""Numbers of one person (legacy phoneSearch_fromExtAppln.jsp). Login or API token required."""
	snapshot = directory_cache.get_snapshot()
	code = (employee_code or "").strip().upper()
	rows = [ext for ext in snapshot["extensions"] if (ext.get("employee_code") or "").upper() == code]
	extensions = _present(snapshot, rows)
	return {
		"employee_code": employee_code,
		"found": bool(extensions),
		"extensions": extensions,
	}


@frappe.whitelist(methods=["GET"])
def get_my_details() -> dict:
	"""The caller's own extensions with all their values (legacy personalContactDtls.jsp). Login required."""
	return my_details.get_my_details()


@frappe.whitelist(methods=["POST"])
def save_my_details(extension: str, values: dict | str) -> dict:
	"""Add/change/remove the caller's Personal values on one of their extensions. Official values are refused."""
	if isinstance(values, str):
		values = frappe.parse_json(values)
	return my_details.save_my_details(extension, values)


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_extension(extn: str) -> dict:
	"""One extension by extension number or ID."""
	extension = _find_extension(extn)
	if not extension:
		frappe.throw(_("Extension {0} not found").format(extn), frappe.DoesNotExistError)
	return extension


@frappe.whitelist(allow_guest=True, methods=["GET"])
def validate_extension(extn: str) -> dict:
	"""Is this a real extension? Used by the Complaints portal before registering a complaint."""
	extension = _find_extension(extn)
	if not extension:
		return {"valid": False}
	return {"valid": True, "id": extension["id"], "title": extension["title"], "node": extension["node"]}


@frappe.whitelist(methods=["GET"])
def export_csv(node: str | None = None, include_mobile: int = 1):
	"""Google Contacts CSV download (legacy listPhoneExtns_download.jsp)."""
	export.send_csv(_extensions_for_export(node), include_mobile=frappe.utils.cint(include_mobile))


@frappe.whitelist(methods=["GET"])
def export_pdf(node: str | None = None):
	"""Printable PDF of the directory; never includes personal values."""
	export.send_pdf(_extensions_for_export(node), title=node or _("IITB Telephone Directory"))


@frappe.whitelist(methods=["GET"])
def export_xlsx(node: str | None = None):
	"""Excel sheet of the directory; never includes personal values."""
	export.send_xlsx(_extensions_for_export(node), title=node or _("IITB Telephone Directory"))


@frappe.whitelist(methods=["GET"])
def export_docx(node: str | None = None):
	"""Word document of the directory; never includes personal values."""
	export.send_docx(_extensions_for_export(node), title=node or _("IITB Telephone Directory"))


def _extensions_for_export(node: str | None) -> list[dict]:
	if node:
		return get_extensions(node)
	snapshot = directory_cache.get_snapshot()
	visible = {row.name for row in visible_nodes(snapshot)}
	return _present(snapshot, [ext for ext in snapshot["extensions"] if ext["directory_node"] in visible])


def _find_extension(extn: str) -> dict | None:
	snapshot = directory_cache.get_snapshot()
	key = (extn or "").strip()
	for ext in snapshot["extensions"]:
		if key in (ext["name"], ext["extension_no"]):
			presented = _present(snapshot, [ext])
			return presented[0] if presented else None
	return None


def _validate_search_text(text: str) -> str:
	text = (text or "").strip()
	if len(text) < MIN_SEARCH_LENGTH:
		frappe.throw(_("Enter at least {0} characters").format(MIN_SEARCH_LENGTH))
	if not SEARCH_PATTERN.match(text):
		frappe.throw(_("Only letters, digits, space, '.', '_' and '-' are allowed"))
	return text.lower()


def _search(text: str) -> list[dict]:
	needle = _validate_search_text(text)
	guest = is_guest()
	snapshot = directory_cache.get_snapshot()
	visible = {row.name for row in visible_nodes(snapshot)}

	def haystack(ext: dict) -> str:
		parts = [ext["extension_title"], ext["extension_no"], ext["directory_node"], ext.get("person_name")]
		if not guest:
			parts.append(ext.get("employee_code"))
		return " ".join(part for part in parts if part).lower()

	# An entry id (EXT-00005, from older links) finds that entry; anything else is a text match.
	matches = [
		ext
		for ext in snapshot["extensions"]
		if ext["directory_node"] in visible and (ext["name"].lower() == needle or needle in haystack(ext))
	]
	return _present(snapshot, matches)


def _present(snapshot: dict, extensions: list[dict]) -> list[dict]:
	"""Apply visibility rules, sort like the legacy listing, and shape as JSON."""
	guest = is_guest()
	node_order = {row.name: index for index, row in enumerate(snapshot["nodes"])}
	type_order = {name: row.display_order or 0 for name, row in snapshot["extension_types"].items()}
	visible = [ext for ext in extensions if can_see_extension(ext, snapshot, guest)]
	visible.sort(
		key=lambda ext: (
			node_order.get(ext["directory_node"], 0),
			type_order.get(ext["extension_type"], 0),
			ext["extension_title"] or "",
		)
	)
	scope = action_scope(snapshot)
	presented = []
	for ext in visible:
		data = present_extension(ext, guest)
		data["can_act"] = can_act(ext, scope)
		presented.append(data)
	return presented
