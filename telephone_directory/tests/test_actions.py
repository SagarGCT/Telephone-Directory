"""Who may act on an entry ("Report a problem", "Suggest a correction")."""

import frappe
from frappe.tests import IntegrationTestCase

from telephone_directory import directory_cache
from telephone_directory.api import v1
from telephone_directory.visibility import action_scope, can_act

PARENT = "_Test Action Dept"
CHILD = "_Test Action Lab"
OFFICE_USER = "_test_office@example.com"
HOD_USER = "_test_hod@example.com"
END_USER = "_test_end@example.com"


def make_user(email, role, node=None, hide_descendants=0, code=None):
	if not frappe.db.exists("User", email):
		frappe.get_doc({"doctype": "User", "email": email, "first_name": email.split("@")[0], "send_welcome_email": 0}).insert()
	user = frappe.get_doc("User", email)
	if role not in frappe.get_roles(email):
		user.add_roles(role)
	if code:
		frappe.db.set_value("User", email, "employee_code", code)
	if node and not frappe.db.exists("User Permission", {"user": email, "for_value": node}):
		frappe.get_doc(
			{
				"doctype": "User Permission",
				"user": email,
				"allow": "Directory Node",
				"for_value": node,
				"apply_to_all_doctypes": 1,
				"hide_descendants": hide_descendants,
			}
		).insert()


class TestCardActions(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		frappe.set_user("Administrator")
		if not frappe.db.exists("Extension Type", "_Test Action Type"):
			frappe.get_doc({"doctype": "Extension Type", "extension_type_name": "_Test Action Type", "show_to_public": 1}).insert()
		if not frappe.db.exists("Directory Node", PARENT):
			frappe.get_doc({"doctype": "Directory Node", "node_name": PARENT, "is_group": 1, "is_visible": 1}).insert()
		if not frappe.db.exists("Directory Node", CHILD):
			frappe.get_doc(
				{"doctype": "Directory Node", "node_name": CHILD, "parent_directory_node": PARENT, "is_visible": 1}
			).insert()
		for title, node, number, code in (
			("_Test Action Office", PARENT, "4201", None),
			("_Test Action Owned", PARENT, "4202", "_TACT01"),
			("_Test Action Lab Desk", CHILD, "4203", None),
		):
			if not frappe.db.exists("Phone Extension", {"extension_title": title}):
				frappe.get_doc(
					{
						"doctype": "Phone Extension",
						"extension_title": title,
						"extension_no": number,
						"directory_node": node,
						"extension_type": "_Test Action Type",
						"employee_code": code,
					}
				).insert()
		make_user(OFFICE_USER, "Directory Office User", PARENT, hide_descendants=1)
		make_user(HOD_USER, "Department Manager", PARENT)
		make_user(END_USER, "Directory Employee", code="_TACT01")
		directory_cache.clear()

	def tearDown(self):
		frappe.set_user("Administrator")

	def acting_titles(self, user):
		frappe.set_user(user)
		snapshot = directory_cache.get_snapshot()
		scope = action_scope(snapshot)
		return {
			ext["extension_title"]
			for ext in snapshot["extensions"]
			if ext["extension_title"].startswith("_Test Action") and can_act(ext, scope)
		}

	def test_guest_acts_on_nothing(self):
		self.assertEqual(self.acting_titles("Guest"), set())

	def test_admin_acts_on_everything(self):
		self.assertEqual(len(self.acting_titles("Administrator")), 3)

	def test_hod_gets_department_and_sub_sections(self):
		self.assertEqual(
			self.acting_titles(HOD_USER), {"_Test Action Office", "_Test Action Owned", "_Test Action Lab Desk"}
		)

	def test_office_user_gets_own_office_only(self):
		self.assertEqual(self.acting_titles(OFFICE_USER), {"_Test Action Office", "_Test Action Owned"})

	def test_end_user_gets_own_entry_only(self):
		self.assertEqual(self.acting_titles(END_USER), {"_Test Action Owned"})

	def test_feedback_on_someone_elses_entry_is_refused(self):
		other = frappe.db.get_value("Phone Extension", {"extension_title": "_Test Action Office"})
		frappe.set_user(END_USER)
		allowed = v1.get_feedback_types()
		if not allowed:
			self.skipTest("no feedback type open to employees")
		with self.assertRaises(frappe.PermissionError):
			v1.submit_feedback(allowed[0], "wrong", ref_extension=other)
