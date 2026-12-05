import React, { useState } from "react";
import { Button, Card, Icon, Input, MText, XStack, YStack } from "@framework-m/ui";

const open = (url: string) => {
  window.history.pushState(null, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

/** "Today" hub card: quick extension search that opens the full directory. */
export const TelephoneDirectoryCard: React.FC = () => {
  const [q, setQ] = useState("");
  const search = () => {
    const term = q.trim();
    open(term.length >= 3 ? `/telephone-directory/search?q=${encodeURIComponent(term)}` : "/telephone-directory/search");
  };

  return (
    <Card
      backgroundColor="$surface"
      borderColor="$borderColor"
      borderWidth={1}
      borderRadius={14}
      padding={16}
      width="100%"
      gap={12}
    >
      <XStack alignItems="center" gap={12}>
        <YStack
          width={32}
          height={32}
          borderRadius={8}
          backgroundColor="$backgroundSecondary"
          borderWidth={1}
          borderColor="$borderColor"
          alignItems="center"
          justifyContent="center"
        >
          <Icon name="phone" size={18} color="$primary" />
        </YStack>
        <YStack gap={4} flex={1}>
          <MText fontSize={16} fontWeight="700" color="$color">
            Telephone Directory
          </MText>
          <MText fontSize={12} color="$colorMuted">
            Find an extension by name, department or number
          </MText>
        </YStack>
      </XStack>
      <XStack gap={8} alignItems="center">
        <YStack flex={1}>
          <Input
            id="tel-card-search"
            size="sm"
            value={q}
            onChangeText={setQ}
            placeholder="e.g. hospital, 7161"
            onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => event.key === "Enter" && search()}
          />
        </YStack>
        <Button size="sm" variant="primary" onPress={search} aria-label="Search the directory">
          <Icon name="search" size={14} color="$primaryColor" />
        </Button>
      </XStack>
      <XStack gap={8} flexWrap="wrap">
        <Button
          size="sm"
          variant="ghost"
          onPress={() => open(`/telephone-directory?node=${encodeURIComponent("Emergency & Essential Services")}`)}
        >
          <MText fontSize={12} color="$color">
            Emergency numbers
          </MText>
        </Button>
        <Button size="sm" variant="ghost" onPress={() => open("/telephone-directory")}>
          <MText fontSize={12} color="$color">
            Browse departments
          </MText>
        </Button>
      </XStack>
    </Card>
  );
};
