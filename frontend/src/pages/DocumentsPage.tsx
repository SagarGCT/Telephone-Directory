import React from "react";
import { Button, Card, Icon, MText, XStack, YStack } from "@framework-m/ui";
import { directoryService } from "../api/directoryService";
import { StatusMessage } from "../components/StatusMessage";
import { useSession } from "../context/SessionContext";
import { useAsync } from "../hooks/useAsync";

/** Dialling guides and circulars (legacy IITPHONEDOCS + showPDF.jsp). */
export const DocumentsPage: React.FC = () => {
  const { user, version } = useSession();
  const documents = useAsync(() => directoryService.listDocuments(), [version]);

  return (
    <YStack gap={12} width="100%" maxWidth={760}>
      {documents.loading && !documents.data ? <StatusMessage kind="loading" text="Loading documents…" /> : null}
      {documents.error ? <StatusMessage kind="error" text={documents.error.message} /> : null}
      {documents.data?.length === 0 ? <StatusMessage kind="empty" text="No documents yet." /> : null}
      {documents.data?.map((doc) => (
        <Card
          key={doc.title}
          backgroundColor="$surface"
          borderColor="$borderColor"
          borderWidth={1}
          borderRadius={12}
          padding={12}
        >
          <XStack gap={12} alignItems="center" justifyContent="space-between" flexWrap="wrap">
            <XStack gap={12} alignItems="center" flex={1} minWidth={0}>
              <Icon name="file-text" size={20} color="$primary" />
              <YStack gap={4} flex={1} minWidth={0}>
                <MText fontSize={14} fontWeight="600" color="$color">
                  {doc.title}
                </MText>
                {doc.description ? (
                  <MText fontSize={12} color="$colorMuted">
                    {doc.description}
                  </MText>
                ) : null}
                {!doc.is_public ? (
                  <MText fontSize={11} color="$warning">
                    Staff only
                  </MText>
                ) : null}
              </YStack>
            </XStack>
            <Button size="sm" variant="default" onPress={() => window.open(directoryService.documentUrl(doc.title), "_blank")}>
              <XStack gap={6} alignItems="center">
                <Icon name="external-link" size={14} />
                <MText fontSize={12} color="$color">
                  Open
                </MText>
              </XStack>
            </Button>
          </XStack>
        </Card>
      ))}
      {user.is_guest ? (
        <MText fontSize={12} color="$colorMuted">
          Log in to see staff-only documents.
        </MText>
      ) : null}
    </YStack>
  );
};
