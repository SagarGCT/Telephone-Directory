import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Icon,
  Input,
  MText,
  XStack,
  YStack,
} from "@framework-m/ui";
import { directoryService } from "../api/directoryService";
import type { Extension, Suggestion } from "../api/types";
import { ExtensionCard } from "../components/ExtensionCard";
import { ExtensionTable } from "../components/ExtensionTable";
import { ViewToggle, useViewMode } from "../components/ViewToggle";
import { StatusMessage } from "../components/StatusMessage";
import { useSession } from "../context/SessionContext";

/** Same rule as the backend (and the legacy JSP): 3+ letters, digits, space . _ - */
const VALID = /^[A-Za-z0-9 ._-]{3,}$/;

interface SearchPageProps {
  initialQuery: string;
  onQueryChange: (q: string) => void;
  onReportProblem: (extension: Extension) => void;
  onSuggestCorrection: (extension: Extension) => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  initialQuery,
  onQueryChange,
  onReportProblem,
  onSuggestCorrection,
}) => {
  const { user, version } = useSession();
  const [text, setText] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [results, setResults] = useState<Extension[]>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [view, setView] = useViewMode();

  // Autocomplete, debounced.
  useEffect(() => {
    const term = text.trim();
    if (!VALID.test(term) || term === initialQuery) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      directoryService
        .suggest(term)
        .then(setSuggestions)
        .catch(() => setSuggestions([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [text, initialQuery]);

  // Run the search whenever the URL query changes (or the user logs in/out).
  useEffect(() => {
    const q = initialQuery.trim();
    setText(initialQuery);
    setSuggestions([]);
    if (!q) {
      setResults(undefined);
      return;
    }
    setLoading(true);
    setError(undefined);
    directoryService
      .search(q)
      .then(setResults)
      .catch((err: Error) => {
        setResults(undefined);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [initialQuery, version]);

  const submit = (value = text) => {
    const q = value.trim();
    if (!VALID.test(q)) {
      setError(
        "Type at least 3 letters or digits (space . _ - are also allowed).",
      );
      return;
    }
    onQueryChange(q);
  };

  return (
    <YStack gap={16} width="100%">
      <YStack gap={8} maxWidth={640} width="100%" position="relative">
        <XStack gap={8} alignItems="center">
          <YStack flex={1}>
            <Input
              id="tel-search"
              value={text}
              onChangeText={setText}
              placeholder="Name, department, designation or extension number"
              autoFocus
              onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) =>
                event.key === "Enter" && submit()
              }
            />
          </YStack>
          <Button variant="primary" onPress={() => submit()}>
            <XStack gap={6} alignItems="center">
              <Icon name="search" size={14} color="$primaryColor" />
              <MText fontSize={13} fontWeight="600" color="$primaryColor">
                Search
              </MText>
            </XStack>
          </Button>
        </XStack>
        {suggestions.length > 0 ? (
          <Card
            backgroundColor="$surface"
            borderColor="$borderColor"
            borderWidth={1}
            borderRadius={10}
            padding={4}
            role="listbox"
          >
            {suggestions.map((suggestion) => (
              <XStack
                key={`${suggestion.value}-${suggestion.label}`}
                padding={8}
                borderRadius={8}
                cursor="pointer"
                hoverStyle={{ backgroundColor: "$backgroundHover" }}
                onPress={() => submit(suggestion.value)}
                role="option"
              >
                <MText fontSize={13} color="$color">
                  {suggestion.label}
                </MText>
              </XStack>
            ))}
          </Card>
        ) : null}
        {user.is_guest ? (
          <MText fontSize={12} color="$colorMuted">
            You are seeing public numbers only. Log in to see staff extensions
            and official mobiles.
          </MText>
        ) : null}
      </YStack>

      {loading ? <StatusMessage kind="loading" text="Searching…" /> : null}
      {error ? <StatusMessage kind="error" text={error} /> : null}
      {results && results.length === 0 ? (
        <StatusMessage
          kind="empty"
          text={`Nothing found for "${initialQuery}".`}
        />
      ) : null}
      {results && results.length > 0 ? (
        <XStack
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={8}
        >
          <MText fontSize={12} color="$colorMuted">
            {results.length === 100
              ? "Showing the first 100 matches"
              : `${results.length} matches`}
          </MText>
          <ViewToggle mode={view} onChange={setView} />
        </XStack>
      ) : null}

      {view === "table" && results && results.length > 0 ? (
        <ExtensionTable
          extensions={results}
          onReportProblem={onReportProblem}
          onSuggestCorrection={onSuggestCorrection}
        />
      ) : null}

      {view === "cards" ? (
        <XStack gap={12} flexWrap="wrap">
          {results?.map((extension) => (
            <YStack
              key={extension.id}
              flexGrow={1}
              flexBasis={300}
              minWidth={0}
              maxWidth="100%"
            >
              <ExtensionCard
                extension={extension}
                showNode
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
  );
};
