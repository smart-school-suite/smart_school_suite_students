import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Tick } from "../../assets/icons/Tick";
import { useSelector } from "react-redux";
import {
  ElectionButton,
  ElectionScreen,
  Notice,
  SectionTitle,
  TextLink,
} from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import {
  useApplyForElectionRole,
  useElectionRoles,
  useMyElectionApplications,
} from "../../hooks/api/election/useElectionRoles";
import { useStudentElections } from "../../hooks/api/election/useStudentElections";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import {
  APPLICATION_FIELDS,
  activeApplicationFor,
  toPositions,
  validateApplication,
} from "../../utils/electionScreens";
import { getApiErrorMessage } from "../../utils/safe";
import RichContent from "../../components/ui/RichContent";
import { dateLocale, t } from "../../i18n/t";

/**
 * Applying to stand for a position, in three steps: write the manifesto,
 * vision and commitment; read it all back and confirm; sent. The election,
 * position and the student's earlier applications come from the API, and
 * the application is sent with POST election-application.
 */
export default function ApplicationFormScreen() {
  return (
    <ThemeScope>
      <ApplicationFormContent />
    </ThemeScope>
  );
}

const EMPTY = { manifesto: "", personal_vision: "", commitment_statement: "" };

function ApplicationFormContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const params = useLocalSearchParams();
  const electionId = typeof params.electionId === "string" ? params.electionId : null;
  const roleId = typeof params.roleId === "string" ? params.roleId : null;
  const authUser = useSelector((state) => state.auth.user);

  const electionsQuery = useStudentElections(authUser?.id);
  const rolesQuery = useElectionRoles(electionId);
  const applicationsQuery = useMyElectionApplications(electionId);
  const applyMutation = useApplyForElectionRole();

  const election = useMemo(
    () => (Array.isArray(electionsQuery.data?.data) ? electionsQuery.data.data : []).find((e) => e?.election_id === electionId) ?? null,
    [electionsQuery.data, electionId],
  );
  const positions = useMemo(() => toPositions(rolesQuery.data?.data), [rolesQuery.data]);
  const position = positions.find((p) => p.id === roleId) ?? null;
  const myApplications = Array.isArray(applicationsQuery.data?.data) ? applicationsQuery.data.data : [];
  const existing = activeApplicationFor(myApplications, electionId);
  // The school takes one application per position, whatever became of it.
  const earlierForPosition = myApplications.find((a) => a?.position?.id === roleId) ?? null;

  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState("write"); // write -> review -> sent
  const [showErrors, setShowErrors] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [failure, setFailure] = useState(null);
  const scrollRef = useRef(null);
  const busy = applyMutation.isPending;

  const errors = validateApplication(form);
  const valid = Object.keys(errors).length === 0;
  const toPositionsScreen = () => router.replace({ pathname: "/election/ElectionRole", params: { electionId } });
  const goBack = () => {
    if (step === "review") return setStep("write");
    return router.canGoBack() ? router.back() : toPositionsScreen();
  };
  const toTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const review = () => {
    setShowErrors(true);
    if (!valid) return;
    setStep("review");
    toTop();
  };
  const send = async () => {
    if (busy) return;
    setFailure(null);
    try {
      await applyMutation.mutateAsync({
        election_id: electionId,
        election_role_id: position.id,
        ...Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])),
      });
      setStep("sent");
      toTop();
    } catch (error) {
      setFailure(getApiErrorMessage(error, t("Your application couldn’t be sent. Try again.")));
      // The reason shows under the confirmation, which can be below the fold.
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  // Still loading what the form needs, or it failed to load.
  const loading =
    (electionsQuery.isPending && !!authUser?.id) || rolesQuery.isPending || applicationsQuery.isPending;
  const loadError = [electionsQuery, rolesQuery, applicationsQuery].find((q) => q.isError && !q.data);
  if (step === "write" && (loading || loadError)) {
    return (
      <ElectionScreen title={t("Apply")} onBack={goBack}>
        {loadError ? (
          <Notice
            tone="danger"
            title={t("Couldn’t load this application")}
            action={<TextLink label={t("Try again")} onPress={() => [electionsQuery, rolesQuery, applicationsQuery].forEach((q) => q.refetch())} />}
          >
            {getApiErrorMessage(loadError.error, t("Check your connection and try again."))}
          </Notice>
        ) : (
          <LoadingForm />
        )}
      </ElectionScreen>
    );
  }

  // Nothing to apply for: no such position, applications closed, or already applied.
  if (step === "write" && (!position || !election?.application_open || existing || earlierForPosition)) {
    const applied = existing ?? earlierForPosition;
    return (
      <ElectionScreen title={t("Apply")} onBack={goBack}>
        {applied ? (
          <Notice
            tone="info"
            title={t("You already applied for {0}", [applied.position?.name ?? t("a position")])}
            action={<TextLink label={t("View my applications")} onPress={() => router.replace("/setting/election/Application")} />}
          >
            {existing
              ? t("You can apply for one position per election. To change position, withdraw that application first.")
              : t("Your school takes one application per position in an election.")}
          </Notice>
        ) : !election ? (
          <Notice tone="warn" title={t("This election isn’t open to you")}>{t("It may have been cancelled, or your school hasn’t included your class in it.")}</Notice>
        ) : !position ? (
          <Notice tone="warn" title={t("This position isn’t available")} action={<TextLink label={t("See the positions")} onPress={toPositionsScreen} />}>{t("Your school may have closed it. Choose another position from the list.")}</Notice>
        ) : election.can_apply ? (
          <Notice tone="warn" title={t("Applications are closed")}>{t("This election isn’t taking applications at the moment.")}</Notice>
        ) : (
          <Notice tone="warn" title={t("You can’t stand in this election")}>{t("Your school hasn’t opened applications in this election to your class.")}</Notice>
        )}
      </ElectionScreen>
    );
  }

  const footer =
    step === "write" ? (
      <ElectionButton label={t("Review application")} onPress={review} />
    ) : step === "review" ? (
      <>
        <ElectionButton label={t("Send application")} onPress={send} busy={busy} disabled={!confirmed} />
        <ElectionButton variant="outline" label={t("Edit")} onPress={() => setStep("write")} disabled={busy} />
      </>
    ) : (
      <>
        <ElectionButton label={t("View my applications")} onPress={() => router.replace("/setting/election/Application")} />
        <ElectionButton variant="outline" label={t("Back to positions")} onPress={toPositionsScreen} />
      </>
    );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ElectionScreen
        title={step === "review" ? t("Review") : step === "sent" ? t("Application sent") : t("Apply")}
        onBack={step === "sent" ? toPositionsScreen : goBack}
        footer={footer}
        scrollRef={scrollRef}
      >
        <Steps step={step} />
        <PositionHeader election={election} position={position} />

        {step === "write" ? (
          <>
            <Text style={styles.intro}>{t("Students read this on the ballot when they choose who to vote for. Be specific: say what you will do and how.")}</Text>
            {APPLICATION_FIELDS.map((field) => (
              <Field
                key={field.key}
                field={field}
                value={form[field.key]}
                error={showErrors ? errors[field.key] : null}
                onChange={(text) => setForm((f) => ({ ...f, [field.key]: text }))}
              />
            ))}
          </>
        ) : step === "review" ? (
          <>
            {APPLICATION_FIELDS.map((field) => (
              <View key={field.key} style={styles.readBlock}>
                <SectionTitle title={field.label} />
                <Text style={styles.readText}>{form[field.key].trim()}</Text>
              </View>
            ))}
            <Pressable
              onPress={() => setConfirmed((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: confirmed }}
              style={styles.confirm}
            >
              <View style={[styles.box, confirmed && styles.boxOn]}>
                {confirmed ? <Tick width={14} height={14} color={c.onPrimary} /> : null}
              </View>
              <Text style={styles.confirmText}>{t("What I wrote is true, and I will follow the election rules if my school approves my application.")}</Text>
            </Pressable>
            {failure ? <Notice tone="danger" title={t("Not sent")}>{failure}</Notice> : null}
          </>
        ) : (
          <Notice tone="success" title={t("Your application is in")}>
            {t("Your school will review your application for {0}. You’ll get a notification when they decide, and you can follow it in My applications.", [position.name])}
          </Notice>
        )}
      </ElectionScreen>
    </KeyboardAvoidingView>
  );
}

