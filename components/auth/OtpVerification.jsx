import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { OTP_LENGTH } from "../../context/authContext";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
import StepInput from "../ui/input/stepInput";
import { AuthHeader, AuthScreen, FormError, FormNotice, PrimaryButton } from "./AuthUi";

const RESEND_COOLDOWN_SECONDS = 60;

// Shared by the login and password-reset code screens.
export default function OtpVerification({
  title,
  email,
  error,
  onBack,
  onSubmit,
  onResend,
  submitting,
  resending,
  onCodeChange,
}) {
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [notice, setNotice] = useState(null);
  const stepInputRef = useRef(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleChange = (value) => {
    setCode(value);
    setNotice(null);
    onCodeChange?.();
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setNotice(null);
    const ok = await onResend?.();
    if (ok) {
      setCode("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice("A new code has been sent to your email.");
    }
  };

  const canResend = cooldown <= 0 && !resending;

  return (
    <AuthScreen>
      <View style={[utilityStyles.flexCol, utilityStyles.gXl, { paddingInline: 20, paddingTop: 20 }]}>
        <View style={[utilityStyles.w100]}>
          <AuthHeader title={title} onBack={onBack} />
        </View>
        <View
          style={[
            utilityStyles.flexCol,
            utilityStyles.alignCenter,
            utilityStyles.justifyCenter,
            utilityStyles.w100,
            utilityStyles.gLg,
          ]}
        >
          <View
            style={[
              utilityStyles.flexCol,
              utilityStyles.gMd,
              utilityStyles.alignCenter,
              utilityStyles.justifyCenter,
            ]}
          >
            <View style={{ alignItems: "center" }}>
              <Text style={[utilityStyles.fontMedium, lightModeStyles.textLight, { textAlign: "center" }]}>
                {email ? "A code has been sent to" : "A code has been sent to your email"}
              </Text>
              {email ? (
                <Text style={[utilityStyles.fontMedium, lightModeStyles.colorPrimary, { textAlign: "center" }]}>
                  {email}
                </Text>
              ) : null}
              <Text style={[utilityStyles.fontMedium, lightModeStyles.textLight, { textAlign: "center" }]}>
                Enter the code to verify your account
              </Text>
            </View>
            <StepInput
              ref={stepInputRef}
              length={OTP_LENGTH}
              value={code}
              onChange={handleChange}
              disabled={submitting}
              secureTextEntry={false}
              keyboardType="number-pad"
            />
            <View style={[utilityStyles.flexRow, utilityStyles.alignCenter, { gap: 8 }]}>
              <Text style={[utilityStyles.fontMedium, lightModeStyles.textLight]}>
                Didn&apos;t receive any code?
              </Text>
              <Pressable
                onPress={handleResend}
                disabled={!canResend}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    lightModeStyles.colorPrimary,
                    { opacity: canResend ? 1 : 0.5 },
                  ]}
                >
                  {resending
                    ? "Sending..."
                    : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend Code"}
                </Text>
              </Pressable>
            </View>
          </View>
          <View style={[utilityStyles.w100, utilityStyles.gSm]}>
            <FormError message={error} />
            <FormNotice message={!error ? notice : null} />
          </View>
          <PrimaryButton
            title="Verify"
            onPress={() => onSubmit?.(code)}
            loading={submitting}
            disabled={code.length !== OTP_LENGTH}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
