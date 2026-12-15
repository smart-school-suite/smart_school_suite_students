import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LoginImg } from "../../assets/svgImages/loginImg";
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
      <View style={[utilityStyles.flexCol, utilityStyles.gXl, { paddingInline: 20, paddingTop: 50 }]}>
        <View style={[utilityStyles.flexCol, utilityStyles.gNone]}>
          <Text style={text.title}>Welcome Back</Text>
          <Text style={text.subtitle}>Login To Your Account</Text>
        </View>
        <View style={[utilityStyles.flexRow, utilityStyles.justifyCenter, utilityStyles.alignCenter]}>
          <View style={{ width: 250, height: 165 }}>
            <LoginImg width={"100%"} height={"100%"} />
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
            <View style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.justifyBetween]}>
              <Text style={text.label}>Password</Text>
              <Pressable
                onPress={() => router.push("/PasswordReset")}
                disabled={loading.login}
                hitSlop={8}
                accessibilityRole="button"
                style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.gXs]}
              >
                <Text style={text.muted}>Forgot Password?</Text>
                <Text style={text.link}>Recover</Text>
              </Pressable>
            </View>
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
          </View>
          <PrimaryButton title="Login" onPress={handleSubmit} loading={loading.login} />
        </View>
      </View>
    </AuthScreen>
  );
}
export default LoginScreen;
