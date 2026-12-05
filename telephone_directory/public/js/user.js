// User form: Employee Code comes from the IITB directory (proxied by Frappe, see iitb_api.py).
// Office account ticked -> pick a department office; otherwise search employees (2+ characters).
const IITB_API = "telephone_directory.iitb_api";

frappe.ui.form.on("User", {
	setup(frm) {
		frm.set_query("employee_code", () => ({
			query: frm.doc.is_office_account ? `${IITB_API}.office_departments` : `${IITB_API}.search_employees`,
		}));
	},

	refresh(frm) {
		set_placeholder(frm);
	},

	is_office_account(frm) {
		// Switching between office and person: start the pick again.
		frm.set_value({ employee_code: "", iitb_department: "" });
		set_placeholder(frm);
	},

	employee_code(frm) {
		const code = frm.doc.employee_code;
		if (!code) return;
		frappe.call({
			method: `${IITB_API}.get_selection`,
			args: { code, is_office: frm.doc.is_office_account ? 1 : 0 },
			callback: ({ message }) => {
				if (!message || !message.email) return;
				const values = { iitb_department: message.department || "" };
				// Fill only what is still empty, so an admin's own edits are kept.
				for (const field of ["email", "first_name", "middle_name", "last_name"]) {
					if (message[field] && !frm.doc[field] && frm.is_new()) values[field] = message[field];
				}
				frm.set_value(values);
				frappe.show_alert({
					message: __("Filled from IITB directory: {0}", [message.department || message.email]),
					indicator: "green",
				});
			},
		});
	},
});

function set_placeholder(frm) {
	const field = frm.fields_dict.employee_code;
	if (!field || !field.$input) return;
	field.$input.attr(
		"placeholder",
		frm.doc.is_office_account ? __("Choose a department office") : __("Type 2+ letters of name or code"),
	);
}
