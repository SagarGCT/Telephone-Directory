import React from "react";
import { Button, Icon, MText, XStack } from "@framework-m/ui";
import type { Extension } from "../api/types";

interface ExtensionTableProps {
  extensions: Extension[];
  /** Node shown in the page title; entries from sub-sections show their own node. */
  currentNode?: string;
  onReportProblem?: (extension: Extension) => void;
  onSuggestCorrection?: (extension: Extension) => void;
}

// Theme colours as Tamagui CSS variables, so light and dark mode both work.
const border = "1px solid var(--borderColor, #E0E1E6)";
const cell: React.CSSProperties = {
  padding: "10px 12px",
  borderTop: border,
  verticalAlign: "top",
  textAlign: "left",
};
const head: React.CSSProperties = {
  padding: "10px 12px",
  textAlign: "left",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: 0.6,
  textTransform: "uppercase",
  color: "var(--colorMuted, #5F6B76)",
  background: "var(--surfaceElevated, #F3FBF9)",
};

/** Same entries as the cards, one row each: easier to scan and compare. */
export const ExtensionTable: React.FC<ExtensionTableProps> = ({
  extensions,
  currentNode,
  onReportProblem,
  onSuggestCorrection,
}) => {
  const showActions =
    extensions.some((extension) => extension.can_act) &&
    (onReportProblem || onSuggestCorrection);

  return (
    <div
      style={{
        width: "100%",
        overflowX: "auto",
        background: "var(--surface, #FFFFFF)",
        border,
        borderRadius: 12,
      }}
    >
      <table
        data-testid="extension-table"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
          color: "var(--color, #1B1F23)",
        }}
      >
        <thead>
          <tr>
            <th style={{ ...head, width: 70 }}>Ext</th>
            <th style={head}>Entry</th>
            <th style={head}>Section · Type</th>
            <th style={head}>Numbers</th>
            {showActions ? <th style={head}>Actions</th> : null}
          </tr>
        </thead>
        <tbody>
          {extensions.map((extension) => {
            const subtitle = [extension.person_name, extension.designation]
              .filter((part) => part && part !== extension.title)
              .join(" · ");
            const section =
              extension.node !== currentNode
                ? `${extension.node} · ${extension.type}`
                : extension.type;
            return (
              <tr key={extension.id} data-testid="extension-row">
                <td style={cell}>
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "var(--primary, #019487)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {extension.extension_no ?? "–"}
                  </span>
                </td>
                <td style={cell}>
                  <div style={{ fontWeight: 700 }}>{extension.title}</div>
                  {subtitle ? (
                    <div style={{ color: "var(--colorMuted, #5F6B76)" }}>
                      {subtitle}
                    </div>
                  ) : null}
                </td>
                <td style={{ ...cell, color: "var(--colorMuted, #5F6B76)" }}>
                  {section}
                  {extension.employee_code
                    ? ` · ${extension.employee_code}`
                    : ""}
                </td>
                <td style={cell}>
                  {extension.values.map((value) => (
                    <div
                      key={`${value.label}-${value.value}`}
                      style={{ whiteSpace: "nowrap" }}
                    >
                      {/* Only one number on the entry: show it bare. Several: label each one. */}
                      {extension.values.length === 1 ? null : (
                        <span
                          style={{
                            color: "var(--colorMuted, #5F6B76)",
                            fontSize: 12,
                          }}
                        >
                          {value.label}:{" "}
                        </span>
                      )}
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>
                        {value.value}
                      </span>
                    </div>
                  ))}
                </td>
                {showActions ? (
                  <td style={cell}>
                    {extension.can_act ? (
                      <XStack gap={6} flexWrap="wrap">
                        {onReportProblem && extension.extension_no ? (
                          <Button
                            size="sm"
                            variant="default"
                            onPress={() => onReportProblem(extension)}
                          >
                            <XStack gap={6} alignItems="center">
                              <Icon name="circle-alert" size={14} />
                              <MText
                                fontSize={12}
                                fontWeight="600"
                                color="$color"
                              >
                                Report a problem
                              </MText>
                            </XStack>
                          </Button>
                        ) : null}
                        {onSuggestCorrection ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onPress={() => onSuggestCorrection(extension)}
                          >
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
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
