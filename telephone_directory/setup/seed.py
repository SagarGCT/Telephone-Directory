"""Demo data for the Telephone Directory. Names and numbers are fictitious.

Run: pilot -b training frappe --site telephone.localhost execute telephone_directory.setup.seed.run
"""

import frappe

DEMO_PASSWORD = "Test@1234"

EXTENSION_TYPES = [
	# name, show_to_public, display_order
	("Emergency", 1, 0),
	("Head", 1, 1),
	("Office", 1, 2),
	("Lab", 1, 3),
	("Faculty", 0, 4),
	("Staff", 0, 5),
]

CONTACT_FIELD_TYPES = [
	# label, official_personal, google kind, public, is_mobile, display_order
	("Office Direct", "Official", "Work", 1, 0, 1),
	("Residence", "Official", "Home", 0, 0, 2),
	("Official Mobile", "Official", "Mobile", 0, 1, 3),
	("Personal Mobile", "Personal", "Mobile", 0, 1, 4),
	("Email", "Official", "Email", 1, 0, 5),
	("Fax", "Official", "Other", 1, 0, 6),
]

# (node, parent, node_type, is_group, eis_deptcode)
TREE = [
	("IIT Bombay", None, "Menu Head", 1, None),
	("Emergency & Essential Services", "IIT Bombay", "Menu Head", 1, None),
	("Administration", "IIT Bombay", "Menu Head", 1, None),
	("Academic Departments", "IIT Bombay", "Menu Head", 1, None),
	("Centres", "IIT Bombay", "Menu Head", 1, None),
	("Hostels", "IIT Bombay", "Menu Head", 1, None),
	("Security Control Room", "Emergency & Essential Services", "Section", 0, "SEC"),
	("Hospital", "Emergency & Essential Services", "Department", 0, "HOS"),
	("Fire Station", "Emergency & Essential Services", "Section", 0, "FIR"),
	("Telephone Exchange", "Emergency & Essential Services", "Section", 0, "TEL"),
	("Director's Office", "Administration", "Department", 0, "DIR"),
	("Registrar's Office", "Administration", "Department", 0, "REG"),
	("Accounts", "Administration", "Department", 0, "ACC"),
	("Dean Academic Affairs", "Administration", "Department", 0, "DAA"),
	("Dean Student Affairs", "Administration", "Department", 0, "DSA"),
	("Computer Science & Engineering", "Academic Departments", "Department", 1, "CSE"),
	("CSE Labs", "Computer Science & Engineering", "Section", 0, "CSE"),
	("Electrical Engineering", "Academic Departments", "Department", 0, "EE"),
	("Mechanical Engineering", "Academic Departments", "Department", 0, "ME"),
	("Civil Engineering", "Academic Departments", "Department", 0, "CE"),
	("Physics", "Academic Departments", "Department", 0, "PH"),
	("Mathematics", "Academic Departments", "Department", 0, "MA"),
	("Chemistry", "Academic Departments", "Department", 0, "CH"),
	("Computer Centre", "Centres", "Department", 1, "CC"),
	("CC Network Operations", "Computer Centre", "Section", 0, "CC"),
	("CC Helpdesk", "Computer Centre", "Section", 0, "CC"),
	("Central Library", "Centres", "Department", 0, "LIB"),
	("IDC School of Design", "Centres", "Department", 0, "IDC"),
	("Application Software Centre", "Centres", "Department", 0, "ASC"),
	("Hostel 1", "Hostels", "Section", 0, "H01"),
	("Hostel 2", "Hostels", "Section", 0, "H02"),
	("Hostel 3", "Hostels", "Section", 0, "H03"),
	("Old Exchange (archived)", "IIT Bombay", "Section", 0, None),
]
HIDDEN_NODES = {"Old Exchange (archived)"}

FIRST_NAMES = ["Asha", "Rohan", "Meera", "Vikram", "Neha", "Arjun", "Kavya", "Sameer", "Pooja", "Nikhil", "Divya", "Rahul"]
LAST_NAMES = ["Kulkarni", "Iyer", "Deshpande", "Nair", "Joshi", "Patil", "Rao", "Menon", "Shah", "Gupta", "Pillai", "Bhat"]


