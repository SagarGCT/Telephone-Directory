import React from "react";
import { Button, Card, Icon, MText, XStack, YStack } from "@framework-m/ui";
import type { Extension } from "../api/types";

interface ExtensionCardProps {
  extension: Extension;
  /** Opens the Complaints Portal prefilled for this extension. */
  onReportProblem?: (extension: Extension) => void;
  /** Opens the directory-correction form for this extension. */
  onSuggestCorrection?: (extension: Extension) => void;
  showNode?: boolean;
}

const iconFor = (kind: string | null, isMobile: boolean) => {
  if (isMobile || kind === "Mobile") return "smartphone";
  if (kind === "Email") return "mail";
  return "phone";
};

export const ExtensionCard: React.FC<ExtensionCardProps> = ({
  extension,
  onReportProblem,
  onSuggestCorrection,
  showNode = false,
}) => {
  // Skip the designation when it only repeats the title ("Casualty" / "Casualty").
  const subtitle = [extension.person_name, extension.designation]
    .filter((part) => part && part !== extension.title)
    .join(" · ");

  return (
    <Card
      backgroundColor="$surface"
      borderColor="$borderColor"
      borderWidth={1}
      borderRadius={12}
      padding={12}
      gap={12}
      width="100%"
      data-testid="extension-card"
    >
      <XStack justifyContent="space-between" alignItems="flex-start" gap={12}>
        <YStack gap={4} flex={1} minWidth={0}>
          <MText fontSize={15} fontWeight="700" color="$color">
            {extension.title}
          </MText>
          {subtitle ? (
            <MText fontSize={13} color="$colorMuted">
              {subtitle}
            </MText>
          ) : null}
          <MText fontSize={12} color="$colorMuted">
            {showNode ? `${extension.node} · ${extension.type}` : extension.type}
            {extension.employee_code ? ` · ${extension.employee_code}` : ""}
          </MText>
        </YStack>
        {extension.extension_no ? (
          <YStack
            alignItems="center"
            paddingHorizontal={8}
            paddingVertical={4}
            borderRadius={8}
            backgroundColor="$surfaceElevated"
            borderWidth={1}
            borderColor="$borderColor"
          >
            <MText fontSize={10} color="$colorMuted">
              EXT
            </MText>
            <MText fontSize={18} fontWeight="700" color="$primary" style={{ fontVariantNumeric: "tabular-nums" }}>
              {extension.extension_no}
            </MText>
          </YStack>
        ) : null}
      </XStack>

      {extension.values.length > 0 ? (
        <YStack gap={6}>
          {extension.values.map((value) => (
            <XStack key={`${value.label}-${value.value}`} gap={8} alignItems="center">
              <Icon name={iconFor(value.kind, value.is_mobile)} size={14} color="$colorMuted" />
              <MText fontSize={12} color="$colorMuted" width={120} numberOfLines={1}>
                {value.label}
              </MText>
              <MText fontSize={13} color="$color" style={{ fontVariantNumeric: "tabular-nums" }}>
                {value.value}
              </MText>
            </XStack>
          ))}
        </YStack>
      ) : null}

      {onReportProblem || onSuggestCorrection ? (
        <XStack gap={8} flexWrap="wrap">
          {onReportProblem && extension.extension_no ? (
            <Button size="sm" variant="default" onPress={() => onReportProblem(extension)}>
              <XStack gap={6} alignItems="center">
                <Icon name="circle-alert" size={14} />
                <MText fontSize={12} fontWeight="600" color="$color">
                  Report a problem
                </MText>
              </XStack>
            </Button>
          ) : null}
          {onSuggestCorrection ? (
            <Button size="sm" variant="ghost" onPress={() => onSuggestCorrection(extension)}>
              <XStack gap={6} alignItems="center">
                <Icon name="square-pen" size={14} />
                <MText fontSize={12} color="$color">
                  Suggest a correction
                </MText>
              </XStack>
            </Button>
          ) : null}
        </XStack>
      ) : null}
    </Card>
  );
};
