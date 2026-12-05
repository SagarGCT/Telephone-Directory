# Telephone Directory

The IIT Bombay Telephone Directory ([portal.iitb.ac.in/telephone](https://portal.iitb.ac.in/telephone/)), a legacy Java JSP app on Tomcat and Oracle, ported to **Frappe** with a **Kinetic** front end. Built for the IIT Bombay *Port the Portal Contest 2026*.

- **Backend:** Frappe app `telephone_directory`. It has 11 DocTypes, one versioned API (`api/v1`, 18 endpoints), and server-side visibility rules (`visibility.py`). It also covers per-role card actions, CSV / PDF / Word / Excel export, "My details" self-service, an admin workspace in Desk, and a User form that looks people up in the IITB common API.
- **Front end:** Kinetic micro-frontend `mfe-telephone-directory` in [`frontend/`](frontend/). It runs inside the IITB Kinetic shell, alongside the Complaints Portal.
- **Complaints integration:** "Report a problem" deep-links to the Complaints Portal raise form, prefilled with the telephone complaint type and the extension.

## Repository layout

```
telephone_directory/            Frappe app (Python package)
  api/v1.py                     versioned API used by the front end
  visibility.py                 who sees which number, who may act on which entry
  directory_cache.py            Redis snapshot, cleared on every save (hooks.py)
  my_details.py                 employee edits personal numbers on their own extension
  iitb_api.py                   IITB common API proxy for the User form
  export.py                     CSV / PDF / Word / Excel
  fixtures/                     roles, masters, custom fields (loaded on migrate)
  setup/seed.py                 demo data (directory + demo users)
  tests/                        integration tests
  telephone_directory/doctype/  the 11 DocTypes
frontend/                       Kinetic MFE (React, Vite); see frontend/README.md
docs/api.md                     API reference
```

## Requirements

- A Frappe **v16** bench (or Pilot), with MariaDB and Redis
- For the front end: Node.js, pnpm, and access to the `iitb-kinetic` monorepo
- Optional, for SSO: the `vouch_frappe_auth` Frappe app, plus a Vouch Proxy + Dex gateway

## 1. Backend setup

```bash
cd ~/frappe-bench                     # your bench folder

# get the app
bench get-app https://github.com/SagarGCT/Telephone-Directory.git --branch main

# create a site and install the app (fixtures load automatically)
bench new-site telephone.localhost
bench --site telephone.localhost install-app telephone_directory
bench --site telephone.localhost migrate

# load the demo data: directory tree, extensions, masters, demo users
bench --site telephone.localhost execute telephone_directory.setup.seed.run

# start
bench start
```

Add `telephone.localhost` to `/etc/hosts` if your system doesn't resolve `*.localhost`:

```
127.0.0.1  telephone.localhost
```

Desk is then at **http://telephone.localhost:8000/desk/telephone-directory**.

With Pilot, use `pilot --bench <name> start` instead of `bench start`.

### Optional site settings (`sites/telephone.localhost/site_config.json`)

| Key | What it does |
|---|---|
| `iitb_common_api_url` | Base URL of the IITB common API. Default: `https://api.iitb.ac.in/common-api/api/v1` |
| `developer_mode: 1` | Needed only to edit DocTypes. Standard DocTypes are saved as files in this repo. |
| `allow_tests: 1` | Needed to run the tests |

### SSO (optional)

Install `vouch_frappe_auth` on the same site and turn on **JWT mode**. Frappe then trusts only the Vouch cookie's signed token, never a plain header:

```json
{
  "forward_auth_mode": "jwt",
  "vouch_jwt_enabled": 1,
  "vouch_jwt_secret": "<same secret as Vouch>",
  "vouch_create_user": 1,
  "vouch_default_roles": ["Directory Employee"]
}
```

Keep the real secret in `site_config.json` only. Never commit it.

## 2. Front end setup

The MFE uses Kinetic workspace packages (`@iitb/kinetic-shell`, `@iitb/kinetic-theme`), so it is built inside the **iitb-kinetic** monorepo:

```bash
# copy the MFE into the monorepo
cp -r frontend  <path-to>/iitb-kinetic/apps/mfe-telephone-directory

cd <path-to>/iitb-kinetic
pnpm install
```

In the shell's `frontend-iitb/vite.config.ts`, proxy the app's API to Frappe. This block goes inside `server.proxy`, **above** the generic `"/api"` entry:

```ts
"/api/telephone": {
  target: env.TELEPHONE_TARGET || "http://telephone.localhost:8000",
  changeOrigin: true,
  rewrite: (p: string) => p.replace(/^\/api\/telephone\//, "/api/method/"),
},
```

Then start the shell:

```bash
cd frontend-iitb
npx vite            # http://localhost:3000
```

The shell finds the MFE automatically. Open **http://localhost:3000/telephone-directory**.

The front end can also call Frappe directly with a username/password modal instead of SSO. Set `telephoneAuth: "password"` in the shell's `window.__FRAMEWORK_CONFIG__`.

## 3. Demo users

`seed.run` creates these users. The directory data is demo data.

| Login | Role | May act on |
|---|---|---|
| `10001888@iitb.ac.in` | ROOT (System Manager + Telephone Admin) | everything |
| `30006866@iitb.ac.in` | Telephone Admin | everything |
| `hod.cse@iitb.ac.in` | Department Manager (HOD) | CSE and its sub-sections |
| `office.asc@iitb.ac.in` | Directory Office User | the ASC office only |
| `30007737@iitb.ac.in` | Directory Employee | own entry (ext 7490) |
| *(not logged in)* | Guest | nothing; public numbers only |

They get the demo password set in `setup/seed.py` (`DEMO_PASSWORD`). Change it on any shared server. With SSO, log in through Dex instead.

## 4. Tests

```bash
bench --site telephone.localhost set-config allow_tests true
bench --site telephone.localhost run-tests --app telephone_directory
```

## 5. API

The front end talks only to `api/v1`, at `/api/method/telephone_directory.api.v1.<endpoint>`. Employees can't read records directly through `/api/resource`, so every read goes through the visibility rules. See [`docs/api.md`](docs/api.md) for the full list.

## Contributing

This app uses `pre-commit` (ruff, eslint, prettier, pyupgrade):

```bash
cd apps/telephone_directory
pre-commit install
```

## License

MIT
