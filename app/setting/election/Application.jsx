import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, View } from "react-native";
import { Chevron } from "../../../assets/icons/Chevron";
import {
  ElectionButton,
  ElectionScreen,
  Notice,
  SampleDataNote,
  SectionTitle,
  TextLink,
  toneColors,
} from "../../../components/election/ElectionUi";
import Pill from "../../../components/home/Pill";
import {
  getElections,
  getMyApplications,
  useElectionSession,
  withdrawApplication,
} from "../../../mocks/electionSession";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { APPLICATION_STATUS, activeApplicationFor, shortDate, toApplications } from "../../../utils/electionScreens";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * The positions the student applied for, newest first: where each stands
 * (under review, approved, not approved, withdrawn), the school's remarks,
 * and what they wrote. One still under review can be withdrawn. Runs on
 * sample data for now (mocks/elections.js).
 */
export default function ApplicationScreen() {
  return (
    <ThemeScope>
      <ApplicationContent />
    </ThemeScope>
  );
}

function ApplicationContent() {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const session = useElectionSession();
  const rows = getMyApplications(session);
  const applications = useMemo(() => toApplications(rows), [rows]);
  // An election taking applications that the student hasn't applied in yet.
  const open = getElections(session).find(
    (e) => e.application_open && e.can_apply && !activeApplicationFor(rows, e.election_id),
  );
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  return (
    <ElectionScreen title="My applications" onBack={goBack}>
      <SampleDataNote />
      {open ? (
        <Notice
          tone="info"
          title="Applications are open"
          action={
            <TextLink
              label="See the positions"
              onPress={() => router.push({ pathname: "/election/ElectionRole", params: { electionId: open.election_id } })}
            />
          }
        >
          {`${open.title} is taking applications. You can stand for one position.`}
        </Notice>
      ) : null}

      <SectionTitle title="Your applications" caption={applications.length ? `${applications.length}` : undefined} />
      {applications.length ? (
        applications.map((application) => <ApplicationCard key={application.id} application={application} />)
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No applications yet</Text>
          <Text style={styles.emptyText}>When you apply to stand in an election, you can follow your application here.</Text>
        </View>
      )}
    </ElectionScreen>
  );
}

/** One application: position, election, status and dates; tap to read what was written. */
function ApplicationCard({ application }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const status = APPLICATION_STATUS[application.status];
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((v) => !v);
  };
  const withdraw = () =>
    Alert.alert(
      "Withdraw your application?",
      `You won’t stand for ${application.position}. You can apply again while applications are open.`,
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Withdraw",
          style: "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              await withdrawApplication(application.id);
            } catch (error) {
              Alert.alert("Not withdrawn", error?.message ?? "Try again.");
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );

  const note = {
    pending: "Your school is reviewing it. You’ll get a notification when they decide.",
    approved: application.standing ? "You are a candidate: your name is on the ballot." : "Approved.",
    rejected: null,
    withdrawn: "You withdrew this application.",
  }[application.status];

  return (
    <View style={styles.card}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint={open ? "Hides what you wrote" : "Shows what you wrote"}
        style={styles.cardHead}
      >
        <View style={styles.cardText}>
          <Text style={styles.position}>{application.position}</Text>
          <Text style={styles.election}>{application.election}</Text>
        </View>
        <Chevron
          width={18}
          height={18}
          color={c.scheme === "dark" ? c.textSecondary : c.textMuted}
          style={{ transform: [{ rotate: open ? "90deg" : "-90deg" }] }}
        />
      </Pressable>

      <View style={styles.statusRow}>
        <Pill label={status.label} {...toneColors(c, status.tone)} />
        <Text style={styles.date}>{`Sent ${shortDate(application.submittedAt)}`}</Text>
      </View>
      {note ? <Text style={styles.note}>{note}</Text> : null}
      {application.status === "rejected" && application.remarks ? (
        <Notice tone="danger" title="Your school’s reason">{application.remarks}</Notice>
      ) : null}

      {open ? (
        <View style={styles.details}>
          {[
            ["Manifesto", application.manifesto],
            ["Vision", application.vision],
            ["Commitment", application.commitment],
          ]
            .filter(([, text]) => text)
            .map(([title, text]) => (
              <View key={title} style={styles.detail}>
                <Text style={styles.detailTitle}>{title}</Text>
                <Text style={styles.detailText}>{text}</Text>
              </View>
            ))}
        </View>
      ) : null}

      {application.status === "pending" ? (
        <ElectionButton variant="danger" label="Withdraw application" onPress={withdraw} busy={busy} />
      ) : null}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    card: { gap: 10, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    cardHead: { flexDirection: "row", alignItems: "center", gap: 12 },
    cardText: { flex: 1, gap: 2 },
    position: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    election: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 18, color: muted },
    statusRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    date: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    note: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    details: { gap: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    detail: { gap: 4 },
    detailTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.4, textTransform: "uppercase", color: muted },
    detailText: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    empty: {
      alignItems: "center",
      gap: 4,
      paddingVertical: 28,
      paddingHorizontal: 24,
      borderRadius: 20,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: c.border,
      backgroundColor: c.card,
    },
    emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    emptyText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: muted },
  });
};
