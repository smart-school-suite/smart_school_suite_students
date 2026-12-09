import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { LoginImg } from "../../assets/svgImages/loginImg";
import {
  AuthHeader,
  AuthScreen,
  FormError,
  PrimaryButton,
} from "../../components/auth/AuthUi";
import Input from "../../components/ui/input/input";
import { PASSWORD_MIN_LENGTH, useAuth } from "../../context/authContext";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";

function ChangePasswordScreen() {
  const router = useRouter();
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
      <View style={[utilityStyles.flexCol, utilityStyles.gXl, { paddingInline: 20, paddingTop: 20 }]}>
        <View style={[utilityStyles.w100]}>
          <AuthHeader title="Change Password" onBack={goBack} />
        </View>
        <View style={[utilityStyles.flexRow, utilityStyles.justifyCenter, utilityStyles.alignCenter]}>
          <View style={{ width: 250, height: 165 }}>
            <LoginImg width={"100%"} height={"100%"} />
          </View>
        </View>
        <View style={[utilityStyles.flexCol, utilityStyles.gLg]}>
          <FormError message={authError.changePassword} />
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={[lightModeStyles.textLight, utilityStyles.fontMedium]}>New Password</Text>
            <Input
              ref={passwordRef}
              type="password"
              value={formData.new_password}
              disabled={loading.changePassword}
              onChangeText={(text) => handleStateChange("new_password", text)}
              onSubmitEditing={() => passwordConfirmationRef.current?.focus()}
            />
            <Text style={[lightModeStyles.textLight, utilityStyles.fontRegular, utilityStyles.textXs]}>
              At least {PASSWORD_MIN_LENGTH} characters.
            </Text>
          </View>
          <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
            <Text style={[lightModeStyles.textLight, utilityStyles.fontMedium]}>Confirm Password</Text>
            <Input
              ref={passwordConfirmationRef}
              type="password"
              value={formData.new_password_confirmation}
              disabled={loading.changePassword}
              onChangeText={(text) => handleStateChange("new_password_confirmation", text)}
              onSubmitEditing={handleSubmit}
            />
          </View>
          <PrimaryButton
            title="Change Password"
            onPress={handleSubmit}
            loading={loading.changePassword}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
export default ChangePasswordScreen;
