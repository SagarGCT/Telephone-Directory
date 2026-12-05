import React, { useMemo } from "react";
import { Button, Card, Icon, MText, XStack, YStack } from "@framework-m/ui";
import { directoryService } from "../api/directoryService";
import type { DirectoryNode, Extension } from "../api/types";
import { DirectoryTree } from "../components/DirectoryTree";
import { ExtensionCard } from "../components/ExtensionCard";
import { ExtensionTable } from "../components/ExtensionTable";
import { ViewToggle, useViewMode } from "../components/ViewToggle";
import { StatusMessage } from "../components/StatusMessage";
import { useSession } from "../context/SessionContext";
import { useAsync } from "../hooks/useAsync";

interface DirectoryPageProps {
  selectedNode?: string;
  onSelectNode: (node: string) => void;
  onReportProblem: (extension: Extension) => void;
  onSuggestCorrection: (extension: Extension) => void;
}

/** Tree on the left, the selected department's extensions on the right. */
export const DirectoryPage: React.FC<DirectoryPageProps> = ({
  selectedNode,
  onSelectNode,
  onReportProblem,
  onSuggestCorrection,
}) => {
  const { user, version } = useSession();
  const tree = useAsync(() => directoryService.getTree(), [version]);
  const [view, setView] = useViewMode();

  // Default to the first group under the root (Emergency & Essential Services)
  // so the page opens with the most-used numbers.
  const nodeId = useMemo(() => {
    if (selectedNode) return selectedNode;
    const nodes = tree.data ?? [];
    return (
      nodes.find((node: DirectoryNode) => node.parent && node.is_group)?.id ??
      nodes[0]?.id
    );
  }, [selectedNode, tree.data]);

  const extensions = useAsync(
    () =>
      nodeId
        ? directoryService.getExtensions(nodeId)
        : Promise.resolve([] as Extension[]),
    [nodeId, version],
  );

  const node = tree.data?.find((item) => item.id === nodeId);

  return (
    <XStack gap={16} flexWrap="wrap" alignItems="flex-start" width="100%">
      <Card
        backgroundColor="$surface"
        borderColor="$borderColor"
        borderWidth={1}
        borderRadius={12}
        padding={8}
        flexGrow={1}
        flexBasis={260}
        maxWidth={340}
        minWidth={240}
      >
        <MText
          fontSize={11}
          fontWeight="600"
          color="$colorMuted"
          padding={8}
          letterSpacing={0.6}
        >
          DEPARTMENTS
        </MText>
        {tree.loading && !tree.data ? (
          <StatusMessage kind="loading" text="Loading departments…" />
        ) : null}
        {tree.error ? (
          <StatusMessage kind="error" text={tree.error.message} />
        ) : null}
        {tree.data ? (
          <DirectoryTree
            nodes={tree.data}
            selected={nodeId}
            onSelect={(item) => onSelectNode(item.id)}
          />
        ) : null}
      </Card>

      <YStack gap={12} flexGrow={3} flexBasis={420} minWidth={0}>
        <XStack
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={8}
        >
          <YStack gap={4}>
            <MText fontSize={18} fontWeight="700" color="$color">
              {node?.title ?? "Directory"}
            </MText>
            <MText fontSize={12} color="$colorMuted">
              {extensions.data
                ? `${extensions.data.length} entries, including sub-sections`
                : " "}
            </MText>
          </YStack>
          <XStack gap={8} alignItems="center" flexWrap="wrap">
            <ViewToggle mode={view} onChange={setView} />
            {!user.is_guest && nodeId ? (
              <XStack gap={8}>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    window.open(directoryService.csvUrl(nodeId), "_self")
                  }
                >
                  <XStack gap={6} alignItems="center">
                    <Icon name="download" size={14} />
                    <MText fontSize={12} color="$color">
                      CSV
                    </MText>
                  </XStack>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    window.open(directoryService.pdfUrl(nodeId), "_blank")
                  }
                >
                  <XStack gap={6} alignItems="center">
                    <Icon name="file-text" size={14} />
                    <MText fontSize={12} color="$color">
                      PDF
                    </MText>
                  </XStack>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    window.open(directoryService.docxUrl(nodeId), "_self")
                  }
                >
                  <XStack gap={6} alignItems="center">
                    <Icon name="file-type" size={14} />
                    <MText fontSize={12} color="$color">
                      Word
                    </MText>
                  </XStack>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    window.open(directoryService.xlsxUrl(nodeId), "_self")
                  }
                >
                  <XStack gap={6} alignItems="center">
                    <Icon name="file-spreadsheet" size={14} />
                    <MText fontSize={12} color="$color">
                      Excel
                    </MText>
                  </XStack>
                </Button>
              </XStack>
            ) : null}
          </XStack>
        </XStack>

        {node?.custom_url ? (
          <MText fontSize={13} color="$primary">
            This section has its own page: {node.custom_url}
          </MText>
        ) : null}

        {extensions.loading && !extensions.data ? (
          <StatusMessage kind="loading" text="Loading extensions…" />
        ) : null}
        {extensions.error ? (
          <StatusMessage kind="error" text={extensions.error.message} />
        ) : null}
        {extensions.data && extensions.data.length === 0 ? (
          <StatusMessage
            kind="empty"
            text="No public entries here. Log in to see staff extensions."
          />
        ) : null}

        {view === "table" && extensions.data && extensions.data.length > 0 ? (
          <ExtensionTable
            extensions={extensions.data}
            currentNode={nodeId}
            onReportProblem={onReportProblem}
            onSuggestCorrection={onSuggestCorrection}
          />
        ) : null}

        {view === "cards" ? (
          <XStack gap={12} flexWrap="wrap">
            {extensions.data?.map((extension) => (
              <YStack
                key={extension.id}
                flexGrow={1}
                flexBasis={300}
                minWidth={0}
                maxWidth="100%"
              >
                <ExtensionCard
                  extension={extension}
                  showNode={extension.node !== nodeId}
                  onReportProblem={
                    extension.can_act ? onReportProblem : undefined
                  }
                  onSuggestCorrection={
                    extension.can_act ? onSuggestCorrection : undefined
                  }
                />
              </YStack>
            ))}
          </XStack>
        ) : null}
      </YStack>
    </XStack>
  );
};
