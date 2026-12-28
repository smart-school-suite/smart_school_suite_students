import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { OTP_LENGTH } from "../../context/authContext";
import { useThemedStyles } from "../../theme/ThemeScope";
import { utilityStyles } from "../../styles/utility";
import StepInput from "../ui/input/stepInput";
import { AuthHeader, AuthScreen, FormError, FormNotice, PrimaryButton } from "./AuthUi";
import { t } from "../../i18n/t";

const RESEND_COOLDOWN_SECONDS = 60;

// Shared by the login and password-reset code screens. The code is sent as
// soon as the last digit is in (typed, pasted or auto-filled); the Verify
// button stays for a retry.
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
  const styles = useThemedStyles(makeStyles);
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [notice, setNotice] = useState(null);
  const stepInputRef = useRef(null);
  // The last code sent automatically, so a failed code isn't re-sent by
  // itself; changing any digit allows it again.
  const autoSent = useRef(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = (value) => {
    if (value.length !== OTP_LENGTH || submitting) return;
    autoSent.current = value;
    onSubmit?.(value);
  };

  const handleChange = (value) => {
    setCode(value);
    setNotice(null);
    onCodeChange?.();
    if (value.length === OTP_LENGTH && value !== autoSent.current) submit(value);
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setNotice(null);
    const ok = await onResend?.();
    if (ok) {
      setCode("");
      autoSent.current = null;
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice(t("A new code has been sent to your email."));
      stepInputRef.current?.clear();
    }
  };

  const canResend = cooldown <= 0 && !resending;

  return (
    <AuthScreen>
      <View style={styles.page}>
        <AuthHeader title={title} onBack={onBack} />
        <View style={styles.body}>
          <View style={styles.intro}>
            <Text style={styles.text}>
              {email ? t("We sent a {0}-digit code to", [OTP_LENGTH]) : t("We sent a {0}-digit code to your email.", [OTP_LENGTH])}
            </Text>
            {email ? <Text style={styles.email}>{email}</Text> : null}
            <Text style={styles.text}>{t("Enter it below to continue.")}</Text>
          </View>
          <StepInput
            ref={stepInputRef}
            length={OTP_LENGTH}
            value={code}
            onChange={handleChange}
            disabled={submitting}
            error={Boolean(error)}
            autoFocus
            keyboardType="number-pad"
          />
          <View style={styles.resendRow}>
            <Text style={styles.text}>{t("Didn't get the code?")}</Text>
            <Pressable
              onPress={handleResend}
              disabled={!canResend}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canResend }}
            >
              <Text style={[styles.link, { opacity: canResend ? 1 : 0.5 }]}>
                {resending ? t("Sending...") : cooldown > 0 ? t("Resend in {0}s", [cooldown]) : t("Resend code")}
              </Text>
            </Pressable>
          </View>
          <View style={[utilityStyles.w100, utilityStyles.gSm]}>
            <FormError message={error} />
            <FormNotice message={!error ? notice : null} />
          </View>
          <PrimaryButton
            title={t("Verify")}
            onPress={() => submit(code)}
            loading={submitting}
            disabled={code.length !== OTP_LENGTH}
          />
        </View>
      </View>
    </AuthScreen>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    page: { flexDirection: "column", gap: 32, paddingHorizontal: 20, paddingTop: 20 },
    body: { flexDirection: "column", alignItems: "center", gap: 24, width: "100%" },
    intro: { alignItems: "center", gap: 2 },
    text: { ...utilityStyles.fontMedium, color: c.textSecondary, textAlign: "center" },
    email: { ...utilityStyles.fontSemiBold, color: c.primaryText, textAlign: "center" },
    resendRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "center" },
    link: { ...utilityStyles.fontSemiBold, color: c.primaryText },
  });
