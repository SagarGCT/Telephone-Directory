import React from "react";
import { Button, Icon, MText, XStack, YStack } from "@framework-m/ui";
import { X } from "@iitb/kinetic-shell";

/**
 * Own sidebar, same approach as the Complaints Portal MFE
 * (apps/mfe-complaints-portal/src/navigation/ComplaintsSidebar.tsx): a visual
 * twin of the host's PortalSidebar (247px column, 40px rows, 768px drawer
 * breakpoint), so both apps look the same in the shell. The manifest sets
 * `hasOwnSidebar: true` so the host hides its own.
 */

const SIDEBAR_WIDTH = 247;
const ICON_SIZE = 18;

export interface SidebarItem {
  id: string;
  label: string;
  icon: string;
  /** MFE-relative path ("/search"), or a full URL for links that leave the MFE. */
  path: string;
  /** Opens outside this MFE (another shell app or Frappe Desk). */
  external?: "app" | "tab";
}

export interface SidebarSection {
  title?: string;
  items: SidebarItem[];
}

interface TelephoneSidebarProps {
  sections: SidebarSection[];
  activeId: string | null;
  onSelect: (item: SidebarItem) => void;
  /** Mobile drawer state (screens ≤ 768px). */
  isOpen: boolean;
  onClose: () => void;
}

export function TelephoneSidebar({ sections, activeId, onSelect, isOpen, onClose }: TelephoneSidebarProps) {
  const choose = (item: SidebarItem) => {
    onSelect(item);
    onClose();
  };

  const renderLink = (item: SidebarItem) => {
    const active = item.id === activeId;
    const color = active ? "$primaryColor" : "$color";
    return (
      <Button
        key={item.id}
        variant={active ? "primary" : "ghost"}
        backgroundColor={active ? "$primary" : "transparent"}
        borderRadius={8}
        height={40}
        width="100%"
        justifyContent="flex-start"
        paddingLeft={16}
        paddingRight={16}
        onPress={() => choose(item)}
        aria-current={active ? "page" : undefined}
        data-testid={`telephone-sidebar-${item.id}`}
      >
        <XStack alignItems="center" gap={12} width="100%">
          <Icon name={item.icon} size={ICON_SIZE} color={color} />
          <MText fontSize={13} fontWeight={active ? "600" : "500"} color={color} flex={1} numberOfLines={1}>
            {item.label}
          </MText>
          {item.external === "tab" ? (
            <MText fontSize={11} color={active ? "$primaryColor" : "$colorMuted"}>
              ↗
            </MText>
          ) : null}
        </XStack>
      </Button>
    );
  };

  const navItems = (
    <YStack gap={16} width="100%">
      {sections.map((section, index) => (
        <YStack key={section.title ?? index} gap={4} width="100%">
          {section.title ? (
            <MText fontSize={11} fontWeight="600" color="$colorMuted" paddingHorizontal={16} letterSpacing={0.6}>
              {section.title.toUpperCase()}
            </MText>
          ) : null}
          {section.items.map(renderLink)}
        </YStack>
      ))}
    </YStack>
  );

  return (
    <>
      {/* Mobile drawer (≤ 768px), same look as PortalSidebar's */}
      {isOpen && (
        <>
          <YStack
            position="fixed"
            top={0}
            left={0}
            right={0}
            bottom={0}
            backgroundColor="rgba(0,0,0,0.4)"
            style={{ backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }}
            zIndex={998}
            onPress={onClose}
            aria-hidden="true"
          />
          <YStack
            position="fixed"
            top={0}
            left={0}
            bottom={0}
            width="min(320px, 85vw)"
            backgroundColor="$background"
            zIndex={999}
            paddingVertical={24}
            paddingHorizontal={20}
            gap={16}
            overflow="scroll"
            borderRightWidth={1}
            borderRightColor="$borderColor"
            style={{ boxShadow: "4px 0 24px rgba(0, 0, 0, 0.15)" }}
            data-testid="telephone-sidebar-mobile"
          >
            <XStack
              justifyContent="space-between"
              alignItems="center"
              paddingBottom={16}
              borderBottomWidth={1}
              borderBottomColor="$borderColor"
            >
              <MText fontSize={18} fontWeight="700" color="$color">
                Navigation
              </MText>
              <Button
                variant="ghost"
                borderRadius={9999}
                width={34}
                height={34}
                padding={0}
                justifyContent="center"
                alignItems="center"
                onPress={onClose}
                aria-label="Close Navigation"
              >
                <X size={20} color="$color" />
              </Button>
            </XStack>
            {navItems}
          </YStack>
        </>
      )}

      {/* Desktop column (> 768px) */}
      <YStack
        tag="nav"
        width={SIDEBAR_WIDTH}
        minWidth={SIDEBAR_WIDTH}
        maxWidth={SIDEBAR_WIDTH}
        borderRightWidth={1}
        borderRightColor="$borderColor"
        aria-label="Telephone Directory navigation"
        data-testid="telephone-sidebar"
        className="td-desktop-sidebar"
      >
        <YStack paddingVertical={20} paddingHorizontal={12}>
          {navItems}
        </YStack>
      </YStack>
    </>
  );
}
