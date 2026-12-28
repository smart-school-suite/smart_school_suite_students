import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Tick } from "../../../assets/icons/Tick";
import { ElectionButton as Button, ElectionScreen as Screen, Notice } from "../../../components/election/ElectionUi";
import { changePassword } from "../../../services/account";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import {
  EMPTY_PASSWORDS,
  passwordChangeError,
  passwordRules,
  validatePasswords,
} from "../../../utils/passwordChange";
import { t as tr } from "../../../i18n/t";

/**
 * Changing the password while signed in (POST auth/student/password/change).
 * The student types the current password and the new one twice. On success
 * the API signs out their other devices; this one stays signed in.
 */
export default function ChangePasswordScreen() {
  return (
    <ThemeScope>
      <ChangePasswordContent />
    </ThemeScope>
  );
}

const FIELDS = [
  { key: "current", get label() {
    return tr("Current password");
  }, autoComplete: "current-password", textContentType: "password" },
  { key: "next", get label() {
    return tr("New password");
  }, autoComplete: "new-password", textContentType: "newPassword" },
  { key: "confirm", get label() {
    return tr("Confirm new password");
  }, autoComplete: "new-password", textContentType: "newPassword" },
];

function ChangePasswordContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(null);
  const [done, setDone] = useState(false);
  const refs = { current: useRef(null), next: useRef(null), confirm: useRef(null) };
  const mutation = useMutation({ mutationFn: changePassword });
  const busy = mutation.isPending;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  const update = (key, text) => {
    setValues((v) => ({ ...v, [key]: text }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (failure) setFailure(null);
  };

  const submit = () => {
    if (busy) return;
    const found = validatePasswords(values);
    setErrors(found);
    setFailure(null);
    const firstBad = FIELDS.find((f) => found[f.key]);
    if (firstBad) {
      refs[firstBad.key].current?.focus();
      return;
    }
    mutation.mutate(
      { current_password: values.current, new_password: values.next },
      {
        onSuccess: () => {
          setValues(EMPTY_PASSWORDS);
          setDone(true);
        },
        onError: (error) => {
          const { field, message } = passwordChangeError(error);
          if (field) {
            setErrors({ [field]: message });
            refs[field].current?.focus();
          } else {
            setFailure(message);
          }
        },
      },
    );
  };

  if (done) {
    return (
      <Screen title={tr("Change password")} onBack={goBack} footer={<Button label={tr("Back to settings")} onPress={goBack} />}>
        <View style={styles.doneWrap}>
          <View style={styles.doneIcon}>
            <Tick width={30} height={30} color={c.successText} />
          </View>
          <Text style={styles.doneTitle} accessibilityRole="header">{tr("Password changed")}</Text>
          <Text style={styles.doneText}>{tr("Use your new password the next time you sign in. Any other phone or computer signed in to your account has been signed out.")}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        title={tr("Change password")}
        onBack={goBack}
        footer={<Button label={tr("Change password")} onPress={submit} busy={busy} />}
      >
        <Text style={styles.intro}>{tr("Choose a password you don’t use anywhere else. You’ll stay signed in here, and other devices will be signed out.")}</Text>

        {failure ? (
          <Notice tone="danger" title={tr("Couldn’t change your password")}>
            {failure}
          </Notice>
        ) : null}

        <PasswordField
          ref={refs.current}
          field={FIELDS[0]}
          value={values.current}
          error={errors.current}
          disabled={busy}
          onChange={(t) => update("current", t)}
          onSubmit={() => refs.next.current?.focus()}
        />

        <View style={styles.divider} />

        <PasswordField
          ref={refs.next}
          field={FIELDS[1]}
          value={values.next}
          error={errors.next}
          disabled={busy}
          onChange={(t) => update("next", t)}
          onSubmit={() => refs.confirm.current?.focus()}
        />
        <PasswordField
          ref={refs.confirm}
          field={FIELDS[2]}
          value={values.confirm}
          error={errors.confirm}
          disabled={busy}
          onChange={(t) => update("confirm", t)}
          onSubmit={submit}
          last
        />

        <Checklist rules={passwordRules(values)} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** A labelled password field with a Show/Hide toggle and its error. */
function PasswordField({ ref, field, value, error, disabled, onChange, onSubmit, last = false }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{field.label}</Text>
      <View style={[styles.inputWrap, focused && styles.inputFocused, error && styles.inputError]}>
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChange}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={field.autoComplete}
          textContentType={field.textContentType}
          editable={!disabled}
          returnKeyType={last ? "done" : "next"}
          submitBehavior={last ? "blurAndSubmit" : "submit"}
          onSubmitEditing={onSubmit}
          placeholderTextColor={c.placeholder}
          selectionColor={c.primary}
          cursorColor={c.primary}
          keyboardAppearance={c.scheme}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={field.label}
          style={styles.input}
        />
        <Pressable
          onPress={() => setVisible((v) => !v)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={visible ? tr("Hide {0}", [field.label.toLowerCase()]) : tr("Show {0}", [field.label.toLowerCase()])}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>{visible ? tr("Hide") : tr("Show")}</Text>
        </Pressable>
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function Checklist({ rules }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.rules} accessibilityLabel={tr("Password requirements")}>
      {rules.map((rule) => (
        <View
          key={rule.id}
          style={styles.rule}
          accessible
          accessibilityLabel={`${rule.label}, ${rule.met ? tr("done") : tr("not yet")}`}
        >
          <View style={[styles.ruleDot, rule.met && styles.ruleDotMet]}>
            {rule.met ? <Tick width={11} height={11} color={c.onPrimary} /> : null}
          </View>
          <Text style={[styles.ruleText, rule.met && styles.ruleTextMet]}>{rule.label}</Text>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    flex: { flex: 1, backgroundColor: c.background },
    intro: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },

    field: { gap: 6 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    inputWrap: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 52,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    input: {
      flex: 1,
      minWidth: 0,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontFamily: "Poppins_400Regular",
      fontSize: 15,
      color: c.textPrimary,
      // The field's border shows focus; no second outline on web.
      ...(Platform.OS === "web" ? { outlineStyle: "none" } : null),
    },
    inputFocused: { borderColor: c.primary },
    inputError: { borderColor: c.danger },
    toggle: { paddingHorizontal: 14, paddingVertical: 10 },
    toggleText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
    error: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.dangerStrong },

    rules: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    rule: { flexDirection: "row", alignItems: "center", gap: 10 },
    ruleDot: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 1.5,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    ruleDotMet: { backgroundColor: c.success, borderColor: c.success },
    ruleText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: muted },
    ruleTextMet: { color: c.textPrimary },

    doneWrap: { alignItems: "center", gap: 12, paddingTop: 40, paddingHorizontal: 8 },
    doneIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.successSoft,
    },
    doneTitle: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary, textAlign: "center" },
    doneText: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.textSecondary, textAlign: "center" },
  });
};
