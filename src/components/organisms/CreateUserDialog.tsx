import { type FC, useState, type ChangeEvent, useEffect } from "react";
import { Button, Input, VStack, Dialog, Field, Text } from "@chakra-ui/react";
import { BaseDialog } from "./BaseDialog";
import { useCreateUser } from "@/hooks/useCreateUser";
import { MAX_PASSWORD_LENGTH, MAX_USERNAME_LENGTH, validateAuthForm } from "@/hooks/useAuthValidation";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export const CreateUserDialog: FC<Props> = ({ isOpen, onClose }) => {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const { createUser, loading } = useCreateUser();

  useEffect(() => {
    if (!isOpen) {
      setName("");
      setPassword("");
    }
  }, [isOpen]);

  const handleNameChange = (e: ChangeEvent<HTMLInputElement>) => setName(e.target.value);
  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value);

  const {trimmedUserName: trimmedName, userNameError: nameError, passwordError, isSubmitDisabled} = validateAuthForm(name, password);

  const handleCreateUser = async () => {
    if (isSubmitDisabled || loading) return;

    const success = await createUser(trimmedName, password);
    if (success) {
      setName("");
      setPassword("");
      onClose();
    }
  };

  return (
    <BaseDialog isOpen={isOpen} onClose={onClose} title="新規ユーザー登録" maxW="md">
      <Dialog.Body pb={4}>
        <VStack gap={4} align="stretch">
          <Field.Root invalid={Boolean(nameError)}>
            <Field.Label>ユーザー名 (15文字以内)</Field.Label>
            <Input
              placeholder="ユーザー名を入力"
              value={name}
              maxLength={MAX_USERNAME_LENGTH}
              aria-invalid={Boolean(nameError)}
              borderColor={nameError ? "red.500" : undefined}
              _focus={{
                borderColor: nameError ? "red.500" : "teal.500",
                boxShadow: "none",
              }}
              _focusVisible={{
                ring: 2,
                ringColor: nameError ? "red.500" : "teal.500",
              }}
              onChange={handleNameChange}
            />
            {nameError && (
              <Text mt={1} fontSize="xs" color="red.500">
                {nameError}
              </Text>
            )}
          </Field.Root>
          <Field.Root invalid={Boolean(passwordError)}>
            <Field.Label>パスワード (8〜20文字以内)</Field.Label>
            <Input
              type="password"
              placeholder="パスワードを入力"
              value={password}
              maxLength={MAX_PASSWORD_LENGTH}
              aria-invalid={Boolean(passwordError)}
              borderColor={passwordError ? "red.500" : undefined}
              _focus={{
                borderColor: passwordError ? "red.500" : "teal.500",
                boxShadow: "none",
              }}
              _focusVisible={{
                ring: 2,
                ringColor: passwordError ? "red.500" : "teal.500",
              }}
              onChange={handlePasswordChange}
            />
            {passwordError && (
              <Text mt={1} fontSize="xs" color="red.500">
                {passwordError}
              </Text>
            )}
          </Field.Root>
        </VStack>
      </Dialog.Body>
      <Dialog.Footer display="flex" justifyContent="flex-end" gap={3} pt={4}>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          キャンセル
        </Button>
        <Button
          colorScheme="teal"
          onClick={handleCreateUser}
          loading={loading}
          disabled={isSubmitDisabled || loading}
        >
          登録
        </Button>
      </Dialog.Footer>
    </BaseDialog>
  );
};