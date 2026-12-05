import { defineKineticMfe } from "@iitb/kinetic-shell";
import { TelephoneDirectoryApp } from "./TelephoneDirectoryApp";
import { TelephoneDirectoryCard } from "./components/TelephoneDirectoryCard";

export { TelephoneDirectoryApp } from "./TelephoneDirectoryApp";
export { TelephoneDirectoryCard } from "./components/TelephoneDirectoryCard";

/**
 * Same pattern as the Complaints Portal MFE: `hasOwnSidebar` tells the host to
 * hide its sidebar; the app draws its own (src/navigation/TelephoneSidebar.tsx)
 * so it can show role-based items (e.g. "Manage directory" for admins).
 * `hasOwnSidebar` isn't in NavigationManifest's type, so the manifest is
 * declared separately to avoid the excess-property check.
 */
const telephoneDirectoryManifest = {
  app_id: "telephone-directory",
  label: "Telephone Directory",
  icon: "phone",
  hasOwnSidebar: true,
  resources: [
    {
      name: "telephone-directory.home",
      label: "Telephone Directory",
      route: "/telephone-directory",
    },
  ],
};

export const telephoneDirectoryPlugin = defineKineticMfe({
  name: "mfe-telephone-directory",
  version: "0.1.0",
  description: "IIT Bombay Telephone Directory: find extensions, report phone faults",
  cardSlots: {
    today: {
      id: "telephone-directory-quick-card",
      title: "Telephone Directory",
      component: TelephoneDirectoryCard,
      priority: 15,
    },
  },
  manifests: [telephoneDirectoryManifest],
  routes: [
    {
      path: "/telephone-directory",
      element: () => Promise.resolve({ default: TelephoneDirectoryApp }),
    },
  ],
});

export default telephoneDirectoryPlugin;
