import React, { useEffect, useState } from "react";
import { Button, Card, Icon, Input, MText, XStack, YStack } from "@framework-m/ui";
import { directoryService } from "../api/directoryService";
import type { MyDetails, MyExtension } from "../api/types";
import { StatusMessage } from "../components/StatusMessage";
import { useSession } from "../context/SessionContext";
import { useAsync } from "../hooks/useAsync";

interface MyDetailsPageProps {
  onLogin: () => void;
  /** Opens "Suggest a correction" for this extension (official values, name, number). */
  onRequestChange: (extensionId: string) => void;
}

const cardProps = {
  backgroundColor: "$surface",
  borderColor: "$borderColor",
  borderWidth: 1,
  borderRadius: 12,
  padding: 16,
  width: "100%",
  maxWidth: 720,
} as const;

/**
 * "My details" (legacy personalContactDtls.jsp): the logged-in employee's own
 * extensions. Personal numbers can be changed here; official ones are changed
 * by the telephone office after a correction request. The server enforces both.
 */
export const MyDetailsPage: React.FC<MyDetailsPageProps> = ({ onLogin, onRequestChange }) => {
  const { user, version } = useSession();
  const details = useAsync(
    () => (user.is_guest ? Promise.resolve(undefined as MyDetails | undefined) : directoryService.getMyDetails()),
    [version, user.is_guest],
  );
  const [data, setData] = useState<MyDetails>();
  useEffect(() => setData(details.data), [details.data]);

  if (user.is_guest) {
    return (
      <Card {...cardProps}>
        <YStack gap={12} alignItems="flex-start">
          <MText fontSize={14} color="$color">
            Log in to see and update the contact details of your own extension.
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
  if (details.loading && !data) return <StatusMessage kind="loading" text="Loading your details…" />;
  if (details.error) return <StatusMessage kind="error" text={details.error.message} />;
  if (!data) return null;

  if (!data.extensions.length) {
    return (
      <Card {...cardProps}>
        <YStack gap={8}>
          <MText fontSize={14} fontWeight="600" color="$color">
            No extension is linked to you yet
          </MText>
          <MText fontSize={13} color="$colorMuted">
            Extensions are linked by employee code
            {data.employee_code ? ` (yours: ${data.employee_code})` : ""}. If you have an extension, ask the telephone
            office to set your employee code on it with “Suggest a correction”.
          </MText>
        </YStack>
      </Card>
    );
  }

  return (
    <YStack gap={16} width="100%">
      <MText fontSize={13} color="$colorMuted">
        Personal numbers you add here are never shown in the public directory. To change an official number, your name or
        your extension, use “Request a change”: the telephone office will update it.
      </MText>
      {data.extensions.map((extension) => (
        <ExtensionDetails
          key={extension.id}
          extension={extension}
          personalTypes={data.personal_field_types}
          onRequestChange={onRequestChange}
          onSaved={setData}
        />
      ))}
    </YStack>
  );
};

const ExtensionDetails: React.FC<{
  extension: MyExtension;
  personalTypes: MyDetails["personal_field_types"];
  onRequestChange: (extensionId: string) => void;
  onSaved: (details: MyDetails) => void;
}> = ({ extension, personalTypes, onRequestChange, onSaved }) => {
  const initial = () =>
    Object.fromEntries(
      personalTypes.map((type) => [type.name, extension.values.find((v) => v.field_type === type.name)?.value ?? ""]),
    );
  const [form, setForm] = useState<Record<string, string>>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState<string>();

  // Refresh the inputs when the server sends back new values.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setForm(initial()), [extension.modified]);

  const official = extension.values.filter((value) => !value.editable);
  const dirty = personalTypes.some(
    (type) => (form[type.name] ?? "").trim() !== (extension.values.find((v) => v.field_type === type.name)?.value ?? ""),
  );

  const save = async () => {
    setBusy(true);
    setError(undefined);
    setSaved(undefined);
    try {
      const result = await directoryService.saveMyDetails(extension.id, form);
      onSaved(result.details);
      setSaved(result.changed.length ? "Saved." : "Nothing to change.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card {...cardProps}>
      <YStack gap={14}>
        <XStack justifyContent="space-between" alignItems="flex-start" gap={12} flexWrap="wrap">
          <YStack gap={2} flex={1} minWidth={220}>
            <MText fontSize={15} fontWeight="700" color="$color">
              {extension.title}
            </MText>
            <MText fontSize={12} color="$colorMuted">
              {[extension.extension_no ? `Ext ${extension.extension_no}` : null, extension.node, extension.designation]
                .filter(Boolean)
                .join(" · ")}
            </MText>
          </YStack>
          <Button size="sm" variant="secondary" onPress={() => onRequestChange(extension.id)}>
            <XStack gap={6} alignItems="center">
              <Icon name="square-pen" size={14} color="$color" />
              <MText fontSize={12} color="$color">
                Request a change
              </MText>
            </XStack>
          </Button>
        </XStack>

        <YStack gap={6}>
          <MText fontSize={12} fontWeight="600" color="$colorMuted">
            OFFICIAL (managed by the telephone office)
          </MText>
          {official.length ? (
            official.map((value) => (
              <XStack key={`${value.field_type}-${value.value}`} gap={8} alignItems="center">
                <Icon name="lock" size={12} color="$colorMuted" />
                <MText fontSize={13} color="$colorMuted" width={130}>
                  {value.label}
                </MText>
                <MText fontSize={13} color="$color">
                  {value.value}
                </MText>
              </XStack>
            ))
          ) : (
            <MText fontSize={13} color="$colorMuted">
              None
            </MText>
          )}
        </YStack>

        <YStack gap={8}>
          <MText fontSize={12} fontWeight="600" color="$colorMuted">
            PERSONAL (only you can change these; never shown publicly)
          </MText>
          {personalTypes.map((type) => (
            <YStack key={type.name} gap={4}>
              <MText fontSize={12} color="$colorMuted">
                {type.label}
              </MText>
              <Input
                id={`tel-my-${extension.id}-${type.name}`}
                value={form[type.name] ?? ""}
                onChangeText={(text: string) => setForm((previous) => ({ ...previous, [type.name]: text }))}
                placeholder={type.is_mobile ? "e.g. 98765 43210 (leave empty to remove)" : "Leave empty to remove"}
                inputMode={type.is_mobile ? "tel" : undefined}
              />
            </YStack>
          ))}
        </YStack>

        {error ? (
          <MText fontSize={12} color="$error">
            {error}
          </MText>
        ) : null}
        {saved && !dirty ? (
          <XStack gap={8} alignItems="center">
            <Icon name="circle-check" size={14} color="$success" />
            <MText fontSize={13} color="$success">
              {saved}
            </MText>
          </XStack>
        ) : null}

        <XStack gap={8}>
          <Button variant="primary" onPress={save} loading={busy} disabled={!dirty}>
            <MText fontSize={13} fontWeight="600" color="$primaryColor">
              Save
            </MText>
          </Button>
          <Button variant="ghost" onPress={() => setForm(initial())} disabled={!dirty || busy}>
            <MText fontSize={13} color="$color">
              Undo
            </MText>
          </Button>
        </XStack>
      </YStack>
    </Card>
  );
};
