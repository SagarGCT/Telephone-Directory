import React from "react";
import { Icon, MText, XStack, YStack } from "@framework-m/ui";

/** Loading, empty and error states used by every page. */
export const StatusMessage: React.FC<{ kind: "loading" | "empty" | "error"; text: string }> = ({ kind, text }) => (
  <YStack padding={16} alignItems="center" gap={8}>
    <XStack gap={8} alignItems="center">
      <Icon
        name={kind === "error" ? "circle-alert" : kind === "loading" ? "loader" : "search"}
        size={16}
        color={kind === "error" ? "$error" : "$colorMuted"}
      />
      <MText fontSize={13} color={kind === "error" ? "$error" : "$colorMuted"}>
        {text}
      </MText>
    </XStack>
  </YStack>
);
