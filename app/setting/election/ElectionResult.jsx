import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Trophy } from "../../../assets/icons/Trophy";
import { ElectionScreen, ElectionSummary, Notice, SampleDataNote, SectionTitle } from "../../../components/election/ElectionUi";
import Pill from "../../../components/home/Pill";
import Avatar from "../../../components/ui/Avatar";
import { useNow } from "../../../hooks/useNow";
import { getElection, resolveElectionId, useElectionSession } from "../../../mocks/electionSession";
import { resultsResponse } from "../../../mocks/elections";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { toElectionSummary, toResults } from "../../../utils/electionScreens";

const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const pct = (share) => `${Math.round(share * 1000) / 10}%`;

/**
 * An election's results: turnout, then each position's candidates from most
 * votes to fewest, with the winners marked. Runs on sample data for now
 * (mocks/elections.js).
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
  const now = useNow(60000);
  const session = useElectionSession();
  const params = useLocalSearchParams();
  const electionId = resolveElectionId(params.electionId, "results", session);
  const raw = getElection(electionId, session);
  const election = useMemo(() => toElectionSummary(raw, now), [raw, now]);
  const results = useMemo(() => toResults(resultsResponse[electionId]), [electionId]);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  return (
    <ElectionScreen title="Results" onBack={goBack}>
      <SampleDataNote />
      <ElectionSummary election={election} />
      {!results || !raw?.results_published ? (
        <Notice tone="info" title="Results aren’t out yet">
          Your school publishes the results once voting closes and the count is checked. You’ll get a notification.
        </Notice>
      ) : (
        <>
          <Turnout turnout={results.turnout} final={results.final} />
          {results.positions.map((position) => (
            <PositionResult key={position.id} position={position} />
          ))}
        </>
      )}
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
        <Text style={styles.label}>Turnout</Text>
        <Pill
          label={final ? "Final results" : "Provisional"}
          color={final ? c.successText : c.warnText}
          backgroundColor={final ? c.successSoft : c.warnSoft}
        />
      </View>
      <Text style={styles.big}>{`${turnout.percent}%`}</Text>
      <View
        style={styles.track}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Turnout"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(turnout.percent) }}
      >
        <View style={[styles.fill, { width: `${Math.min(100, turnout.percent)}%` }]} />
      </View>
      <Text style={styles.note}>{`${fmt(turnout.voted)} of ${fmt(turnout.eligible)} eligible students voted`}</Text>
    </View>
  );
}

/** One position: its candidates by votes, a bar each, and the winners marked. */
function PositionResult({ position }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <SectionTitle title={position.name} caption={`${fmt(position.totalVotes)} votes`} />
      {position.tieToResolve ? (
        <Notice tone="warn" title="Tie">Your school is resolving a tie for this position.</Notice>
      ) : null}
      {position.candidates.map((candidate) => (
        <View
          key={candidate.id}
          style={styles.candidate}
          accessible
          accessibilityLabel={`${candidate.name}, ${fmt(candidate.votes)} votes, ${pct(candidate.share)}${candidate.winner ? ", elected" : ""}`}
        >
          <View style={styles.row}>
            <View style={styles.who}>
              <Avatar initials={candidate.initials} size={36} />
              <Text style={[styles.name, candidate.winner && styles.nameWinner]} numberOfLines={1}>
                {candidate.name}
              </Text>
              {candidate.winner ? (
                <Pill label="Elected" color={c.successText} backgroundColor={c.successSoft} icon={<Trophy width={12} height={12} color={c.successText} />} />
              ) : null}
            </View>
            <Text style={styles.votes}>{pct(candidate.share)}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${candidate.share * 100}%` }, !candidate.winner && styles.fillOther]} />
          </View>
          <Text style={styles.note}>{`${fmt(candidate.votes)} ${candidate.votes === 1 ? "vote" : "votes"}`}</Text>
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
    name: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textPrimary, flexShrink: 1 },
    nameWinner: { fontFamily: "Poppins_700Bold" },
    votes: { fontFamily: "Poppins_700Bold", fontSize: 14, color: c.textPrimary, fontVariant: ["tabular-nums"] },
  });
};
