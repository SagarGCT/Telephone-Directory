import React, { useMemo, useState } from "react";
import { Icon, MText, XStack, YStack } from "@framework-m/ui";
import type { DirectoryNode } from "../api/types";

interface DirectoryTreeProps {
  nodes: DirectoryNode[];
  selected?: string;
  onSelect: (node: DirectoryNode) => void;
}

/** Path from the root to `id`, so the selected node's ancestors start expanded. */
function ancestors(nodes: DirectoryNode[], id?: string): string[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const path: string[] = [];
  let current = id ? byId.get(id) : undefined;
  while (current?.parent) {
    path.push(current.parent);
    current = byId.get(current.parent);
  }
  return path;
}

/** Department tree (legacy left-hand frame menu). Nodes come pre-sorted from the API. */
export const DirectoryTree: React.FC<DirectoryTreeProps> = ({ nodes, selected, onSelect }) => {
  const children = useMemo(() => {
    const map = new Map<string | null, DirectoryNode[]>();
    for (const node of nodes) {
      const key = node.parent ?? null;
      map.set(key, [...(map.get(key) ?? []), node]);
    }
    return map;
  }, [nodes]);

  const roots = useMemo(() => {
    const ids = new Set(nodes.map((node) => node.id));
    return nodes.filter((node) => !node.parent || !ids.has(node.parent));
  }, [nodes]);

  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set([...roots.map((node) => node.id), ...ancestors(nodes, selected)]),
  );

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderNode = (node: DirectoryNode, depth: number): React.ReactNode => {
    const kids = children.get(node.id) ?? [];
    const isOpen = expanded.has(node.id);
    const isSelected = node.id === selected;
    return (
      <YStack key={node.id}>
        <XStack
          alignItems="center"
          gap={6}
          paddingVertical={6}
          paddingRight={8}
          paddingLeft={8 + depth * 14}
          borderRadius={8}
          cursor="pointer"
          backgroundColor={isSelected ? "$backgroundActive" : "transparent"}
          hoverStyle={{ backgroundColor: "$backgroundHover" }}
          onPress={() => {
            onSelect(node);
            if (kids.length && !isOpen) toggle(node.id);
          }}
          role="treeitem"
          aria-selected={isSelected}
          aria-expanded={kids.length ? isOpen : undefined}
        >
          {kids.length ? (
            <XStack
              onPress={(event: any) => {
                event?.stopPropagation?.();
                toggle(node.id);
              }}
              aria-label={isOpen ? `Collapse ${node.title}` : `Expand ${node.title}`}
            >
              <Icon name={isOpen ? "chevron-down" : "chevron-right"} size={14} color="$colorMuted" />
            </XStack>
          ) : (
            <XStack width={14} />
          )}
          <MText
            fontSize={13}
            color={isSelected ? "$primary" : "$color"}
            fontWeight={isSelected || depth === 0 ? "600" : "400"}
            numberOfLines={2}
            flex={1}
          >
            {node.title}
          </MText>
        </XStack>
        {isOpen ? kids.map((kid) => renderNode(kid, depth + 1)) : null}
      </YStack>
    );
  };

  return (
    <YStack role="tree" gap={2}>
      {roots.map((node) => renderNode(node, 0))}
    </YStack>
  );
};
