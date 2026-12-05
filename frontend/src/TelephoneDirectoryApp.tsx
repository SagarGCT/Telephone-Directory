import React, { useCallback, useMemo, useState } from "react";
import { Button, Icon, MText, XStack, YStack } from "@framework-m/ui";
import { Menu } from "@iitb/kinetic-shell";
import type { Extension } from "./api/types";
import { LoginModal } from "./components/LoginModal";
import { AUTH_MODE, SessionProvider, redirectToSsoLogin, useSession } from "./context/SessionContext";
import { useMfeRoute } from "./hooks/useMfeRoute";
import { TelephoneSidebar, type SidebarItem, type SidebarSection } from "./navigation/TelephoneSidebar";
import { DirectoryPage } from "./pages/DirectoryPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { FeedbackPage } from "./pages/FeedbackPage";
import { MyDetailsPage } from "./pages/MyDetailsPage";
import { SearchPage } from "./pages/SearchPage";

const config: Record<string, string | undefined> =
  (typeof window !== "undefined" && (window as any).__FRAMEWORK_CONFIG__) || {};

/** Where "Report a problem" sends the user: the Complaints Portal MFE's register page. */
const COMPLAINTS_REGISTER_PATH = config.complaintsRegisterPath || "/complaints-portal/complaint/raise";

/** Frappe Desk workspace for directory admins (opens in a new tab). */
const DESK_URL = config.telephoneDeskUrl || "http://telephone.localhost:8000/desk/telephone-directory";

const ADMIN_ROLES = ["Telephone Admin", "Department Manager", "System Manager"];

interface TelephoneDirectoryAppProps {
  /** Passed by the host shell; changes when the host changes the URL. */
  initialSection?: string;
}