class Numbers:
	"""Deterministic fictitious numbers so re-running the seed gives the same data."""

	def __init__(self):
		self.extension = 7000
		self.person = 0

	def next_extension(self) -> str:
		self.extension += 7
		return str(self.extension)

	def next_person(self) -> tuple[str, str, str]:
		index = self.person
		self.person += 1
		name = f"{FIRST_NAMES[index % len(FIRST_NAMES)]} {LAST_NAMES[(index * 5) % len(LAST_NAMES)]}"
		return name, f"EMP{10001 + index}", f"90000{index:05d}"


def run():
	frappe.flags.mute_emails = True
	make_institute()
	make_masters()
	make_tree()
	numbers = Numbers()
	make_extensions(numbers)
	make_feedback_types()
	make_documents()
	make_users()
	apply_real_people()
	frappe.db.commit()
	from telephone_directory import directory_cache

	directory_cache.clear()
	print("Seed complete:", frappe.db.count("Directory Node"), "nodes,", frappe.db.count("Phone Extension"), "extensions")


def ensure(doctype: str, name: str, values: dict):
	if frappe.db.exists(doctype, name):
		return frappe.get_doc(doctype, name)
	return frappe.get_doc({"doctype": doctype, **values}).insert(ignore_permissions=True)


def make_institute():
	ensure("Institute", "IIT Bombay", {"institute_name": "IIT Bombay", "short_name": "IITB", "city": "Mumbai"})
	for provider in ("BSNL", "Airtel", "Jio", "Vi"):
		ensure("Service Provider", provider, {"provider_name": provider})


def make_masters():
	for name, public, order in EXTENSION_TYPES:
		ensure("Extension Type", name, {"extension_type_name": name, "show_to_public": public, "display_order": order})
	for label, official_personal, kind, public, is_mobile, order in CONTACT_FIELD_TYPES:
		ensure(
			"Contact Field Type",
			label,
			{
				"field_label": label,
				"official_personal": official_personal,
				"google_contact_desc": kind,
				"display_in_public": public,
				"is_mobile": is_mobile,
				"display_order": order,
			},
		)


def make_tree():
	for order, (name, parent, node_type, is_group, deptcode) in enumerate(TREE):
		ensure(
			"Directory Node",
			name,
			{
				"node_name": name,
				"parent_directory_node": parent,
				"node_type": node_type,
				"is_group": is_group,
				"institute": "IIT Bombay",
				"eis_deptcode": deptcode,
				"display_order": order,
				"report_display_order": order,
				"is_visible": 0 if name in HIDDEN_NODES else 1,
			},
		)


def add_extension(numbers: Numbers, node: str, title: str, extension_type: str, person: bool, values: list[tuple]):
	if frappe.db.exists("Phone Extension", {"extension_title": title, "directory_node": node}):
		return
	person_name, employee_code, mobile = numbers.next_person() if person else (None, None, None)
	extension_no = numbers.next_extension()
	rows = [{"contact_field_type": "Office Direct", "value": f"022-2576-{extension_no}"}]
	for field_type, value in values:
		rows.append({"contact_field_type": field_type, "value": value})
	if person:
		rows.append({"contact_field_type": "Official Mobile", "value": mobile})
		rows.append({"contact_field_type": "Personal Mobile", "value": f"98{mobile[2:]}"})
		rows.append({"contact_field_type": "Email", "value": f"{employee_code.lower()}@example.iitb.ac.in"})
	frappe.get_doc(
		{
			"doctype": "Phone Extension",
			"extension_title": title,
			"extension_no": extension_no,
			"directory_node": node,
			"extension_type": extension_type,
			"person_name": person_name,
			"employee_code": employee_code,
			"designation": title.split(",")[0],
			"contact_values": rows,
		}
	).insert(ignore_permissions=True)


