# @iitb/mfe-telephone-directory

Autonomous IIT Bombay Kinetic Micro-Frontend.

## Development

```bash
pnpm install
pnpm dev
```

## Co-coding with Kinetic Shell

To link this repository live into the local IITB Kinetic Shell host:

```bash
# From the iitb-kinetic monorepo:
pnpm dev-link apps/mfe-telephone-directory
```

## Where this runs

This folder is a copy of `apps/mfe-telephone-directory` from the IITB Kinetic monorepo (`iitb-kinetic`). It depends on workspace packages (`@iitb/kinetic-shell`, `@iitb/kinetic-theme`), so build and run it from inside that monorepo:

1. Copy this folder to `iitb-kinetic/apps/mfe-telephone-directory`.
2. Run `pnpm install` at the monorepo root.
3. Start the shell: `cd frontend-iitb && npx vite` (port 3000). It picks up the MFE automatically and serves it at `/telephone-directory`.

The shell's Vite proxy sends `/api/telephone/*` to Frappe `/api/method/*` on the `telephone.localhost` site, where the `telephone_directory` app (the rest of this repo) is installed.
