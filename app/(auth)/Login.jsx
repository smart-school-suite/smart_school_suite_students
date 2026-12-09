import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LoginImg } from "../../assets/svgImages/loginImg";
import { AuthScreen, FormError, PrimaryButton } from "../../components/auth/AuthUi";
import Input from "../../components/ui/input/input";
import { useAuth } from "../../context/authContext";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";

function LoginScreen() {
  const router = useRouter();
  const { handleLogin, loading, authError, clearAuthError } = useAuth();
  const emailRef = useRef();
  const passwordRef = useRef();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  // Do not show an error from an earlier attempt when coming back here.
  useFocusEffect(
    useCallback(() => {
      clearAuthError("login");
    }, [clearAuthError])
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
          <Text
            style={[
              utilityStyles.fontBold,
              lightModeStyles.textLight,
              utilityStyles.text4Xl,
              utilityStyles.mNone,
            ]}
          >
            Welcome Back
          </Text>
          <Text
            style={[
              utilityStyles.fontMedium,
              lightModeStyles.textLight,
              utilityStyles.textMd,
              utilityStyles.mNone,
            ]}
          >
            Login To Your Account
          </Text>
        </View>
        <View style={[utilityStyles.flexRow, utilityStyles.justifyCenter, utilityStyles.alignCenter]}>
          <View style={{ width: 250, height: 165 }}>
            <LoginImg width={"100%"} height={"100%"} />
          </View>
        </View>
        <View style={[utilityStyles.flexCol, utilityStyles.gLg]}>
          <FormError message={authError.login} />
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={[lightModeStyles.textLight, utilityStyles.fontMedium]}>Email</Text>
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
              <Text style={[lightModeStyles.textLight, utilityStyles.fontMedium]}>Password</Text>
              <Pressable
                onPress={() => router.push("/PasswordReset")}
                disabled={loading.login}
                hitSlop={8}
                style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.gXs]}
              >
                <Text style={[utilityStyles.fontRegular, utilityStyles.textSm]}>Forgot Password?</Text>
                <Text style={[utilityStyles.fontRegular, lightModeStyles.colorPrimary, utilityStyles.textSm]}>
                  Recover
                </Text>
              </Pressable>
            </View>
            <Input
              ref={passwordRef}
              type="password"
              value={formData.password}
              disabled={loading.login}
              error={Boolean(authError.login)}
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
