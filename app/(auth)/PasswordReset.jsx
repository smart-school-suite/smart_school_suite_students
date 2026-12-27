import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";
import {
  AuthHeader,
  AuthScreen,
  FormError,
  PrimaryButton,
  useAuthTextStyles,
} from "../../components/auth/AuthUi";
import { AppLogo } from "../../components/auth/AuthBrand";
import Input from "../../components/ui/input/input";
import { useAuth } from "../../context/authContext";
import { utilityStyles } from "../../styles/utility";

function PasswordResetScreen() {
  const router = useRouter();
  const text = useAuthTextStyles();
  const emailRef = useRef();
  const { handlePasswordReset, loading, authError, clearAuthError, resetEmail } = useAuth();
  const [email, setEmail] = useState(resetEmail ?? "");

  const handleSubmit = async () => {
    await handlePasswordReset(router, email);
  };

  const goBack = () => {
    clearAuthError("passwordReset");
    if (router.canGoBack()) router.back();
    else router.replace("/Login");
  };

  return (
    <AuthScreen>
      <View style={[utilityStyles.flexCol, utilityStyles.gXl, { paddingInline: 20, paddingTop: 20 }]}>
        <View style={[utilityStyles.w100]}>
          <AuthHeader title="Password Reset" onBack={goBack} />
        </View>
        <View style={[utilityStyles.flexCol, utilityStyles.gMd]}>
          <AppLogo size={64} />
          <Text style={text.body}>
            Enter the email linked to your account and we will send you a verification code.
          </Text>
          <FormError message={authError.passwordReset} />
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={text.label}>Email</Text>
            <Input
              ref={emailRef}
              type="email"
              value={email}
              disabled={loading.passwordReset}
              error={Boolean(authError.passwordReset)}
              onChangeText={(text) => {
                setEmail(text);
                if (authError.passwordReset) clearAuthError("passwordReset");
              }}
              returnKeyType="send"
              onSubmitEditing={handleSubmit}
            />
          </View>
          <PrimaryButton
            title="Request Verification Code"
            onPress={handleSubmit}
            loading={loading.passwordReset}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
export default PasswordResetScreen;
