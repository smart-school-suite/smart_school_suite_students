import { useRouter } from "expo-router";
import OtpVerification from "../../components/auth/OtpVerification";
import { useAuth } from "../../context/authContext";
import { t } from "../../i18n/t";

function LoginOtpScreen() {
  const router = useRouter();
  const {
    handleTwoStepVerification,
    handleResendLoginOtp,
    loading,
    authError,
    clearAuthError,
    loginEmail,
  } = useAuth();

  const goBack = () => {
    clearAuthError("otp");
    if (router.canGoBack()) router.back();
    else router.replace("/Login");
  };

  return (
    <OtpVerification
      title={t("Verify Account")}
      email={loginEmail}
      error={authError.otp}
      submitting={loading.otp}
      resending={loading.resendOtp}
      onBack={goBack}
      onSubmit={(code) => handleTwoStepVerification(code, router)}
      onResend={handleResendLoginOtp}
      onCodeChange={() => authError.otp && clearAuthError("otp")}
    />
  );
}
export default LoginOtpScreen;
