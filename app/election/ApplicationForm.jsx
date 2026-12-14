import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import {
  ElectionButton,
  ElectionScreen,
  Notice,
  SampleDataNote,
  SectionTitle,
  TextLink,
} from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import {
  getElection,
  getElectionRoles,
  getMyApplications,
  resolveElectionId,
  submitApplication,
  useElectionSession,
} from "../../mocks/electionSession";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import {
  APPLICATION_FIELDS,
  activeApplicationFor,
  toPositions,
  validateApplication,
} from "../../utils/electionScreens";

/**
 * Applying to stand for a position, in three steps: write the manifesto,
 * vision and commitment; read it all back and confirm; sent. Runs on sample
 * data for now: the application is kept for this session only.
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
  const styles = useThemedStyles(makeStyles);
  const session = useElectionSession();
  const params = useLocalSearchParams();
  const electionId = resolveElectionId(params.electionId, "apply", session);
  const election = getElection(electionId, session);
  const positions = useMemo(() => toPositions(getElectionRoles(electionId)), [electionId]);
  const position = positions.find((p) => p.id === params.roleId) ?? positions[0] ?? null;
  const existing = activeApplicationFor(getMyApplications(session), electionId);

  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState("write"); // write -> review -> sent
  const [showErrors, setShowErrors] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const [sent, setSent] = useState(null);
  const scrollRef = useRef(null);

  const errors = validateApplication(form);
  const valid = Object.keys(errors).length === 0;
  const goBack = () => {
    if (step === "review") return setStep("write");
    return router.canGoBack() ? router.back() : router.replace({ pathname: "/election/ElectionRole", params: { electionId } });
  };
  const toTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const review = () => {
    setShowErrors(true);
    if (!valid) return;
    setStep("review");
    toTop();
  };
  const send = async () => {
    setBusy(true);
    setFailure(null);
    try {
      const created = await submitApplication({
        election_id: electionId,
        election_role_id: position.id,
        ...Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])),
      });
      setSent(created);
      setStep("sent");
      toTop();
    } catch (error) {
      setFailure(error?.message ?? "Your application couldn’t be sent. Try again.");
    } finally {
      setBusy(false);
    }
  };

  // Nothing to apply for: applications closed, or already applied.
  if (step === "write" && (!position || !election?.application_open || (existing && !sent))) {
    return (
      <ElectionScreen title="Apply" onBack={goBack}>
        <SampleDataNote />
        {existing ? (
          <Notice
            tone="info"
            title={`You already applied for ${existing.position?.name ?? "a position"}`}
            action={<TextLink label="View my applications" onPress={() => router.replace("/setting/election/Application")} />}
          >
            You can apply for one position per election. To change position, withdraw that application first.
          </Notice>
        ) : (
          <Notice tone="warn" title="Applications are closed">
            This election isn’t taking applications at the moment.
          </Notice>
        )}
      </ElectionScreen>
    );
  }

  const footer =
    step === "write" ? (
      <ElectionButton label="Review application" onPress={review} />
    ) : step === "review" ? (
      <>
        <ElectionButton label="Send application" onPress={send} busy={busy} disabled={!confirmed} />
        <ElectionButton variant="outline" label="Edit" onPress={() => setStep("write")} disabled={busy} />
      </>
    ) : (
      <>
        <ElectionButton label="View my applications" onPress={() => router.replace("/setting/election/Application")} />
        <ElectionButton
          variant="outline"
          label="Back to positions"
          onPress={() => router.replace({ pathname: "/election/ElectionRole", params: { electionId } })}
        />
      </>
    );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ElectionScreen
        title={step === "review" ? "Review" : step === "sent" ? "Application sent" : "Apply"}
        onBack={step === "sent" ? () => router.replace({ pathname: "/election/ElectionRole", params: { electionId } }) : goBack}
        footer={footer}
        scrollRef={scrollRef}
      >
        <SampleDataNote />
        <Steps step={step} />
        <PositionHeader election={election} position={position} />

        {step === "write" ? (
          <>
            <Text style={styles.intro}>
              Students read this on the ballot when they choose who to vote for. Be specific: say what you will do and how.
            </Text>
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
                {confirmed ? <CheckFilled width={14} height={14} color="#ffffff" /> : null}
              </View>
              <Text style={styles.confirmText}>
                What I wrote is true, and I will follow the election rules if my school approves my application.
              </Text>
            </Pressable>
            {failure ? <Notice tone="danger" title="Not sent">{failure}</Notice> : null}
          </>
        ) : (
          <Notice tone="success" title="Your application is in">
            {`Your school will review your application for ${position.name}. You’ll get a notification when they decide, and you can follow it in My applications.`}
          </Notice>
        )}
      </ElectionScreen>
    </KeyboardAvoidingView>
  );
}

/** Write · Review · Sent, with the current step marked. */
function Steps({ step }) {
  const styles = useThemedStyles(makeStyles);
  const order = ["write", "review", "sent"];
  const labels = { write: "Write", review: "Review", sent: "Sent" };
  const at = order.indexOf(step);
  return (
    <View style={styles.steps} accessibilityLabel={`Step ${at + 1} of 3: ${labels[step]}`}>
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
      {position.description ? <Text style={styles.positionText}>{position.description}</Text> : null}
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
          {length.toLocaleString("en-US")} / {field.max.toLocaleString("en-US")}
        </Text>
      </View>
      <Text style={styles.hint}>{field.hint}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={field.placeholder}
        placeholderTextColor={c.scheme === "dark" ? "#71717a" : c.textMuted}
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
