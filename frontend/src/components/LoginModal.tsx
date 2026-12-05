import React, { useState } from "react";
import { Button, Input, MText, Modal, YStack } from "@framework-m/ui";
import { useSession } from "../context/SessionContext";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Frappe username/password login for the demo. In production the gateway's
 * SSO (Vouch) would log the user in instead and this modal is not shown.
 */
export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { login } = useSession();
  const [usr, setUsr] = useState("");
  const [pwd, setPwd] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await login(usr.trim(), pwd);
      setPwd("");
      onClose();
    } catch (err) {
      setError((err as Error).message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Log in to see official mobiles"
      size="sm"
      footer={
        <Button variant="primary" onPress={submit} loading={busy} disabled={!usr || !pwd}>
          <MText fontSize={13} fontWeight="600" color="$primaryColor">
            Log in
          </MText>
        </Button>
      }
    >
      <YStack gap={12}>
        <YStack gap={4}>
          <MText fontSize={12} color="$colorMuted">
            Email
          </MText>
          <Input
            id="tel-login-user"
            value={usr}
            onChangeText={setUsr}
            placeholder="employee@iitb.ac.in"
            autoComplete="username"
            autoFocus
          />
        </YStack>
        <YStack gap={4}>
          <MText fontSize={12} color="$colorMuted">
            Password
          </MText>
          <Input
            id="tel-login-password"
            value={pwd}
            onChangeText={setPwd}
            type="password"
            autoComplete="current-password"
            onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => event.key === "Enter" && usr && pwd && submit()}
          />
        </YStack>
        {error ? (
          <MText fontSize={12} color="$error">
            {error}
          </MText>
        ) : null}
      </YStack>
    </Modal>
  );
};
