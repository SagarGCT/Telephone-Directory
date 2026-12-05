import React, { useState } from "react";
import { Button, Icon, MText, XStack } from "@framework-m/ui";

export type ViewMode = "cards" | "table";

const STORAGE_KEY = "telephone-directory:view";

/** Cards or table, remembered in the browser so it sticks between visits. */
export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
  const [mode, setMode] = useState<ViewMode>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "table"
        ? "table"
        : "cards";
    } catch {
      return "cards";
    }
  });
  const update = (next: ViewMode) => {
    setMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode or storage blocked: the choice just isn't remembered.
    }
  };
  return [mode, update];
}

export const ViewToggle: React.FC<{
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}> = ({ mode, onChange }) => (
  <XStack
    gap={2}
    padding={2}
    borderRadius={8}
    borderWidth={1}
    borderColor="$borderColor"
    backgroundColor="$surface"
    role="group"
    aria-label="View"
  >
    {(
      [
        ["cards", "layout-grid", "Cards"],
        ["table", "table", "Table"],
      ] as const
    ).map(([value, icon, label]) => (
      <Button
        key={value}
        size="sm"
        variant={mode === value ? "default" : "ghost"}
        onPress={() => onChange(value)}
        aria-pressed={mode === value}
        data-testid={`view-${value}`}
      >
        <XStack gap={6} alignItems="center">
          <Icon name={icon} size={14} />
          <MText
            fontSize={12}
            fontWeight={mode === value ? "700" : "400"}
            color="$color"
          >
            {label}
          </MText>
        </XStack>
      </Button>
    ))}
  </XStack>
);
