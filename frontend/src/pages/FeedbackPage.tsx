import React, { useEffect, useState } from "react";
import { Button, Card, Icon, Input, MText, Select, XStack, YStack } from "@framework-m/ui";
import { directoryService } from "../api/directoryService";
import type { Extension } from "../api/types";
import { StatusMessage } from "../components/StatusMessage";
import { useSession } from "../context/SessionContext";
import { useAsync } from "../hooks/useAsync";

interface FeedbackPageProps {
  /** Extension ID (EXT-00023) when opened from "Suggest a correction". */
  extensionId?: string;
  onLogin: () => void;
}

/** Same multi-line Input trick the Complaints Portal uses (Tamagui v2 `render`). */
const textareaProps = {
  render: "textarea",
  rows: 5,
  height: "auto",
  minHeight: 5 * 21 + 22,
  paddingVertical: 10,
  // lineHeight as a prop leaks onto the DOM <textarea>; keep it in style.
  style: { resize: "vertical" as const, lineHeight: "21px" },
};

/** Directory corrections (wrong name, number moved, add/remove entry). Faults go to the Complaints Portal. */
export const FeedbackPage: React.FC<FeedbackPageProps> = ({ extensionId, onLogin }) => {
  const { user, version } = useSession();
  const types = useAsync(
    () => (user.is_guest ? Promise.resolve([] as string[]) : directoryService.getFeedbackTypes()),
    [version, user.is_guest],
  );
  const target = useAsync(
    () => (extensionId ? directoryService.getExtension(extensionId) : Promise.resolve(undefined as Extension | undefined)),
    [extensionId, version],
  );
  const [feedbackType, setFeedbackType] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [savedId, setSavedId] = useState<string>();

  useEffect(() => {
    if (!feedbackType && types.data?.length) setFeedbackType(types.data[0]);
  }, [types.data, feedbackType]);

  if (user.is_guest) {
    return (
      <Card backgroundColor="$surface" borderColor="$borderColor" borderWidth={1} borderRadius={12} padding={16} maxWidth={640}>
        <YStack gap={12} alignItems="flex-start">
          <MText fontSize={14} color="$color">
            Log in to report a wrong name or number in the directory.
          </MText>
          <Button variant="primary" onPress={onLogin}>
            <MText fontSize={13} fontWeight="600" color="$primaryColor">
              Log in
            </MText>
          </Button>
        </YStack>
      </Card>
    );
  }

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const id = await directoryService.submitFeedback({
        feedback_type: feedbackType,
        message: message.trim(),
        ref_extension: target.data?.id,
        ref_node: target.data?.node,
      });
      setSavedId(id);
      setMessage("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card backgroundColor="$surface" borderColor="$borderColor" borderWidth={1} borderRadius={12} padding={16} maxWidth={640} width="100%">
      <YStack gap={12}>
        <MText fontSize={13} color="$colorMuted">
          For a dead line or noisy phone, use “Report a problem” on the extension instead. That opens a complaint.
        </MText>

        {target.data ? (
          <XStack gap={8} alignItems="center" padding={8} borderRadius={8} backgroundColor="$backgroundSecondary">
            <Icon name="phone" size={14} color="$colorMuted" />
            <MText fontSize={13} color="$color">
              {target.data.title}
              {target.data.extension_no ? ` · ext ${target.data.extension_no}` : ""}
            </MText>
          </XStack>
        ) : null}

        {types.loading && !types.data ? <StatusMessage kind="loading" text="Loading…" /> : null}
        <YStack gap={4}>
          <MText fontSize={12} color="$colorMuted">
            What needs changing?
          </MText>
          <Select
            id="tel-feedback-type"
            value={feedbackType}
            onValueChange={setFeedbackType}
            options={(types.data ?? []).map((name) => ({ value: name, label: name }))}
            placeholder="Choose a type"
          />
        </YStack>
        <YStack gap={4}>
          <MText fontSize={12} color="$colorMuted">
            Details
          </MText>
          <Input
            id="tel-feedback-message"
            value={message}
            onChangeText={setMessage}
            placeholder="e.g. Ext 7161 now belongs to the CSE office, not the HOD."
            {...textareaProps}
          />
        </YStack>

        {error ? (
          <MText fontSize={12} color="$error">
            {error}
          </MText>
        ) : null}
        {savedId ? (
          <XStack gap={8} alignItems="center">
            <Icon name="circle-check" size={14} color="$success" />
            <MText fontSize={13} color="$success">
              Sent as {savedId}. The telephone office will update the directory.
            </MText>
          </XStack>
        ) : null}

        <XStack>
          <Button variant="primary" onPress={submit} loading={busy} disabled={!feedbackType || message.trim().length < 5}>
            <MText fontSize={13} fontWeight="600" color="$primaryColor">
              Send correction
            </MText>
          </Button>
        </XStack>
      </YStack>
    </Card>
  );
};
