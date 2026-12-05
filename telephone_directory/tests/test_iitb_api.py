"""User form + IITB common API proxy (API mocked, no network)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from telephone_directory import iitb_api

DEPARTMENTS = [
	{"deptName": " Telephone Exchange", "deptCode": "1028", "officeEmail": "manager.tel@iitb.ac.in", "officeEmpCode": "", "adminActive": "Y"},
	{"deptName": "Old Office", "deptCode": "9", "officeEmail": "old@iitb.ac.in", "officeEmpCode": "", "adminActive": "N"},
	{"deptName": "No Office", "deptCode": "8", "officeEmail": "", "officeEmpCode": "", "adminActive": "Y"},
]
PEOPLE = [
	{
		"personnelNo": "99990001",
		"firstname": "Test",
		"middlename": "",
		"lastname": "Person",
		"dept": "Physics ",
		"position": "Engineer",
		"email": "99990001@iitb.ac.in",
		"dateofbirth": "1990-01-01",
		"address": "secret",
	}
]
OFFICE_NODE = "_Test IITB Office Node"


def fake_get(path):
	return DEPARTMENTS if path == "department" else PEOPLE


@patch("telephone_directory.iitb_api._get", side_effect=fake_get)
class TestIitbApi(IntegrationTestCase):
	def setUp(self):
		frappe.set_user("Administrator")
		frappe.cache.delete_value(iitb_api.DEPARTMENT_CACHE_KEY)

	def tearDown(self):
		frappe.set_user("Administrator")

	def test_offices_are_active_with_email_only(self, _):
		rows = iitb_api.office_departments("")
		self.assertEqual([row["label"] for row in rows], ["Telephone Exchange"])
		self.assertEqual(rows[0]["value"], "manager.tel")

	def test_search_needs_two_characters(self, _):
		self.assertEqual(iitb_api.search_employees("t"), [])
		self.assertEqual(iitb_api.search_employees("te")[0]["value"], "99990001")

	def test_personal_fields_never_passed_on(self, _):
		result = iitb_api.search_employees("test") + [iitb_api.get_selection("99990001", 0)]
		text = frappe.as_json(result)
		self.assertNotIn("1990-01-01", text)
		self.assertNotIn("secret", text)

	def test_only_managers_may_search(self, _):
		frappe.set_user("Guest")
		with self.assertRaises(frappe.PermissionError):
			iitb_api.search_employees("test")

	def test_office_account_gets_role_and_office_scope(self, _):
		if not frappe.db.exists("Directory Node", OFFICE_NODE):
			frappe.get_doc({"doctype": "Directory Node", "node_name": OFFICE_NODE, "is_visible": 1}).insert()
		email = "_test_office_api@example.com"
		if frappe.db.exists("User", email):
			frappe.delete_doc("User", email, force=True)
		user = frappe.get_doc(
			{
				"doctype": "User",
				"email": email,
				"first_name": "Test Office",
				"send_welcome_email": 0,
				"is_office_account": 1,
				"employee_code": "_test.office.api",
				"iitb_department": OFFICE_NODE,
			}
		).insert()
		self.assertIn("Directory Office User", [row.role for row in user.roles])
		perm = frappe.get_all(
			"User Permission", filters={"user": email, "allow": "Directory Node"}, fields=["for_value", "hide_descendants"]
		)
		self.assertEqual(perm, [{"for_value": OFFICE_NODE, "hide_descendants": 1}])
