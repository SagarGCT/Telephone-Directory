import frappe
from frappe.tests import IntegrationTestCase

from telephone_directory import directory_cache
from telephone_directory.api import v1

NODE = "_Test Directory Node"


def make_fixtures():
	for name, public in (("_Test Public Type", 1), ("_Test Private Type", 0)):
		if not frappe.db.exists("Extension Type", name):
			frappe.get_doc({"doctype": "Extension Type", "extension_type_name": name, "show_to_public": public}).insert()
	for label, kind, public, mobile, personal in (
		("_Test Office", "Work", 1, 0, "Official"),
		("_Test Mobile", "Mobile", 0, 1, "Official"),
		("_Test Personal", "Mobile", 0, 1, "Personal"),
	):
		if not frappe.db.exists("Contact Field Type", label):
			frappe.get_doc(
				{
					"doctype": "Contact Field Type",
					"field_label": label,
					"google_contact_desc": kind,
					"display_in_public": public,
					"is_mobile": mobile,
					"official_personal": personal,
				}
			).insert()
	if not frappe.db.exists("Directory Node", NODE):
		frappe.get_doc({"doctype": "Directory Node", "node_name": NODE, "is_visible": 1}).insert()
	for title, extension_type, number in (("_Test Public Office", "_Test Public Type", "4101"), ("_Test Professor", "_Test Private Type", "4102")):
		if not frappe.db.exists("Phone Extension", {"extension_title": title}):
			frappe.get_doc(
				{
					"doctype": "Phone Extension",
					"extension_title": title,
					"extension_no": number,
					"directory_node": NODE,
					"extension_type": extension_type,
					"employee_code": "TEST" + number,
					"contact_values": [
						{"contact_field_type": "_Test Office", "value": "022-1111"},
						{"contact_field_type": "_Test Mobile", "value": "9000011111"},
						{"contact_field_type": "_Test Personal", "value": "9800011111"},
					],
				}
			).insert()
	directory_cache.clear()


class TestDirectoryApi(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		make_fixtures()

	def tearDown(self):
		frappe.set_user("Administrator")

	def test_guest_sees_only_public_types_and_values(self):
		frappe.set_user("Guest")
		rows = v1.get_extensions(NODE)
		self.assertEqual([row["title"] for row in rows], ["_Test Public Office"])
		self.assertEqual([value["label"] for value in rows[0]["values"]], ["_Test Office"])
		self.assertNotIn("employee_code", rows[0])

	def test_logged_in_user_sees_mobiles_but_never_personal(self):
		rows = v1.get_extensions(NODE)
		self.assertEqual(len(rows), 2)
		labels = {value["label"] for row in rows for value in row["values"]}
		self.assertIn("_Test Mobile", labels)
		self.assertNotIn("_Test Personal", labels)

	def test_search_requires_three_valid_characters(self):
		self.assertRaises(frappe.ValidationError, v1.search, "ab")
		self.assertRaises(frappe.ValidationError, v1.search, "abc;drop")
		self.assertTrue(v1.search("4101"))

	def test_picked_suggestion_finds_its_entry(self):
		frappe.set_user("Guest")
		picked = [row for row in v1.suggest("_Test Public") if row["label"].startswith("_Test Public Office")]
		self.assertEqual(picked[0]["value"], "4101")  # the extension number, not the record id
		self.assertIn("_Test Public Office", [row["title"] for row in v1.search(picked[0]["value"])])

	def test_search_by_record_id_still_works(self):
		name = frappe.db.get_value("Phone Extension", {"extension_title": "_Test Public Office"})
		self.assertEqual([row["id"] for row in v1.search(name)], [name])

	def test_validate_extension(self):
		self.assertTrue(v1.validate_extension("4101")["valid"])
		self.assertFalse(v1.validate_extension("0000")["valid"])

	def test_cache_is_cleared_on_save(self):
		name = frappe.db.get_value("Phone Extension", {"extension_title": "_Test Public Office"})
		v1.get_extensions(NODE)
		doc =frappe.get_doc("Phone Extension", name)
		doc.designation = "Updated Designation"
		doc.save()
		row = next(row for row in v1.get_extensions(NODE) if row["id"] == name)
		self.assertEqual(row["designation"], "Updated Designation")

	def test_extension_number_must_be_digits(self):
		doc = frappe.get_doc(
			{
				"doctype": "Phone Extension",
				"extension_title": "_Test Bad",
				"extension_no": "12a4",
				"directory_node": NODE,
				"extension_type": "_Test Public Type",
			}
		)
		self.assertRaises(frappe.ValidationError, doc.insert)
