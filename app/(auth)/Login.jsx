import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppLogo } from "../../components/auth/AuthBrand";
import {
  AuthScreen,
  FormError,
  FormNotice,
  PrimaryButton,
  useAuthTextStyles,
} from "../../components/auth/AuthUi";
import Input from "../../components/ui/input/input";
import { useAuth } from "../../context/authContext";
import { utilityStyles } from "../../styles/utility";
import { t } from "../../i18n/t";

function LoginScreen() {
  const router = useRouter();
  const text = useAuthTextStyles();
  const { handleLogin, loading, authError, clearAuthError, loginNotice, clearLoginNotice, inactiveAccount } =
    useAuth();
  const emailRef = useRef();
  const passwordRef = useRef();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  useFocusEffect(
    useCallback(() => {
      // Do not show an error from an earlier attempt when coming back here.
      clearAuthError("login");
      // After a password reset: fill in the email and go to the password.
      if (loginNotice?.email) {
        setFormData((prev) => (prev.email ? prev : { ...prev, email: loginNotice.email }));
        setTimeout(() => passwordRef.current?.focus(), 400);
      }
      // The "password changed" message is shown once, until the student leaves.
      return () => clearLoginNotice();
    }, [clearAuthError, clearLoginNotice, loginNotice?.email])
  );

  // Signed out because the account is not activated: say why.
  useEffect(() => {
    if (inactiveAccount) router.replace("/AccountInactive");
  }, [inactiveAccount, router]);

  const handleSubmit = async () => {
    const { email, password } = formData;
    await handleLogin(email, password, router);
  };

  const handleStateChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (authError.login) clearAuthError("login");
  };

  return (
    <AuthScreen>
      {/* The logo at the top left; the greeting and the form together,
          centred in the space below it. */}
      <View style={styles.page}>
        <AppLogo size={64} />
        <View style={[utilityStyles.flexCol, utilityStyles.gLg, styles.form]}>
          <View style={styles.greeting}>
            <Text style={text.title}>{t("Welcome back")}</Text>
            <Text style={text.subtitle}>{t("Sign in to your Smart School Suite account")}</Text>
          </View>
          <FormNotice message={!authError.login ? loginNotice?.message : null} />
          <FormError message={authError.login} />
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={text.label}>{t("Email")}</Text>
            <Input
              ref={emailRef}
              type="email"
              value={formData.email}
              disabled={loading.login}
              error={Boolean(authError.login)}
              onChangeText={(newText) => handleStateChange("email", newText)}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
          </View>
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={text.label}>{t("Password")}</Text>
            <Input
              ref={passwordRef}
              type="password"
              value={formData.password}
              disabled={loading.login}
              error={Boolean(authError.login)}
              returnKeyType="go"
              onChangeText={(newText) => handleStateChange("password", newText)}
              onSubmitEditing={handleSubmit}
            />
            {/* Its own row under the field, as on the desktop sign-in, with
                a full-size touch target instead of a small link by the label. */}
            <Pressable
              onPress={() => router.push("/PasswordReset")}
              disabled={loading.login}
              hitSlop={{ top: 4, bottom: 4, left: 12, right: 12 }}
              accessibilityRole="link"
              accessibilityLabel={t("Forgot password? Reset it")}
              style={({ pressed }) => [styles.forgot, pressed && { opacity: 0.6 }]}
            >
              <Text style={text.link}>{t("Forgot password?")}</Text>
            </Pressable>
          </View>
          <PrimaryButton title={t("Login")} onPress={handleSubmit} loading={loading.login} />
        </View>
      </View>
    </AuthScreen>
  );
}
export default LoginScreen;

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 },
  // Room is kept under the form so it sits a little above the middle.
  form: { flex: 1, justifyContent: "center", paddingTop: 24, paddingBottom: 48 },
  greeting: { marginBottom: 4 },
  // At least 44 high so it is easy to hit with a thumb.
  forgot: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 4, marginTop: -2 },
});
