import frappe
from frappe.tests import IntegrationTestCase

from telephone_directory.api import v1
from telephone_directory.tests.test_api import NODE, make_fixtures

OWNER = "test.owner@iitb.ac.in"  # employee_code TEST4102 -> owns "_Test Professor"
FALLBACK = "test4101@iitb.ac.in"  # no employee_code: "test4101" from the email -> owns "_Test Public Office"
OTHER = "test.other@iitb.ac.in"


def make_user(email, employee_code=None):
	if not frappe.db.exists("User", email):
		user = frappe.get_doc(
			{"doctype": "User", "email": email, "first_name": email.split("@")[0], "send_welcome_email": 0}
		)
		user.append("roles", {"role": "Directory Employee"})
		user.insert(ignore_permissions=True)
	frappe.db.set_value("User", email, "employee_code", employee_code)


def professor():
	return frappe.db.get_value("Phone Extension", {"extension_title": "_Test Professor"})


def personal_value(extension):
	doc = frappe.get_doc("Phone Extension", extension)
	return [row.value for row in doc.contact_values if row.contact_field_type == "_Test Personal"]


class TestMyDetails(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		make_fixtures()
		make_user(OWNER, "TEST4102")
		make_user(FALLBACK)
		make_user(OTHER, "TEST9999")

	def tearDown(self):
		frappe.set_user("Administrator")

	def test_owner_sees_own_extension_with_editable_flags(self):
		frappe.set_user(OWNER)
		details = v1.get_my_details()
		self.assertEqual(details["employee_code"], "TEST4102")
		self.assertEqual([e["title"] for e in details["extensions"]], ["_Test Professor"])
		flags = {v["field_type"]: v["editable"] for v in details["extensions"][0]["values"]}
		self.assertEqual(flags, {"_Test Office": False, "_Test Mobile": False, "_Test Personal": True})

	def test_email_local_part_is_the_fallback_employee_code(self):
		frappe.set_user(FALLBACK)
		self.assertEqual([e["title"] for e in v1.get_my_details()["extensions"]], ["_Test Public Office"])

	def test_owner_changes_personal_value_but_public_view_still_hides_it(self):
		frappe.set_user(OWNER)
		result = v1.save_my_details(professor(), {"_Test Personal": "98765 43210"})
		# "added" if another test removed it first (tests share the fixtures), else "changed".
		self.assertIn(result["changed"], (["_Test Personal: changed"], ["_Test Personal: added"]))
		self.assertEqual(personal_value(professor()), ["98765 43210"])
		labels = {v["label"] for row in v1.get_extensions(NODE) for v in row["values"]}
		self.assertNotIn("_Test Personal", labels)

	def test_empty_value_removes_personal_row(self):
		frappe.set_user(OWNER)
		v1.save_my_details(professor(), {"_Test Personal": ""})
		self.assertEqual(personal_value(professor()), [])

	def test_official_value_is_refused(self):
		frappe.set_user(OWNER)
		self.assertRaises(frappe.PermissionError, v1.save_my_details, professor(), {"_Test Mobile": "9111111111"})

	def test_other_users_extension_is_refused(self):
		frappe.set_user(OTHER)
		self.assertRaises(frappe.PermissionError, v1.save_my_details, professor(), {"_Test Personal": "9000000000"})

	def test_invalid_phone_number_is_rejected(self):
		frappe.set_user(OWNER)
		self.assertRaises(frappe.ValidationError, v1.save_my_details, professor(), {"_Test Personal": "call me"})

	def test_guest_cannot_use_my_details(self):
		frappe.set_user("Guest")
		self.assertIsNone(v1.get_my_details()["employee_code"])
		self.assertRaises(frappe.PermissionError, v1.save_my_details, professor(), {"_Test Personal": "9000000000"})
