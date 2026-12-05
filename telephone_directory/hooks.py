app_name = "telephone_directory"
app_title = "Telephone Directory"
app_publisher = "ASC IIT Bombay"
app_description = "IITB Telephone Directory (ported from legacy JSP)"
app_email = "noreply@iitb.ac.in"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "telephone_directory",
# 		"logo": "/assets/telephone_directory/logo.png",
# 		"title": "Telephone Directory",
# 		"route": "/telephone_directory",
# 		"has_permission": "telephone_directory.api.permission.has_app_permission",
# 	}
# ]

# The dock, the rail down the left of the desk, is a document rather than a hook. Author it in
# Manage Dock on a developer-mode site and press Export to App, and it is written to
# `telephone_directory/dock/telephone_directory/telephone_directory.json` for git to carry. An app that ships none has no
# rail: its sidebar gets a switcher in the header instead.
#
# A companion app, one that extends a host app rather than standing on its own, says so with
# `mount_on` on that same record, and its entries are appended to the host's rail. Mounting keeps
# the companion off the apps screen, so it takes precedence over any add_to_apps_screen above.

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/telephone_directory/css/telephone_directory.css"
# app_include_js = "/assets/telephone_directory/js/telephone_directory.js"

# include js, css files in header of web template
# web_include_css = "/assets/telephone_directory/css/telephone_directory.css"
# web_include_js = "/assets/telephone_directory/js/telephone_directory.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "telephone_directory/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# User form: Employee Code picked from the IITB directory API (office or employee).
doctype_js = {"User": "public/js/user.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_kanban_js = {"doctype" : "public/js/doctype_kanban.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "telephone_directory/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "telephone_directory.utils.jinja_methods",
# 	"filters": "telephone_directory.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "telephone_directory.install.before_install"
# after_install = "telephone_directory.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "telephone_directory.uninstall.before_uninstall"
# after_uninstall = "telephone_directory.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "telephone_directory.utils.before_app_install"
# after_app_install = "telephone_directory.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "telephone_directory.utils.before_app_uninstall"
# after_app_uninstall = "telephone_directory.utils.after_app_uninstall"

# Build
# ------------------
# To hook into the build process

# after_build = "telephone_directory.build.after_build"

# To hook into the build process of other apps
# The list of apps being built is passed as an argument

# after_app_build = "telephone_directory.build.after_app_build"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "telephone_directory.notifications.get_notification_config"

# Awesome Bar
# -----------
# Extra search results: list of dicts with label, description, route, index.
# route: ["List", "ToDo"], "/desk/docs/some/page", or "https://example.com"
# awesomebar_search = ["telephone_directory.search.awesomebar_results"]

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"telephone_directory.tasks.all"
# 	],
# 	"daily": [
# 		"telephone_directory.tasks.daily"
# 	],
# 	"hourly": [
# 		"telephone_directory.tasks.hourly"
# 	],
# 	"weekly": [
# 		"telephone_directory.tasks.weekly"
# 	],
# 	"monthly": [
# 		"telephone_directory.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "telephone_directory.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
# extend_doctype_class = {
# 	"Task": "telephone_directory.custom.task.CustomTaskMixin"
# }

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "telephone_directory.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "telephone_directory.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["telephone_directory.utils.before_request"]
# after_request = ["telephone_directory.utils.after_request"]

# Job Events
# ----------
# before_job = ["telephone_directory.utils.before_job"]
# after_job = ["telephone_directory.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"telephone_directory.auth.validate"
# ]

# on_social_login = "telephone_directory.auth.on_social_login"

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []


# Directory cache: any change to directory data clears the shared snapshot
# (replaces the legacy "Refresh Masters" page).
_clear_directory_cache = {
	"on_update": "telephone_directory.directory_cache.clear",
	"on_trash": "telephone_directory.directory_cache.clear",
	"after_rename": "telephone_directory.directory_cache.clear",
}

doc_events = {
	"Directory Node": _clear_directory_cache,
	"Phone Extension": _clear_directory_cache,
	"Extension Type": _clear_directory_cache,
	"Contact Field Type": _clear_directory_cache,
	# Office account / employee picked from the IITB API: role and scope follow automatically.
	"User": {
		"validate": "telephone_directory.iitb_api.user_validate",
		"on_update": "telephone_directory.iitb_api.user_on_update",
	},
}

# Shipped with the app and created on every install / migrate.
fixtures = [
	{
		"dt": "Role",
		"filters": [["name", "in", ["Telephone Admin", "Department Manager", "Directory Employee", "Directory Office User", "API Consumer"]]],
	},
	"Extension Type",
	"Contact Field Type",
	"Feedback Type",
	# User.employee_code (links a login to its extensions for "My details")
	{"dt": "Custom Field", "filters": [["module", "=", "Telephone Directory"]]},
]
