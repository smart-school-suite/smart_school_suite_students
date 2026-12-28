import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import { Trophy } from "../../../assets/icons/Trophy";
import { ElectionScreen, ElectionSummary, Notice, SectionTitle, TextLink } from "../../../components/election/ElectionUi";
import Pill from "../../../components/home/Pill";
import Avatar from "../../../components/ui/Avatar";
import { useElectionResults } from "../../../hooks/api/election/useElectionResults";
import { useStudentElections } from "../../../hooks/api/election/useStudentElections";
import { useNow } from "../../../hooks/useNow";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { toElectionSummary, toResults } from "../../../utils/electionScreens";
import { getApiErrorMessage } from "../../../utils/safe";
import { dateLocale, t, tn } from "../../../i18n/t";

const fmt = (n) => Number(n || 0).toLocaleString(dateLocale());
const pct = (share) => `${Math.round(share * 1000) / 10}%`;

/**
 * An election's results: turnout, then each position's candidates from most
 * votes to fewest, with the winners and the student's own choices marked.
 * Opened for one election (electionId), or from Settings, where it shows the
 * latest published results and lets the student switch to earlier ones.
 */
export default function ElectionResultScreen() {
  return (
    <ThemeScope>
      <ElectionResultContent />
    </ThemeScope>
  );
}

function ElectionResultContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const now = useNow(60000);
  const params = useLocalSearchParams();
  const authUser = useSelector((state) => state.auth.user);
  const electionsQuery = useStudentElections(authUser?.id);
  const elections = useMemo(
    () => (Array.isArray(electionsQuery.data?.data) ? electionsQuery.data.data : []),
    [electionsQuery.data],
  );
  // Newest first (the API sorts by voting start).
  const published = useMemo(() => elections.filter((e) => e?.results_published), [elections]);

  const [picked, setPicked] = useState(null);
  const electionId =
    picked ?? (typeof params.electionId === "string" ? params.electionId : null) ?? published[0]?.election_id ?? null;
  const raw = elections.find((e) => e?.election_id === electionId) ?? null;
  const election = useMemo(() => toElectionSummary(raw, now), [raw, now]);
  // The API refuses results before they are published, so don't ask until then.
  const resultsQuery = useElectionResults(electionId, Boolean(raw?.results_published));
  const results = useMemo(() => toResults(resultsQuery.data?.data), [resultsQuery.data]);
  const others = published.filter((e) => e.election_id !== electionId);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  const [refreshing, setRefreshing] = useState(false);
  const { refetch: refetchElections } = electionsQuery;
  const { refetch: refetchResults } = resultsQuery;
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchElections(), raw?.results_published ? refetchResults() : null]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchElections, refetchResults, raw?.results_published]);
  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textSecondary} colors={[c.primary]} />
  );
  const mode = c.scheme;

  let body;
  if (electionsQuery.isPending && authUser?.id) {
    body = (
      <>
        <Skeleton colorMode={mode} width="100%" height={150} radius={20} />
        <Skeleton colorMode={mode} width="100%" height={140} radius={20} />
      </>
    );
  } else if (electionsQuery.isError && !electionsQuery.data) {
    body = (
      <Notice tone="danger" title={t("Couldn’t load your elections")} action={<TextLink label={t("Try again")} onPress={refresh} />}>
        {getApiErrorMessage(electionsQuery.error, t("Check your connection and try again."))}
      </Notice>
    );
  } else if (!electionId) {
    body = (
      <Notice tone="info" title={t("No results yet")}>{t("When your school publishes the results of an election you took part in, they appear here. You’ll get a notification.")}</Notice>
    );
  } else if (!raw) {
    body = (
      <Notice tone="warn" title={t("This election isn’t open to you")}>{t("It may have been cancelled, or your school hasn’t included your class in it.")}</Notice>
    );
  } else if (!raw.results_published) {
    body = (
      <>
        <ElectionSummary election={election} />
        <Notice tone="info" title={t("Results aren’t out yet")}>{t("Your school publishes the results once voting closes and the count is checked. You’ll get a notification.")}</Notice>
      </>
    );
  } else if (resultsQuery.isPending) {
    body = (
      <>
        <ElectionSummary election={election} />
        <Skeleton colorMode={mode} width="100%" height={140} radius={20} />
        <Skeleton colorMode={mode} width="100%" height={200} radius={20} />
      </>
    );
  } else if (resultsQuery.isError && !resultsQuery.data) {
    body = (
      <>
        <ElectionSummary election={election} />
        <Notice tone="danger" title={t("Couldn’t load the results")} action={<TextLink label={t("Try again")} onPress={refresh} />}>
          {getApiErrorMessage(resultsQuery.error, t("Check your connection and try again."))}
        </Notice>
      </>
    );
  } else {
    body = (
      <>
        <ElectionSummary election={election} />
        {results ? <Turnout turnout={results.turnout} final={results.final} /> : null}
        {results?.positions.length ? (
          results.positions.map((position) => <PositionResult key={position.id} position={position} />)
        ) : (
          <Notice tone="info" title={t("No positions")}>{t("This election had no positions to count.")}</Notice>
        )}
      </>
    );
  }

  return (
    <ElectionScreen title={t("Results")} onBack={goBack} refreshControl={refreshControl}>
      {body}
      {others.length ? (
        <View style={styles.others}>
          <SectionTitle title={t("Other results")} />
          {others.map((e) => (
            <Pressable
              key={e.election_id}
              onPress={() => setPicked(e.election_id)}
              accessibilityRole="button"
              accessibilityHint={t("Shows this election’s results")}
              style={({ pressed }) => [styles.other, pressed && styles.otherPressed]}
            >
              <Text style={styles.otherTitle} numberOfLines={2}>
                {e.title || t("Election")}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ElectionScreen>
  );
}

/** How many of the eligible students voted, as a number and a bar. */
function Turnout({ turnout, final }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>{t("Turnout")}</Text>
        <Pill
          label={final ? t("Final results") : t("Provisional")}
          color={final ? c.successText : c.warnText}
          backgroundColor={final ? c.successSoft : c.warnSoft}
        />
      </View>
      <Text style={styles.big}>{`${turnout.percent}%`}</Text>
      <View
        style={styles.track}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t("Turnout")}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(turnout.percent) }}
      >
        <View style={[styles.fill, { width: `${Math.min(100, turnout.percent)}%` }]} />
      </View>
      <Text style={styles.note}>{t("{0} of {1} eligible students voted", [fmt(turnout.voted), fmt(turnout.eligible)])}</Text>
    </View>
  );
}

