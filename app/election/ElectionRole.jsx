import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import {
  ElectionButton,
  ElectionScreen,
  ElectionSummary,
  Notice,
  SectionTitle,
  TextLink,
  toneColors,
} from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import { useElectionRoles, useMyElectionApplications } from "../../hooks/api/election/useElectionRoles";
import { useStudentElections } from "../../hooks/api/election/useStudentElections";
import { useNow } from "../../hooks/useNow";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { APPLICATION_STATUS, activeApplicationFor, toElectionSummary, toPositions } from "../../utils/electionScreens";
import RichContent from "../../components/ui/RichContent";
import { t, tn } from "../../i18n/t";

/**
 * An election's positions: what each one does, its seats and term, and how
 * many have applied. While applications are open the student can apply for
 * one; once voting opens the screen leads to the ballot, and to the results
 * at the end. The election, its positions and the student's application come
 * from the API.
 */
export default function ElectionRoleScreen() {
  return (
    <ThemeScope>
      <ElectionRoleContent />
    </ThemeScope>
  );
}

function ElectionRoleContent() {
  const router = useRouter();
  const c = useColors();
  const now = useNow(60000);
  const params = useLocalSearchParams();
  const electionId = typeof params.electionId === "string" ? params.electionId : null;
  const authUser = useSelector((state) => state.auth.user);

  const electionsQuery = useStudentElections(authUser?.id);
  const rolesQuery = useElectionRoles(electionId);
  const applicationsQuery = useMyElectionApplications(electionId);

  const raw = useMemo(
    () => (Array.isArray(electionsQuery.data?.data) ? electionsQuery.data.data : []).find((e) => e?.election_id === electionId) ?? null,
    [electionsQuery.data, electionId],
  );
  const election = useMemo(() => toElectionSummary(raw, now), [raw, now]);
  const positions = useMemo(() => toPositions(rolesQuery.data?.data), [rolesQuery.data]);
  const myApplications = useMemo(
    () => (Array.isArray(applicationsQuery.data?.data) ? applicationsQuery.data.data : []),
    [applicationsQuery.data],
  );
  const myApplication = activeApplicationFor(myApplications, electionId);
  // Newest first, so this is the student's latest application for each position.
  const statusFor = (positionId) => myApplications.find((a) => a?.position?.id === positionId)?.application_status ?? null;
  const canApply = Boolean(raw?.application_open && raw?.can_apply);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Home"));

  const [refreshing, setRefreshing] = useState(false);
  const { refetch: refetchElections } = electionsQuery;
  const { refetch: refetchRoles } = rolesQuery;
  const { refetch: refetchApplications } = applicationsQuery;
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchElections(), refetchRoles(), refetchApplications()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchElections, refetchRoles, refetchApplications]);

  const apply = (position) =>
    router.push({ pathname: "/election/ApplicationForm", params: { electionId, roleId: position.id } });

  let footer = null;
  if (election?.phase === "vote") {
    footer = <ElectionButton label={t("Go to the ballot")} onPress={() => router.push({ pathname: "/election/ElectionVoting", params: { electionId } })} />;
  } else if (election?.phase === "voted") {
    footer = <ElectionButton variant="outline" label={t("See your ballot")} onPress={() => router.push({ pathname: "/election/ElectionVoting", params: { electionId } })} />;
  } else if (election?.phase === "results") {
    footer = <ElectionButton variant="outline" label={t("See the results")} onPress={() => router.push({ pathname: "/setting/election/ElectionResult", params: { electionId } })} />;
  }

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textSecondary} colors={[c.primary]} />
  );
  const loadingElection = electionsQuery.isPending && !!authUser?.id;
  const retry = <TextLink label={t("Try again")} onPress={refresh} />;

  if (!electionId) {
    return (
      <ElectionScreen title={t("Positions")} onBack={goBack}>
        <Notice tone="warn" title={t("No election chosen")}>{t("Open an election from Home to see its positions.")}</Notice>
      </ElectionScreen>
    );
  }

  return (
    <ElectionScreen title={t("Positions")} onBack={goBack} footer={footer} refreshControl={refreshControl}>
      {loadingElection ? (
        <LoadingBlock height={150} />
      ) : electionsQuery.isError && !electionsQuery.data ? (
        <Notice tone="danger" title={t("Couldn’t load this election")} action={retry}>{t("Check your connection and try again.")}</Notice>
      ) : !raw ? (
        <Notice tone="warn" title={t("This election isn’t open to you")}>{t("It may have been cancelled, or your school hasn’t included your class in it.")}</Notice>
      ) : (
        <ElectionSummary election={election} />
      )}

      {raw ? (
        myApplication ? (
          <Notice
            tone={myApplication.application_status === "approved" ? "success" : "info"}
            title={t("You applied for {0}", [myApplication.position?.name ?? t("a position")])}
            action={<TextLink label={t("View my applications")} onPress={() => router.push("/setting/election/Application")} />}
          >
            {myApplication.application_status === "approved"
              ? t("Your application was approved: you are a candidate in this election.")
              : t("Your school is reviewing it. You can apply for one position per election.")}
          </Notice>
        ) : canApply ? (
          <Notice tone="info" title={t("Choose the position you want to stand for")}>{t("You can apply for one position in this election. Your school reviews every application before it reaches the ballot.")}</Notice>
        ) : election?.phase === "apply" ? (
          <Notice tone="warn" title={t("You can’t stand in this election")}>{t("Your school hasn’t opened applications in this election to your class. You can still vote when voting opens.")}</Notice>
        ) : election?.phase === "soon" ? (
          <Notice tone="info" title={t("Applications are closed")}>{t("Candidates are being confirmed. Their names will be on the ballot when voting opens.")}</Notice>
        ) : null
      ) : null}

      <SectionTitle title={t("Positions")} caption={rolesQuery.data ? t("{0} open", [positions.length]) : undefined} />
      {rolesQuery.isPending ? (
        <>
          <LoadingBlock height={130} />
          <LoadingBlock height={130} />
        </>
      ) : rolesQuery.isError && !rolesQuery.data ? (
        <Notice tone="danger" title={t("Couldn’t load the positions")} action={retry}>{t("Check your connection and try again.")}</Notice>
      ) : positions.length ? (
        positions.map((position) => (
          <PositionCard
            key={position.id}
            position={position}
            phase={election?.phase}
            applied={statusFor(position.id)}
            onApply={canApply && !myApplication && !statusFor(position.id) && !applicationsQuery.isPending ? () => apply(position) : null}
          />
        ))
      ) : (
        <Notice tone="info" title={t("No positions yet")}>{t("Your school hasn’t set up the positions for this election.")}</Notice>
      )}
    </ElectionScreen>
  );
}

