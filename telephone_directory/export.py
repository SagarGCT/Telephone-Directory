"""CSV (Google Contacts) and PDF downloads of the directory."""

import frappe
from frappe.utils import now_datetime
from frappe.utils.csvutils import to_csv

GOOGLE_PHONE_KINDS = ("Work", "Home", "Mobile")
MAX_PHONES = 3


def send_csv(extensions: list[dict], include_mobile: bool):
	header = ["Name", "Organization Name", "Organization Title"]
	for index in range(1, MAX_PHONES + 1):
		header += [f"Phone {index} - Type", f"Phone {index} - Value"]
	header += ["E-mail 1 - Type", "E-mail 1 - Value"]

	rows = [header]
	for ext in extensions:
		phones = [
			value
			for value in ext["values"]
			if value["kind"] in GOOGLE_PHONE_KINDS and (include_mobile or not value["is_mobile"])
		][:MAX_PHONES]
		email = next((value for value in ext["values"] if value["kind"] == "Email"), None)
		row = [ext.get("person_name") or ext["title"], ext["node"], ext.get("designation") or ext["title"]]
		for index in range(MAX_PHONES):
			phone = phones[index] if index < len(phones) else None
			row += [phone["kind"] if phone else "", phone["value"] if phone else ""]
		row += ["Work" if email else "", email["value"] if email else ""]
		rows.append(row)

	frappe.response["type"] = "download"
	frappe.response["filename"] = "iitb_telephone_directory_google_contacts.csv"
	frappe.response["filecontent"] = to_csv(rows)


def send_pdf(extensions: list[dict], title: str):
	from weasyprint import HTML

	html = frappe.render_template(
		"telephone_directory/templates/directory_pdf.html",
		{"title": title, "extensions": extensions, "generated_on": now_datetime().strftime("%d %b %Y %H:%M")},
	)
	frappe.response["type"] = "download"
	frappe.response["filename"] = "iitb_telephone_directory.pdf"
	frappe.response["filecontent"] = HTML(string=html).write_pdf()
	frappe.response["content_type"] = "application/pdf"


def _table_rows(extensions: list[dict]) -> list[list[str]]:
	"""One row per extension: what the viewer may see (already filtered by visibility.py)."""
	rows = []
	for ext in extensions:
		numbers = "; ".join(f"{value['label']}: {value['value']}" for value in ext["values"] if value["kind"] != "Email")
		email = next((value["value"] for value in ext["values"] if value["kind"] == "Email"), "")
		rows.append(
			[
				ext.get("extension_no") or "",
				ext["title"],
				ext.get("person_name") or "",
				ext.get("designation") or "",
				ext["node"],
				numbers,
				email,
			]
		)
	return rows


TABLE_HEADER = ["Extension", "Title", "Name", "Designation", "Department", "Numbers", "E-mail"]


def send_xlsx(extensions: list[dict], title: str):
	from frappe.utils.xlsxutils import make_xlsx

	xlsx = make_xlsx([TABLE_HEADER, *_table_rows(extensions)], "Telephone Directory")
	frappe.response["type"] = "download"
	frappe.response["filename"] = "iitb_telephone_directory.xlsx"
	frappe.response["filecontent"] = xlsx.getvalue()
	frappe.response["content_type"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def send_docx(extensions: list[dict], title: str):
	from io import BytesIO

	from docx import Document
	from docx.enum.section import WD_ORIENT
	from docx.shared import Pt, RGBColor

	document = Document()
	section = document.sections[0]
	section.orientation = WD_ORIENT.LANDSCAPE
	section.page_width, section.page_height = section.page_height, section.page_width
	heading = document.add_heading(title, level=1)
	for run in heading.runs:
		run.font.color.rgb = RGBColor(0x01, 0x94, 0x87)
	document.add_paragraph(f"Generated {now_datetime().strftime('%d %b %Y %H:%M')} · {len(extensions)} entries")

	table = document.add_table(rows=1, cols=len(TABLE_HEADER))
	table.style = "Light Grid Accent 1"
	for cell, text in zip(table.rows[0].cells, TABLE_HEADER):
		cell.text = text
	for row in _table_rows(extensions):
		cells = table.add_row().cells
		for cell, text in zip(cells, row):
			cell.text = str(text)
	for row in table.rows:
		for cell in row.cells:
			for paragraph in cell.paragraphs:
				for run in paragraph.runs:
					run.font.size = Pt(9)

	buffer = BytesIO()
	document.save(buffer)
	frappe.response["type"] = "download"
	frappe.response["filename"] = "iitb_telephone_directory.docx"
	frappe.response["filecontent"] = buffer.getvalue()
	frappe.response["content_type"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
