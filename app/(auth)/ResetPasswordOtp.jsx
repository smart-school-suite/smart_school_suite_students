import { useRouter } from "expo-router";
import OtpVerification from "../../components/auth/OtpVerification";
import { useAuth } from "../../context/authContext";
import { t } from "../../i18n/t";

function ResetPasswordOtpScreen() {
  const router = useRouter();
  const {
    handleValidatePasswordResetOtp,
    handleResendPasswordResetOtp,
    loading,
    authError,
    clearAuthError,
    resetEmail,
  } = useAuth();

  const goBack = () => {
    clearAuthError("passwordResetOtp");
    if (router.canGoBack()) router.back();
    else router.replace("/PasswordReset");
  };

  return (
    <OtpVerification
      title={t("Verify Account")}
      email={resetEmail}
      error={authError.passwordResetOtp}
      submitting={loading.passwordResetOtp}
      resending={loading.resendOtp}
      onBack={goBack}
      onSubmit={(code) => handleValidatePasswordResetOtp(router, code)}
      onResend={handleResendPasswordResetOtp}
      onCodeChange={() => authError.passwordResetOtp && clearAuthError("passwordResetOtp")}
    />
  );
}
export default ResetPasswordOtpScreen;
