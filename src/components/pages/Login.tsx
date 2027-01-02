import { Box, chakra, Container, Heading, Input, Link, Stack, Text } from "@chakra-ui/react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../atoms/Button";
import { useAuth } from "../../hooks/useAuth";
import { CreateUserDialog } from "../organisms/CreateUserDialog";
import { MAX_PASSWORD_LENGTH, MAX_USERNAME_LENGTH, validateAuthForm } from "@/hooks/useAuthValidation";

export const Login = () => {
  // 入力されたユーザー名とパスワードの状態管理
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  // 新規登録ダイアログの開閉ステート
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  // 認証ロジック（login関数、通信中フラグloading）の取得
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const { trimmedUserName, userNameError, passwordError, isSubmitDisabled } = validateAuthForm(userName, password);

  // フォーム送信時の処理
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); // ページの再読み込みを防ぐ

    // ボタンが無効な状態、またはすでにローディング中であれば何もしない
    if (isSubmitDisabled || loading) return;

    // 認証フックを呼び出し、ユーザー名とパスワードの結果を受け取る
    const success = await login(trimmedUserName, password);
    // 認証に失敗した場合は中断
    if (!success) return;

    // 認証成功時のみ、ローカルストレージにログイン状態を保存し、Todo画面へ強制置換で遷移
    localStorage.setItem("isLoggedIn", "true");
    navigate("/todo", { replace: true });
  };

  return (
    <Box minH="100vh" bg="bg.subtle" display="flex" alignItems="center" justifyContent="center">
      <Container maxW="md" bg="bg.panel" p={8} rounded="lg" shadow="md" border="1px solid" borderColor="border.subtle">
        <Stack as="form" gap={6} onSubmit={handleSubmit}>
          <Heading size="lg" textAlign="center" color="fg">
            ログイン
          </Heading>

          <Stack gap={4}>
            <Box>
              <chakra.label htmlFor="userName" fontSize="sm" fontWeight="bold" mb={1} color="fg" display="block">
                ユーザー名 (15文字以内)
              </chakra.label>
              <Input
                id="userName"
                value={userName}
                maxLength={MAX_USERNAME_LENGTH}
                placeholder="ユーザー名を入力"
                aria-invalid={Boolean(userNameError)}
                borderColor={userNameError ? "red.500" : undefined}
                _focus={{
                  borderColor: userNameError ? "red.500" : "teal.500",
                  boxShadow: "none",
                }}
                _focusVisible={{
                  ring: 2,
                  ringColor: userNameError ? "red.500" : "teal.500",
                }}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setUserName(e.target.value)}
              />
              {userNameError && (
                <Text mt={1} fontSize="xs" color="red.500">
                  {userNameError}
                </Text>
              )}
            </Box>

            <Box>
              <chakra.label htmlFor="password" fontSize="sm" fontWeight="bold" mb={1} color="fg" display="block">
                パスワード (8〜20文字以内)
              </chakra.label>
              <Input
                id="password"
                type="password"
                value={password}
                maxLength={MAX_PASSWORD_LENGTH}
                placeholder="パスワードを入力"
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
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              />
              {passwordError && (
                <Text mt={1} fontSize="xs" color="red.500">
                  {passwordError}
                </Text>
              )}
            </Box>
          </Stack>

          <Button
            type="submit"
            colorPalette="teal"
            w="full"
            disabled={isSubmitDisabled || loading}
            loading={loading}
          >
            ログイン
          </Button>
          <Link
              fontSize="sm"
              color="teal.600"
              cursor="pointer"
              onClick={() => setIsCreateUserOpen(true)}
              _hover={{ textDecoration: "underline" }}
            >
              新規アカウント登録はこちら
            </Link>
        </Stack>
      </Container>
      <CreateUserDialog
        isOpen={isCreateUserOpen}
        onClose={() => setIsCreateUserOpen(false)}
      />
    </Box>
  );
};