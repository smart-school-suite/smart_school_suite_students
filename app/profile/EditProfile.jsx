import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useSelector } from "react-redux";
import { ElectionButton as Button, ElectionScreen as Screen, Notice, SectionTitle } from "../../components/election/ElectionUi";
import { useGetProfileDetail } from "../../hooks/api/profile/useGetProfileDetails";
import { useUpdateMyProfile } from "../../hooks/api/profile/useUpdateMyProfile";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import {
  EDITABLE_FIELDS,
  initialProfileValues,
  profileChanges,
  profileUpdateError,
  USERNAME_INPUT_MAX_LENGTH,
  validateProfileChanges,
} from "../../utils/profileEdit";
import { getApiErrorMessage } from "../../utils/safe";
import { t as tr } from "../../i18n/t";

/**
 * The details a student can change themselves: username and phone number
 * (PATCH auth/student/profile). Everything else on My account is set by the
 * school. Open with ?field=phone to start in that field.
 */
export default function EditProfileScreen() {
  return (
    <ThemeScope>
      <EditProfileContent />
    </ThemeScope>
  );
}

const INPUT_PROPS = {
  username: {
    autoCapitalize: "none",
    autoCorrect: false,
    autoComplete: "username",
    textContentType: "username",
    // Counted in UTF-16 units, so it leaves room for emoji; the 30-character
    // rule (counting each emoji once) is checked by validateProfileChanges.
    maxLength: USERNAME_INPUT_MAX_LENGTH,
  },
  phone: {
    keyboardType: "phone-pad",
    autoComplete: "tel",
    textContentType: "telephoneNumber",
    maxLength: 24,
  },
};

function EditProfileContent() {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const params = useLocalSearchParams();
  const authUser = useSelector((state) => state.auth.user);
  const profileQuery = useGetProfileDetail(authUser?.id);
  const student = profileQuery.data?.data ?? authUser;
  const original = useMemo(() => initialProfileValues(student), [student]);
  const [values, setValues] = useState(original);
  const [touched, setTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(null);
  const save = useUpdateMyProfile(authUser?.id);
  const refs = { username: useRef(null), phone: useRef(null) };

  // The form starts from the latest profile once it has loaded, unless the
  // student already started typing.
  useEffect(() => {
    if (!touched) setValues(original);
  }, [original, touched]);

  useEffect(() => {
    const field = typeof params.field === "string" ? params.field : null;
    if (field && refs[field]) {
      const t = setTimeout(() => refs[field].current?.focus(), 350);
      return () => clearTimeout(t);
    }
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changes = profileChanges(original, values);
  const changed = Object.keys(changes).length > 0;
  const busy = save.isPending;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/profile/Profile"));

  const update = (key, text) => {
    setTouched(true);
    setValues((v) => ({ ...v, [key]: text }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (failure) setFailure(null);
  };

  const submit = () => {
    if (busy || !changed) return;
    const found = validateProfileChanges(changes);
    setErrors(found);
    setFailure(null);
    const firstBad = EDITABLE_FIELDS.find((f) => found[f.key]);
    if (firstBad) {
      refs[firstBad.key].current?.focus();
      return;
    }
    save.mutate(changes, {
      onSuccess: () => router.dismissTo({ pathname: "/profile/Profile", params: { updated: String(Date.now()) } }),
      onError: (error) => {
        const { fields, message } = profileUpdateError(error);
        if (Object.keys(fields).length) {
          setErrors(fields);
          const first = EDITABLE_FIELDS.find((f) => fields[f.key]);
          if (first) refs[first.key].current?.focus();
        } else {
          setFailure(message ?? getApiErrorMessage(error, tr("Your changes couldn’t be saved. Try again.")));
        }
      },
    });
  };

  const fixed = [
    [tr("Name"), [student?.first_name, student?.last_name].filter(Boolean).join(" ") || student?.name],
    [tr("Email"), student?.email],
    [tr("Specialty"), student?.specialty?.specialty_name],
  ].filter(([, v]) => v);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        title={tr("Edit profile")}
        onBack={goBack}
        footer={
          <Button
            label={changed ? tr("Save changes") : tr("No changes yet")}
            onPress={submit}
            busy={busy}
            disabled={!changed}
          />
        }
      >
        <Text style={styles.intro}>{tr("You can change your username and phone number. Your school keeps the rest of your details.")}</Text>

        {failure ? (
          <Notice tone="danger" title={tr("Couldn’t save your changes")}>
            {failure}
          </Notice>
        ) : null}

        {EDITABLE_FIELDS.map((field, i) => (
          <Field
            key={field.key}
            ref={refs[field.key]}
            field={field}
            value={values[field.key]}
            error={errors[field.key]}
            changed={field.key in changes}
            disabled={busy}
            onChange={(t) => update(field.key, t)}
            onSubmit={i === EDITABLE_FIELDS.length - 1 ? submit : () => refs[EDITABLE_FIELDS[i + 1].key].current?.focus()}
            last={i === EDITABLE_FIELDS.length - 1}
          />
        ))}

        {fixed.length ? (
          <View style={{ gap: 8 }}>
            <SectionTitle title={tr("Set by your school")} />
            <View style={styles.fixedCard}>
              {fixed.map(([label, value], i) => (
                <View
                  key={label}
                  style={[styles.fixedRow, i < fixed.length - 1 && styles.divider]}
                  accessible
                  accessibilityLabel={`${label}: ${value}`}
                >
                  <Text style={styles.fixedLabel}>{label}</Text>
                  <Text style={styles.fixedValue} numberOfLines={1}>
                    {value}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.fixedNote}>{tr("Something wrong here? Ask your school’s office to correct it.")}</Text>
          </View>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Field({ ref, field, value, error, changed, disabled, onChange, onSubmit, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <Text style={styles.label}>{field.label}</Text>
        {changed ? <Text style={styles.changed}>{tr("Changed")}</Text> : null}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        placeholder={field.placeholder}
        placeholderTextColor={c.placeholder}
        selectionColor={c.primary}
        cursorColor={c.primary}
        keyboardAppearance={c.scheme}
        editable={!disabled}
        returnKeyType={last ? "done" : "next"}
        submitBehavior={last ? "blurAndSubmit" : "submit"}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={field.label}
        accessibilityHint={field.hint}
        style={[styles.input, focused && styles.inputFocused, error && styles.inputError]}
        {...INPUT_PROPS[field.key]}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : (
        <Text style={styles.hint}>{field.hint}</Text>
      )}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    flex: { flex: 1, backgroundColor: c.background },
    intro: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },

    field: { gap: 6 },
    fieldHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    changed: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.primaryText : c.primary },
    input: {
      minHeight: 52,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      fontFamily: "Poppins_400Regular",
      fontSize: 15,
      color: c.textPrimary,
      // The border shows focus; no second outline on web.
      ...(Platform.OS === "web" ? { outlineStyle: "none" } : null),
    },
    inputFocused: { borderColor: c.primary },
    inputError: { borderColor: c.danger },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: muted },
    error: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 18, color: c.dangerStrong },

    fixedCard: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    fixedRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 16, minHeight: 52 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    fixedLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    fixedValue: { flexShrink: 1, fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textPrimary, textAlign: "right" },
    fixedNote: { paddingHorizontal: 4, fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: muted },
  });
};
