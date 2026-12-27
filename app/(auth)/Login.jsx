import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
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

function LoginScreen() {
  const router = useRouter();
  const text = useAuthTextStyles();
  const { handleLogin, loading, authError, clearAuthError, loginNotice, clearLoginNotice } = useAuth();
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
      {/* Centred on the screen: the logo and greeting, then the form. */}
      <View style={[utilityStyles.flexCol, utilityStyles.gXl, styles.page]}>
        <View style={styles.intro}>
          <AppLogo size={80} />
          <View style={{ alignItems: "center" }}>
            <Text style={[text.title, styles.center]}>Welcome back</Text>
            <Text style={[text.subtitle, styles.center]}>Sign in to your Smart School Suite account</Text>
          </View>
        </View>
        <View style={[utilityStyles.flexCol, utilityStyles.gLg]}>
          <FormNotice message={!authError.login ? loginNotice?.message : null} />
          <FormError message={authError.login} />
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={text.label}>Email</Text>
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
            <Text style={text.label}>Password</Text>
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
              accessibilityLabel="Forgot password? Reset it"
              style={({ pressed }) => [styles.forgot, pressed && { opacity: 0.6 }]}
            >
              <Text style={text.link}>Forgot password?</Text>
            </Pressable>
          </View>
          <PrimaryButton title="Login" onPress={handleSubmit} loading={loading.login} />
        </View>
      </View>
    </AuthScreen>
  );
}
export default LoginScreen;

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 24 },
  intro: { alignItems: "center", gap: 16 },
  center: { textAlign: "center" },
  // At least 44 high so it is easy to hit with a thumb.
  forgot: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 4, marginTop: -2 },
});