/** Grey placeholders in the form's shape while it loads. */
function LoadingForm() {
  const c = useColors();
  const mode = c.scheme;
  return (
    <>
      <Skeleton colorMode={mode} width="100%" height={8} radius={4} />
      <Skeleton colorMode={mode} width="100%" height={110} radius={20} />
      <Skeleton colorMode={mode} width="100%" height={180} radius={16} />
      <Skeleton colorMode={mode} width="100%" height={180} radius={16} />
    </>
  );
}

/** Write · Review · Sent, with the current step marked. */
function Steps({ step }) {
  const styles = useThemedStyles(makeStyles);
  const order = ["write", "review", "sent"];
  const labels = { write: t("Write"), review: t("Review"), sent: t("Sent") };
  const at = order.indexOf(step);
  return (
    <View style={styles.steps} accessibilityLabel={t("Step {0} of 3: {1}", [at + 1, labels[step]])}>
      {order.map((s, i) => (
        <View key={s} style={styles.step}>
          <View style={[styles.stepBar, i <= at && styles.stepBarOn]} />
          <Text style={[styles.stepText, i === at && styles.stepTextOn]}>{labels[s]}</Text>
        </View>
      ))}
    </View>
  );
}

/** The position being applied for, under its election's name. */
function PositionHeader({ election, position }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.position}>
      <Text style={styles.positionElection}>{election?.title}</Text>
      <View style={styles.positionRow}>
        <Text style={styles.positionName} accessibilityRole="header">
          {position.name}
        </Text>
        <Pill label={position.seatsLabel} color={c.textSecondary} backgroundColor={c.chip} />
      </View>
      {position.description ? <RichContent html={position.description} style={styles.positionText} gap={6} /> : null}
    </View>
  );
}

