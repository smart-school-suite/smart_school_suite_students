import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  AuthHeader,
  AuthScreen,
  FormError,
  PrimaryButton,
  useAuthTextStyles,
} from "../../components/auth/AuthUi";
import { AppLogo } from "../../components/auth/AuthBrand";
import Input from "../../components/ui/input/input";
import { PASSWORD_MIN_LENGTH, useAuth } from "../../context/authContext";
import { utilityStyles } from "../../styles/utility";
import { t } from "../../i18n/t";

function ChangePasswordScreen() {
  const router = useRouter();
  const text = useAuthTextStyles();
  const passwordRef = useRef();
  const passwordConfirmationRef = useRef();
  const [formData, setFormData] = useState({
    new_password: "",
    new_password_confirmation: "",
  });
  const { handleChangePassword, loading, authError, clearAuthError } = useAuth();

  const handleStateChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (authError.changePassword) clearAuthError("changePassword");
  };

  const handleSubmit = async () => {
    await handleChangePassword(router, formData);
  };

  const goBack = () => {
    clearAuthError("changePassword");
    // The reset code has already been used, so restart from the email step.
    router.replace("/PasswordReset");
  };

  return (
    <AuthScreen>
      <View style={[utilityStyles.flexCol, utilityStyles.gXl, styles.page]}>
        <View style={[utilityStyles.w100]}>
          <AuthHeader title={t("Change Password")} onBack={goBack} />
        </View>
        {/* The rest is centred in the space under the header. */}
        <View style={[utilityStyles.flexCol, utilityStyles.gLg, styles.form]}>
          <View style={styles.intro}>
            <AppLogo size={80} />
            <Text style={[text.body, styles.center]}>{t("Choose a new password for your account. You will use it the next time you sign in.")}</Text>
          </View>
          <FormError message={authError.changePassword} />
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={text.label}>{t("New Password")}</Text>
            <Input
              ref={passwordRef}
              type="password"
              value={formData.new_password}
              disabled={loading.changePassword}
              onChangeText={(text) => handleStateChange("new_password", text)}
              onSubmitEditing={() => passwordConfirmationRef.current?.focus()}
            />
            <Text style={text.hint}>{t("At least {0} characters.", [PASSWORD_MIN_LENGTH])}</Text>
          </View>
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={text.label}>{t("Confirm Password")}</Text>
            <Input
              ref={passwordConfirmationRef}
              type="password"
              value={formData.new_password_confirmation}
              disabled={loading.changePassword}
              onChangeText={(text) => handleStateChange("new_password_confirmation", text)}
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
            />
          </View>
          <PrimaryButton
            title={t("Change Password")}
            onPress={handleSubmit}
            loading={loading.changePassword}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
export default ChangePasswordScreen;

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  form: { flex: 1, justifyContent: "center", paddingBottom: 44 },
  intro: { alignItems: "center", gap: 16, marginBottom: 8 },
  center: { textAlign: "center" },
});
