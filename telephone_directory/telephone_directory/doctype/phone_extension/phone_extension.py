# Copyright (c) 2026, ASC IIT Bombay and contributors
# For license information, please see license.txt

import re

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import getdate

EXTENSION_NO_PATTERN = re.compile(r"^\d{4,5}$")


class PhoneExtension(Document):
	def validate(self):
		self.normalise()
		self.validate_extension_no()
		self.validate_value_dates()
		self.validate_mandatory_values()

	def normalise(self):
		self.extension_no = (self.extension_no or "").strip() or None
		self.employee_code = (self.employee_code or "").strip().upper() or None
		for row in self.contact_values:
			row.value = (row.value or "").strip()

	def validate_extension_no(self):
		if self.extension_no and not EXTENSION_NO_PATTERN.match(self.extension_no):
			frappe.throw(_("Extension No must be 4 or 5 digits"))

	def validate_value_dates(self):
		for row in self.contact_values:
			if row.valid_from and row.valid_to and getdate(row.valid_from) > getdate(row.valid_to):
				frappe.throw(_("Row {0}: Valid From cannot be after Valid To").format(row.idx))

	def validate_mandatory_values(self):
		if not self.enabled:
			return
		required = frappe.get_all("Contact Field Type", filters={"is_mandatory": 1}, pluck="name")
		present = {row.contact_field_type for row in self.contact_values if row.value}
		missing = [field for field in required if field not in present]
		if missing:
			frappe.throw(_("Please add: {0}").format(", ".join(missing)))
