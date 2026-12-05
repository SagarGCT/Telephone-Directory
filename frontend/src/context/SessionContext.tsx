import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { directoryService } from "../api/directoryService";
import type { SessionUser } from "../api/types";

const GUEST: SessionUser = { user: "Guest", is_guest: true, full_name: null, roles: [] };

const frameworkConfig: Record<string, string | undefined> =
  (typeof window !== "undefined" && (window as any).__FRAMEWORK_CONFIG__) || {};

/**
 * "sso" (default): log in through the gateway's Vouch Proxy + Dex (same login as
 * the rest of the Kinetic shell). Frappe's vouch_frappe_auth app reads the
 * VouchCookie and verifies it, so the browser never sends a password to Frappe.
 * "password": Frappe username/password modal (fallback when no SSO stack runs).
 */
export const AUTH_MODE: "sso" | "password" =
  frameworkConfig.telephoneAuth === "password" ? "password" : "sso";

/** Vouch endpoints, proxied by the shell's dev server (frontend-iitb/vite.config.ts). */
const SSO_LOGIN_URL = frameworkConfig.ssoLoginUrl || "/login";
const SSO_LOGOUT_URL = frameworkConfig.ssoLogoutUrl || "/logout";

/** Send the browser to Vouch -> Dex; Vouch brings it back to this page afterwards. */
export function redirectToSsoLogin() {
  window.location.href = `${SSO_LOGIN_URL}?url=${encodeURIComponent(window.location.href)}`;
}

interface SessionValue {
  user: SessionUser;
  ready: boolean;
  login: (usr: string, pwd: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Bumped on login/logout so views refetch (logged-in users see more numbers). */
  version: number;
}

const SessionContext = createContext<SessionValue>({
  user: GUEST,
  ready: false,
  login: async () => {},
  logout: async () => {},
  version: 0,
});

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SessionUser>(GUEST);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    directoryService
      .getSessionUser()
      .then(setUser)
      .catch(() => setUser(GUEST))
      .finally(() => setReady(true));
  }, []);

  const login = useCallback(async (usr: string, pwd: string) => {
    setUser(await directoryService.login(usr, pwd));
    setVersion((value) => value + 1);
  }, []);

  const logout = useCallback(async () => {
    // Clears a Frappe password session, if there is one.
    const after = await directoryService.logout().catch(() => GUEST);
    if (AUTH_MODE === "sso") {
      // End the Vouch session too; Vouch only returns to URLs listed in its
      // post_logout_redirect_uris (supportbk/sso/vouch.yml).
      const back = `${window.location.origin}/telephone-directory`;
      window.location.href = `${SSO_LOGOUT_URL}?url=${encodeURIComponent(back)}`;
      return;
    }
    setUser(after);
    setVersion((value) => value + 1);
  }, []);

  return (
    <SessionContext.Provider value={{ user, ready, login, logout, version }}>{children}</SessionContext.Provider>
  );
};

export const useSession = () => useContext(SessionContext);
