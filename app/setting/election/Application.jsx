import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useMemo, useState } from "react";
import { LayoutAnimation, Platform, Pressable, RefreshControl, StyleSheet, Text, UIManager, View } from "react-native";
import { useSelector } from "react-redux";
import { Chevron } from "../../../assets/icons/Chevron";
import {
  confirmAction,
  ElectionButton,
  ElectionScreen,
  Notice,
  SectionTitle,
  TextLink,
  toneColors,
} from "../../../components/election/ElectionUi";
import Pill from "../../../components/home/Pill";
import { useMyApplications, useWithdrawApplication } from "../../../hooks/api/election/useMyApplications";
import { useStudentElections } from "../../../hooks/api/election/useStudentElections";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { APPLICATION_STATUS, activeApplicationFor, shortDate, toApplications } from "../../../utils/electionScreens";
import { getApiErrorMessage } from "../../../utils/safe";
import { t } from "../../../i18n/t";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Election statuses in which an application can still be withdrawn
// (ElectionApplicationService::REVIEWABLE_STATUSES): before voting starts.
const BEFORE_VOTING = ["upcoming", "application_open", "application_closed"];

/**
 * The positions the student applied for, newest first: where each stands
 * (under review, approved, not approved, withdrawn), the school's remarks,
 * and what they wrote. Until voting starts, one under review or approved can
 * be withdrawn. Read from and sent to the API.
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
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const authUser = useSelector((state) => state.auth.user);
  const applicationsQuery = useMyApplications(authUser?.id);
  const electionsQuery = useStudentElections(authUser?.id);
  const rows = useMemo(
    () => (Array.isArray(applicationsQuery.data?.data) ? applicationsQuery.data.data : []),
    [applicationsQuery.data],
  );
  const elections = useMemo(
    () => (Array.isArray(electionsQuery.data?.data) ? electionsQuery.data.data : []),
    [electionsQuery.data],
  );
  const applications = useMemo(() => toApplications(rows), [rows]);
  // An election taking applications that the student hasn't applied in yet.
  const open = elections.find((e) => e?.application_open && e.can_apply && !activeApplicationFor(rows, e.election_id));
  const statusOf = (electionId) => elections.find((e) => e?.election_id === electionId)?.status ?? null;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  const [refreshing, setRefreshing] = useState(false);
  const { refetch: refetchApplications } = applicationsQuery;
  const { refetch: refetchElections } = electionsQuery;
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchApplications(), refetchElections()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchApplications, refetchElections]);
  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textSecondary} colors={[c.primary]} />
  );

  return (
    <ElectionScreen title={t("My applications")} onBack={goBack} refreshControl={refreshControl}>
      {open ? (
        <Notice
          tone="info"
          title={t("Applications are open")}
          action={
            <TextLink
              label={t("See the positions")}
              onPress={() => router.push({ pathname: "/election/ElectionRole", params: { electionId: open.election_id } })}
            />
          }
        >
          {t("{0} is taking applications. You can stand for one position.", [open.title || t("An election")])}
        </Notice>
      ) : null}

      <SectionTitle title={t("Your applications")} caption={applications.length ? `${applications.length}` : undefined} />
      {applicationsQuery.isPending && authUser?.id ? (
        <>
          <Skeleton colorMode={c.scheme} width="100%" height={130} radius={20} />
          <Skeleton colorMode={c.scheme} width="100%" height={130} radius={20} />
        </>
      ) : applicationsQuery.isError && !applicationsQuery.data ? (
        <Notice tone="danger" title={t("Couldn’t load your applications")} action={<TextLink label={t("Try again")} onPress={refresh} />}>
          {getApiErrorMessage(applicationsQuery.error, t("Check your connection and try again."))}
        </Notice>
      ) : applications.length ? (
        applications.map((application) => (
          <ApplicationCard key={application.id} application={application} electionStatus={statusOf(application.electionId)} />
        ))
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{t("No applications yet")}</Text>
          <Text style={styles.emptyText}>{t("When you apply to stand in an election, you can follow your application here.")}</Text>
        </View>
      )}
    </ElectionScreen>
  );
}

/** One application: position, election, status and dates; tap to read what was written. */
function ApplicationCard({ application, electionStatus }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState(null);
  const withdrawMutation = useWithdrawApplication();
  const busy = withdrawMutation.isPending;
  const status = APPLICATION_STATUS[application.status];
  // Unknown election status: offer it while under review and let the school's API decide.
  const canWithdraw =
    ["pending", "approved"].includes(application.status) &&
    (electionStatus ? BEFORE_VOTING.includes(electionStatus) : application.status === "pending");
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((v) => !v);
  };
  const withdraw = () =>
    confirmAction(
      t("Withdraw your application?"),
      application.status === "approved"
        ? t("You’ll be taken off the ballot for {0}. This can’t be undone.", [application.position])
        : t("You won’t stand for {0}. You can apply for another position while applications are open.", [application.position]),
      t("Withdraw"),
      async () => {
        setFailure(null);
        try {
          await withdrawMutation.mutateAsync(application.id);
        } catch (error) {
          setFailure(getApiErrorMessage(error, t("Your application couldn’t be withdrawn. Try again.")));
        }
      },
      { destructive: true, cancelLabel: t("Keep it") },
    );

  const note = {
    pending: t("Your school is reviewing it. You’ll get a notification when they decide."),
    approved: application.standing ? t("You are a candidate: your name is on the ballot.") : t("Approved."),
    rejected: null,
    withdrawn: t("You withdrew this application."),
  }[application.status];

  return (
    <View style={styles.card}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint={open ? t("Hides what you wrote") : t("Shows what you wrote")}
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
        <Text style={styles.date}>{t("Sent {0}", [shortDate(application.submittedAt)])}</Text>
      </View>
      {note ? <Text style={styles.note}>{note}</Text> : null}
      {application.status === "rejected" && application.remarks ? (
        <Notice tone="danger" title={t("Your school’s reason")}>{application.remarks}</Notice>
      ) : null}

      {open ? (
        <View style={styles.details}>
          {[
            [t("Manifesto"), application.manifesto],
            [t("Vision"), application.vision],
            [t("Commitment"), application.commitment],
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

      {failure ? <Notice tone="danger" title={t("Not withdrawn")}>{failure}</Notice> : null}
      {canWithdraw ? (
        <ElectionButton variant="danger" label={t("Withdraw application")} onPress={withdraw} busy={busy} />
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
