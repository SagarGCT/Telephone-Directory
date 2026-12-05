"""IITB common API (departments, employee search) for the User form.

The browser never calls api.iitb.ac.in directly: Frappe proxies it, so there is no CORS
problem, the department list is cached, and only the few fields the form needs are passed
on. Employee records from the API also carry personal data (date of birth, address...),
which is dropped here and never stored.

Base URL can be changed in site_config.json: "iitb_common_api_url".
"""

import re

import frappe
import requests
from frappe import _

DEFAULT_BASE_URL = "https://api.iitb.ac.in/common-api/api/v1"
DEPARTMENT_CACHE_KEY = "telephone_directory:iitb_departments"
DEPARTMENT_CACHE_SECONDS = 60 * 60
TIMEOUT_SECONDS = 8
MANAGER_ROLES = ("System Manager", "Telephone Admin")
SEARCH_PATTERN = re.compile(r"^[\w .@-]{2,40}$")


def _base_url() -> str:
	return (frappe.conf.get("iitb_common_api_url") or DEFAULT_BASE_URL).rstrip("/")


def _get(path: str):
	try:
		response = requests.get(f"{_base_url()}/{path}", timeout=TIMEOUT_SECONDS)
		response.raise_for_status()
		return response.json()
	except (requests.RequestException, ValueError):
		frappe.log_error(title="IITB common API call failed", message=frappe.get_traceback())
		frappe.throw(_("The IITB directory API is not reachable right now. Try again, or type the value by hand."))


def office_departments_list() -> list[dict]:
	"""Active departments that have an office email, cached for an hour."""
	cached = frappe.cache.get_value(DEPARTMENT_CACHE_KEY)
	if cached:
		return cached
	rows = []
	for dept in _get("department") or []:
		email = (dept.get("officeEmail") or "").strip().lower()
		if not email or dept.get("adminActive") != "Y":
			continue
		rows.append(
			{
				"dept_name": (dept.get("deptName") or "").strip(),
				"dept_code": dept.get("deptCode"),
				"office_email": email,
				"office_code": (dept.get("officeEmpCode") or "").strip() or email.split("@", 1)[0],
			}
		)
	rows.sort(key=lambda row: row["dept_name"] or "")
	frappe.cache.set_value(DEPARTMENT_CACHE_KEY, rows, expires_in_sec=DEPARTMENT_CACHE_SECONDS)
	return rows


@frappe.whitelist()
def office_departments(txt: str = "", **kwargs) -> list[dict]:
	"""Dropdown for Employee Code when "Office account" is ticked."""
	frappe.only_for(MANAGER_ROLES)
	needle = (txt or "").strip().lower()
	return [
		{
			"value": row["office_code"],
			"label": row["dept_name"],
			"description": row["office_email"],
		}
		for row in office_departments_list()
		if not needle or needle in f"{row['dept_name']} {row['office_email']} {row['office_code']}".lower()
	][:100]


@frappe.whitelist()
def search_employees(txt: str = "", **kwargs) -> list[dict]:
	"""Employee Code search by name or code (at least 2 characters)."""
	frappe.only_for(MANAGER_ROLES)
	text = (txt or "").strip()
	if len(text) < 2 or not SEARCH_PATTERN.match(text):
		return []
	results = []
	for person in (_get(f"employee/search/{requests.utils.quote(text)}") or [])[:20]:
		name = " ".join(part for part in (person.get("firstname"), person.get("lastname")) if part)
		results.append(
			{
				"value": person.get("personnelNo"),
				"label": f"{name} · {person.get('personnelNo')}",
				"description": " · ".join(
					part for part in (person.get("position"), (person.get("dept") or "").strip(), person.get("email")) if part
				),
			}
		)
	return results


@frappe.whitelist()
def get_selection(code: str, is_office: int = 0) -> dict:
	"""Details to fill into the User form after a pick: email, names, department."""
	frappe.only_for(MANAGER_ROLES)
	if frappe.utils.cint(is_office):
		row = next((row for row in office_departments_list() if row["office_code"] == code), None)
		if not row:
			return {}
		return {
			"email": row["office_email"],
			"first_name": row["dept_name"],
			"last_name": "Office",
			"department": row["dept_name"],
		}
	people = _get(f"employee/search/{requests.utils.quote(code)}") or []
	person = next((p for p in people if p.get("personnelNo") == code), None)
	if not person:
		return {}
	return {
		"email": (person.get("email") or f"{code}@iitb.ac.in").lower(),
		"first_name": person.get("firstname"),
		"middle_name": person.get("middlename"),
		"last_name": person.get("lastname"),
		"department": (person.get("dept") or "").strip(),
	}


# ---------- doc_events on User: roles and scope follow the choice, nothing to set by hand ----------


def user_validate(doc, method=None):
	"""Office account → Directory Office User; person → Directory Employee (if no app role yet)."""
	if not doc.get("is_office_account") and not doc.get("employee_code"):
		return
	app_roles = {"Telephone Admin", "Department Manager", "Directory Employee", "Directory Office User"}
	current = {row.role for row in doc.get("roles", [])}
	wanted = "Directory Office User" if doc.get("is_office_account") else "Directory Employee"
	if doc.get("is_office_account") and wanted not in current:
		doc.append("roles", {"role": wanted})
	elif not doc.get("is_office_account") and not (current & app_roles):
		doc.append("roles", {"role": wanted})


def user_on_update(doc, method=None):
	"""Office account → User Permission on the matching Directory Node, office only (no sub-sections)."""
	if not doc.get("is_office_account") or not doc.get("iitb_department"):
		return
	node = frappe.db.get_value("Directory Node", {"node_name": doc.iitb_department}, "name")
	if not node or frappe.db.exists("User Permission", {"user": doc.name, "allow": "Directory Node", "for_value": node}):
		return
	frappe.get_doc(
		{
			"doctype": "User Permission",
			"user": doc.name,
			"allow": "Directory Node",
			"for_value": node,
			"apply_to_all_doctypes": 1,
			"hide_descendants": 1,
		}
	).insert(ignore_permissions=True)