const PortalShell: React.FC<TelephoneDirectoryAppProps> = ({ initialSection }) => {
  const { path, params, navigate, goToApp } = useMfeRoute(initialSection);
  const { user, ready, logout } = useSession();
  const [loginOpen, setLoginOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const openLogin = useCallback(() => (AUTH_MODE === "sso" ? redirectToSsoLogin() : setLoginOpen(true)), []);

  const complaintUrl = useCallback((extension?: Extension) => {
    const query = new URLSearchParams({ source: "telephone" });
    if (extension?.extension_no) query.set("extn", extension.extension_no);
    if (extension) query.set("extnId", extension.id);
    return `${COMPLAINTS_REGISTER_PATH}?${query.toString()}`;
  }, []);

  const reportProblem = useCallback((extension: Extension) => goToApp(complaintUrl(extension)), [goToApp, complaintUrl]);

  const suggestCorrection = useCallback(
    (extension: Extension) => navigate(`/feedback?extension=${encodeURIComponent(extension.id)}`),
    [navigate],
  );

  const isAdmin = user.roles.some((role) => ADMIN_ROLES.includes(role));

  const sections = useMemo<SidebarSection[]>(() => {
    const list: SidebarSection[] = [
      {
        items: [
          { id: "directory", label: "Directory", icon: "git-branch", path: "/" },
          { id: "search", label: "Search", icon: "search", path: "/search" },
          { id: "documents", label: "Documents", icon: "file-text", path: "/documents" },
        ],
      },
      // Guests get no "Me" or "Help" section: both need a login.
      ...(user.is_guest
        ? []
        : ([
            {
              title: "Me",
              items: [{ id: "my-details", label: "My details", icon: "user", path: "/my-details" }],
            },
            {
              title: "Help",
              items: [
                { id: "feedback", label: "Suggest a correction", icon: "square-pen", path: "/feedback" },
                { id: "fault", label: "Report a phone fault", icon: "circle-alert", path: complaintUrl(), external: "app" },
              ],
            },
          ] satisfies SidebarSection[])),
    ];
    if (isAdmin) {
      list.push({
        title: "Admin",
        items: [{ id: "desk", label: "Manage directory", icon: "settings", path: DESK_URL, external: "tab" }],
      });
    }
    return list;
  }, [isAdmin, complaintUrl, user.is_guest]);

  // Guests have no feedback or My details page: those paths show the directory instead.
  // No redirect, so a logged-in user whose session is still loading still lands on the page.
  const route = user.is_guest && (path === "/feedback" || path === "/my-details") ? "/" : path;

  const activeId =
    (
      {
        "/": "directory",
        "/search": "search",
        "/documents": "documents",
        "/feedback": "feedback",
        "/my-details": "my-details",
      } as Record<string, string>
    )[route] ?? "directory";
  const activeLabel = sections.flatMap((section) => section.items).find((item) => item.id === activeId)?.label;

  const onSelect = useCallback(
    (item: SidebarItem) => {
      if (item.external === "tab") window.open(item.path, "_blank", "noopener,noreferrer");
      else if (item.external === "app") goToApp(item.path);
      else navigate(item.path);
    },
    [goToApp, navigate],
  );

  let page: React.ReactNode;
  if (route === "/search") {
    page = (
      <SearchPage
        initialQuery={params.get("q") ?? ""}
        onQueryChange={(q) => navigate(`/search?q=${encodeURIComponent(q)}`)}
        onReportProblem={reportProblem}
        onSuggestCorrection={suggestCorrection}
      />
    );
  } else if (route === "/documents") {
    page = <DocumentsPage />;
  } else if (route === "/my-details") {
    page = <MyDetailsPage onLogin={openLogin} onRequestChange={(id) => navigate(`/feedback?extension=${encodeURIComponent(id)}`)} />;
  } else if (route === "/feedback") {
    page = <FeedbackPage extensionId={params.get("extension") ?? undefined} onLogin={openLogin} />;
  } else {
    page = (
      <DirectoryPage
        selectedNode={params.get("node") ?? undefined}
        onSelectNode={(node) => navigate(`/?node=${encodeURIComponent(node)}`)}
        onReportProblem={reportProblem}
        onSuggestCorrection={suggestCorrection}
      />
    );
  }

  return (
    <XStack width="100%" flex={1} alignItems="stretch" className="td-shell" data-testid="mfe-telephone-directory-app">
      {/* Same layout rules as the Complaints Portal MFE: on desktop the sidebar
          stays put and only the content column scrolls; on mobile the menu is a drawer. */}
      <style>{`
        .td-shell, .td-content { position: relative; }
        @media (max-width: 768px) { .td-desktop-sidebar { display: none !important; } }
        @media (min-width: 769px) {
          .td-mobile-bar { display: none !important; }
          .td-shell { height: calc(100dvh - 81px); overflow: hidden; }
          .td-desktop-sidebar { overflow-y: auto; }
          .td-content { overflow-y: auto; }
        }
      `}</style>

      <TelephoneSidebar
        sections={sections}
        activeId={activeId}
        onSelect={onSelect}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Same content padding the host gives apps without their own sidebar. */}
      <YStack
        flex={1}
        minWidth={0}
        className="td-content"
        paddingTop={24}
        paddingHorizontal={28}
        paddingBottom={48}
        gap={16}
        $sm={{ paddingTop: 12, paddingHorizontal: 16 }}
      >
        {/* Mobile only: the host's hamburger can't open this app's sidebar. */}
        <XStack className="td-mobile-bar" alignItems="center" gap={12}>
          <Button
            variant="ghost"
            borderRadius={8}
            height={40}
            paddingHorizontal={12}
            onPress={() => setDrawerOpen(true)}
            aria-label="Open navigation"
            data-testid="telephone-sidebar-toggle"
          >
            <XStack alignItems="center" gap={8}>
              <Menu size={20} color="$color" />
              <MText fontSize={13} fontWeight="600" color="$color">
                Menu
              </MText>
            </XStack>
          </Button>
          <MText fontSize={15} fontWeight="700" color="$color" flex={1} numberOfLines={1}>
            {activeLabel ?? "Telephone Directory"}
          </MText>
        </XStack>

        <XStack justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={12}>
          <YStack gap={4}>
            <MText fontSize={20} fontWeight="bold" color="$color">
              {activeId === "directory" ? "Telephone Directory" : activeLabel}
            </MText>
            <MText fontSize={13} color="$colorMuted">
              IIT Bombay extensions, departments and dialling guides
            </MText>
          </YStack>
          {ready ? (
            user.is_guest ? (
              <Button size="sm" variant="primary" onPress={openLogin}>
                <XStack gap={6} alignItems="center">
                  <Icon name="lock" size={14} color="$primaryColor" />
                  <MText fontSize={13} fontWeight="600" color="$primaryColor">
                    Log in
                  </MText>
                </XStack>
              </Button>
            ) : (
              <XStack gap={8} alignItems="center" flexWrap="wrap">
                <Icon name="user" size={14} color="$colorMuted" />
                <MText fontSize={13} color="$color">
                  {user.full_name ?? user.user}
                </MText>
                {user.roles.length ? (
                  <MText fontSize={11} color="$colorMuted">
                    ({user.roles.join(", ")})
                  </MText>
                ) : null}
                <Button size="sm" variant="ghost" onPress={() => logout()}>
                  <MText fontSize={12} color="$color">
                    Log out
                  </MText>
                </Button>
              </XStack>
            )
          ) : null}
        </XStack>

        {page}
      </YStack>

      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />
    </XStack>
  );
};

export const TelephoneDirectoryApp: React.FC<TelephoneDirectoryAppProps> = (props) => (
  <SessionProvider>
    <PortalShell {...props} />
  </SessionProvider>
);

export default TelephoneDirectoryApp;