def make_extensions(numbers: Numbers):
	for node in ("Security Control Room", "Hospital", "Fire Station", "Telephone Exchange"):
		add_extension(numbers, node, f"{node} (24x7)", "Emergency", False, [])
	add_extension(numbers, "Hospital", "Casualty", "Emergency", False, [])
	add_extension(numbers, "Telephone Exchange", "Exchange Supervisor", "Staff", True, [("Residence", "022-2576-9001")])
	add_extension(numbers, "Telephone Exchange", "Line Maintenance Desk", "Office", False, [])

	for node in ("Director's Office", "Registrar's Office", "Accounts", "Dean Academic Affairs", "Dean Student Affairs"):
		add_extension(numbers, node, f"Head, {node}", "Head", True, [("Fax", "022-2572-3480")])
		add_extension(numbers, node, f"Office, {node}", "Office", False, [])
		add_extension(numbers, node, f"Assistant Registrar, {node}", "Staff", True, [])

	departments = [name for name, parent, node_type, _group, _code in TREE if parent == "Academic Departments"]
	for node in departments:
		add_extension(numbers, node, f"Head of Department, {node}", "Head", True, [("Residence", "022-2576-8100")])
		add_extension(numbers, node, f"Department Office, {node}", "Office", False, [])
		for index in range(1, 4):
			add_extension(numbers, node, f"Professor {index}, {node}", "Faculty", True, [])
	add_extension(numbers, "CSE Labs", "Systems Lab", "Lab", False, [])
	add_extension(numbers, "CSE Labs", "AI Lab", "Lab", False, [])

	for node in ("Computer Centre", "Central Library", "IDC School of Design", "Application Software Centre"):
		add_extension(numbers, node, f"Head, {node}", "Head", True, [])
		add_extension(numbers, node, f"Office, {node}", "Office", False, [])
	add_extension(numbers, "CC Network Operations", "Network Operations Centre", "Office", False, [])
	add_extension(numbers, "CC Helpdesk", "CC Helpdesk", "Office", False, [])
	add_extension(numbers, "Application Software Centre", "ERP Support", "Staff", True, [])

	for node in ("Hostel 1", "Hostel 2", "Hostel 3"):
		add_extension(numbers, node, f"Warden, {node}", "Head", True, [])
		add_extension(numbers, node, f"Hostel Office, {node}", "Office", False, [])
	add_extension(numbers, "Old Exchange (archived)", "Old Switchboard", "Office", False, [])


def make_feedback_types():
	everyone = ["Wrong number", "Wrong name or designation", "Other correction"]
	for name in everyone:
		ensure("Feedback Type", name, {"feedback_type_name": name})
	restricted = {"Add new entry": "New extension entry for my department", "Remove entry": "Entry no longer valid"}
	for name, description in restricted.items():
		ensure(
			"Feedback Type",
			name,
			{
				"feedback_type_name": name,
				"description": description,
				"allowed_roles": [{"role": "Department Manager"}, {"role": "Telephone Admin"}],
			},
		)


def make_documents():
	from weasyprint import HTML

	documents = [
		("Telephone Directory User Guide", 1, "How to search the directory and request corrections."),
		("Official Mobile Plan 2026", 0, "Mobile plan details for official connections (login required)."),
	]
	for order, (title, public, description) in enumerate(documents):
		if frappe.db.exists("Directory Document", title):
			continue
		pdf = HTML(string=f"<h1>{title}</h1><p>{description}</p><p>Demo document.</p>").write_pdf()
		file_doc = frappe.get_doc(
			{
				"doctype": "File",
				"file_name": frappe.scrub(title) + ".pdf",
				"content": pdf,
				"is_private": 0 if public else 1,
			}
		).insert(ignore_permissions=True)
		doc = frappe.get_doc(
			{
				"doctype": "Directory Document",
				"title": title,
				"file": file_doc.file_url,
				"is_public": public,
				"display_order": order,
				"description": description,
			}
		).insert(ignore_permissions=True)
		file_doc.db_set({"attached_to_doctype": "Directory Document", "attached_to_name": doc.name, "attached_to_field": "file"})


