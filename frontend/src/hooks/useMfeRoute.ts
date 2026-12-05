import { useCallback, useEffect, useState } from "react";

/** Route the host mounts this MFE on (see `routes` in src/index.ts). */
export const MFE_BASE = "/telephone-directory";

export interface MfeLocation {
  /** Path inside the MFE: "/telephone-directory/search" -> "/search". */
  path: string;
  params: URLSearchParams;
}

function read(): MfeLocation {
  if (typeof window === "undefined") return { path: "/", params: new URLSearchParams() };
  const { pathname, search } = window.location;
  const index = pathname.indexOf(MFE_BASE);
  const rest = index === -1 ? "" : pathname.slice(index + MFE_BASE.length);
  return { path: rest.replace(/\/+$/, "") || "/", params: new URLSearchParams(search) };
}

/**
 * Minimal router, same approach as the Complaints Portal MFE: the host owns
 * the URL and listens for popstate, so we push the URL and dispatch popstate.
 */
export function useMfeRoute(hostSignal?: unknown) {
  const [location, setLocation] = useState(read);

  useEffect(() => {
    const sync = () => setLocation(read());
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  // The host re-renders us with a new `initialSection` when it changes the URL itself.
  useEffect(() => {
    setLocation(read());
  }, [hostSignal]);

  const navigate = useCallback((to: string) => {
    const url = to === "/" ? MFE_BASE : `${MFE_BASE}${to}`;
    if (window.location.pathname + window.location.search === url) return;
    window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  /** Leave this MFE for another route in the shell (e.g. the Complaints Portal). */
  const goToApp = useCallback((url: string) => {
    window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  return { ...location, navigate, goToApp };
}