/** A grey placeholder card while something loads. */
function LoadingBlock({ height }) {
  const c = useColors();
  return <Skeleton colorMode={c.scheme === "dark" ? "dark" : "light"} width="100%" height={height} radius={20} />;
}

/** One position: name, seats, term, what the role does, how many applied, and Apply. */
function PositionCard({ position, phase, applied, onApply }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const count =
    phase === "apply"
      ? tn(position.applicants, "{0} application so far", "{0} applications so far")
      : tn(position.candidates, "{0} candidate", "{0} candidates");
  const status = applied ? APPLICATION_STATUS[applied] : null;
  return (
    <View style={[styles.card, applied && styles.cardMine]}>
      <View style={styles.cardTop}>
        <Text style={styles.name} accessibilityRole="header">
          {position.name}
        </Text>
        <Pill label={position.seatsLabel} color={c.textSecondary} backgroundColor={c.chip} />
      </View>
      {position.description ? <RichContent html={position.description} style={styles.description} gap={6} /> : null}
      <View style={styles.meta}>
        {position.term ? <Text style={styles.metaText}>{position.term}</Text> : null}
        <Text style={styles.metaText}>{count}</Text>
      </View>
      {status ? (
        <Pill label={t("Your application · {0}", [status.label])} {...toneColors(c, status.tone)} />
      ) : onApply ? (
        <ElectionButton label={t("Apply for this position")} onPress={onApply} accessibilityLabel={t("Apply for {0}", [position.name])} />
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 10, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    cardMine: { borderColor: c.primaryBorder },
    cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    name: { flex: 1, fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    meta: { gap: 2 },
    metaText: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 18, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  });