DEMO_USERS = [
	# email, first name, roles, department restriction, office only (hide sub-sections)
	("10001888@iitb.ac.in", "Root", ["System Manager", "Telephone Admin"], None, False),
	("30006866@iitb.ac.in", "Telephone Admin", ["Telephone Admin"], None, False),
	("office.asc@iitb.ac.in", "ASC Office", ["Directory Office User"], "Application Software Centre", True),
	("hod.cse@iitb.ac.in", "HOD CSE", ["Department Manager"], "Computer Science & Engineering", False),
	("30007737@iitb.ac.in", "End User", ["Directory Employee"], None, False),
	# earlier demo logins, kept so old notes still work
	("tel.admin@iitb.ac.in", "Exchange Admin", ["Telephone Admin"], None, False),
	("employee@iitb.ac.in", "Demo Employee", ["Directory Employee"], None, False),
]

# User.employee_code links a login to its extensions ("My details", and the card actions).
# EMP10003 = ext 7070, Assistant Registrar, Director's Office (has a personal mobile).
DEMO_EMPLOYEE_CODES = {"employee@iitb.ac.in": "EMP10003", "30007737@iitb.ac.in": "30007737"}

# Real people, taken from the IITB common API (employee/search, department). Everything else
# stays fictitious. The API has no phone numbers, so made-up mobiles are removed for them.
REAL_PEOPLE = {
	"7462": {  # Head, Application Software Centre
		"person_name": "Prof. Saravanan Vijayakumaran",
		"employee_code": "10001066",
		"email": "head.asc@iitb.ac.in",  # department API: ASC hodEmail
	},
}

# The end user owns one ASC entry, so the office user and the end user can be compared.
DEMO_OWNED_EXTENSIONS = {"7490": "30007737"}


def make_users():
	for email, first_name, roles, department, office_only in DEMO_USERS:
		if not frappe.db.exists("User", email):
			frappe.get_doc(
				{
					"doctype": "User",
					"email": email,
					"first_name": first_name,
					"send_welcome_email": 0,
					"new_password": DEMO_PASSWORD,
				}
			).insert(ignore_permissions=True)
		user = frappe.get_doc("User", email)
		missing = [role for role in roles if role not in frappe.get_roles(email)]
		if missing:
			user.add_roles(*missing)
		if email in DEMO_EMPLOYEE_CODES and frappe.get_meta("User").has_field("employee_code"):
			frappe.db.set_value("User", email, "employee_code", DEMO_EMPLOYEE_CODES[email])
		if department and not frappe.db.exists(
			"User Permission", {"user": email, "allow": "Directory Node", "for_value": department}
		):
			frappe.get_doc(
				{
					"doctype": "User Permission",
					"user": email,
					"allow": "Directory Node",
					"for_value": department,
					"apply_to_all_doctypes": 1,
					"hide_descendants": 1 if office_only else 0,
				}
			).insert(ignore_permissions=True)
	for extension_no, code in DEMO_OWNED_EXTENSIONS.items():
		name = frappe.db.get_value("Phone Extension", {"extension_no": extension_no}, "name")
		if name and frappe.db.get_value("Phone Extension", name, "employee_code") != code:
			doc = frappe.get_doc("Phone Extension", name)
			doc.employee_code = code
			doc.save(ignore_permissions=True)


def apply_real_people():
	for extension_no, person in REAL_PEOPLE.items():
		name = frappe.db.get_value("Phone Extension", {"extension_no": extension_no}, "name")
		if not name:
			continue
		doc = frappe.get_doc("Phone Extension", name)
		doc.person_name = person["person_name"]
		doc.employee_code = person["employee_code"]
		rows = [row for row in doc.contact_values if row.contact_field_type not in ("Official Mobile", "Personal Mobile", "Email")]
		doc.set("contact_values", [row.as_dict() for row in rows])
		doc.append("contact_values", {"contact_field_type": "Email", "value": person["email"]})
		doc.save(ignore_permissions=True)