/** A labelled multi-line field with its hint, character count and error. */
function Field({ field, value, error, onChange }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const length = value.trim().length;
  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <Text style={styles.label}>{field.label}</Text>
        <Text style={[styles.counter, length > field.max && styles.counterOver]}>
          {length.toLocaleString(dateLocale())} / {field.max.toLocaleString(dateLocale())}
        </Text>
      </View>
      <Text style={styles.hint}>{field.hint}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={field.placeholder}
        placeholderTextColor={c.placeholder}
        selectionColor={c.primary}
        cursorColor={c.primary}
        keyboardAppearance={c.scheme}
        multiline
        textAlignVertical="top"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={field.label}
        accessibilityHint={field.hint}
        style={[styles.input, focused && styles.inputFocused, error && styles.inputError]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    flex: { flex: 1, backgroundColor: c.background },
    intro: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },

    steps: { flexDirection: "row", gap: 8 },
    step: { flex: 1, gap: 6 },
    stepBar: { height: 4, borderRadius: 2, backgroundColor: c.primaryTrack },
    stepBarOn: { backgroundColor: c.primary },
    stepText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    stepTextOn: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },

    position: { gap: 6, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    positionElection: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    positionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    positionName: { flex: 1, fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    positionText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },

    field: { gap: 6 },
    fieldHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    counter: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted, fontVariant: ["tabular-nums"] },
    counterOver: { color: c.dangerStrong },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: muted },
    input: {
      minHeight: 120,
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: 12,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      fontFamily: "Poppins_400Regular",
      fontSize: 14,
      lineHeight: 21,
      color: c.textPrimary,
    },
    inputFocused: { borderColor: c.primary },
    inputError: { borderColor: c.danger },
    error: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.dangerStrong },

    readBlock: { gap: 6 },
    readText: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.textSecondary },
    confirm: {
      flexDirection: "row",
      gap: 12,
      alignItems: "flex-start",
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    box: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 1,
    },
    boxOn: { backgroundColor: c.primary, borderColor: c.primary },
    confirmText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textPrimary },
  });
};