/** One position: its candidates by votes, a bar each, and the winners marked. */
function PositionResult({ position }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <SectionTitle title={position.name} caption={tn(position.totalVotes, "{0} vote", "{0} votes", [], fmt(position.totalVotes))} />
      {position.tieToResolve ? (
        <Notice tone="warn" title={t("Tie")}>{t("Your school is resolving a tie for this position.")}</Notice>
      ) : null}
      {position.candidates.map((candidate) => (
        <View
          key={candidate.id}
          style={styles.candidate}
          accessible
          accessibilityLabel={`${candidate.name}, ${tn(candidate.votes, "{0} vote", "{0} votes", [], fmt(candidate.votes))}, ${pct(candidate.share)}${candidate.winner ? t(", elected") : ""}${candidate.votedByMe ? t(", your vote") : ""}`}
        >
          <View style={styles.row}>
            <View style={styles.who}>
              <Avatar initials={candidate.initials} size={36} />
              <View style={styles.nameBlock}>
                <Text style={[styles.name, candidate.winner && styles.nameWinner]} numberOfLines={2}>
                  {candidate.name}
                </Text>
                {candidate.winner || candidate.votedByMe ? (
                  <View style={styles.badges}>
                    {candidate.winner ? (
                      <Pill label={t("Elected")} color={c.successText} backgroundColor={c.successSoft} icon={<Trophy width={12} height={12} color={c.successText} />} />
                    ) : null}
                    {candidate.votedByMe ? <Pill label={t("Your vote")} color={c.primaryText} backgroundColor={c.primarySoft} /> : null}
                  </View>
                ) : null}
              </View>
            </View>
            <Text style={styles.votes}>{pct(candidate.share)}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${candidate.share * 100}%` }, !candidate.winner && styles.fillOther]} />
          </View>
          <Text style={styles.note}>{tn(candidate.votes, "{0} vote", "{0} votes", [], fmt(candidate.votes))}</Text>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    card: { gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    big: { fontFamily: "Poppins_700Bold", fontSize: 34, lineHeight: 42, color: c.textPrimary },
    note: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    track: { height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: c.primaryTrack },
    fill: { height: "100%", borderRadius: 4, backgroundColor: c.primary },
    fillOther: { backgroundColor: c.primaryBorder },
    candidate: { gap: 6 },
    who: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
    nameBlock: { flexShrink: 1, gap: 4 },
    badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    name: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textPrimary, flexShrink: 1 },
    nameWinner: { fontFamily: "Poppins_700Bold" },
    votes: { fontFamily: "Poppins_700Bold", fontSize: 14, color: c.textPrimary, fontVariant: ["tabular-nums"] },
    others: { gap: 10 },
    other: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    otherPressed: { backgroundColor: c.pressed },
    otherTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  });
};
