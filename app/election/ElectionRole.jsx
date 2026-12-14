import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  ElectionButton,
  ElectionScreen,
  ElectionSummary,
  Notice,
  SampleDataNote,
  SectionTitle,
  TextLink,
  toneColors,
} from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import { useNow } from "../../hooks/useNow";
import {
  getElection,
  getElectionRoles,
  getMyApplications,
  resolveElectionId,
  useElectionSession,
} from "../../mocks/electionSession";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { APPLICATION_STATUS, activeApplicationFor, toElectionSummary, toPositions } from "../../utils/electionScreens";

/**
 * An election's positions: what each one does, its seats and term, and how
 * many have applied. While applications are open the student can apply for
 * one; once voting opens the screen leads to the ballot, and to the results
 * at the end. Runs on sample data (mocks/elections.js) for now.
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
  const now = useNow(60000);
  const session = useElectionSession();
  const params = useLocalSearchParams();
  const electionId = resolveElectionId(params.electionId, "apply", session);
  const raw = getElection(electionId, session);
  const election = useMemo(() => toElectionSummary(raw, now), [raw, now]);
  const positions = useMemo(() => toPositions(getElectionRoles(electionId)), [electionId]);
  const myApplication = activeApplicationFor(getMyApplications(session), electionId);
  const canApply = Boolean(raw?.application_open && raw?.can_apply);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Home"));

  const apply = (position) =>
    router.push({ pathname: "/election/ApplicationForm", params: { electionId, roleId: position.id } });

  let footer = null;
  if (election?.phase === "vote") {
    footer = <ElectionButton label="Go to the ballot" onPress={() => router.push({ pathname: "/election/ElectionVoting", params: { electionId } })} />;
  } else if (election?.phase === "voted") {
    footer = <ElectionButton variant="outline" label="See your ballot" onPress={() => router.push({ pathname: "/election/ElectionVoting", params: { electionId } })} />;
  } else if (election?.phase === "results") {
    footer = <ElectionButton variant="outline" label="See the results" onPress={() => router.push({ pathname: "/setting/election/ElectionResult", params: { electionId } })} />;
  }

  return (
    <ElectionScreen title="Positions" onBack={goBack} footer={footer}>
      <SampleDataNote />
      <ElectionSummary election={election} />

      {myApplication ? (
        <Notice
          tone={myApplication.application_status === "approved" ? "success" : "info"}
          title={`You applied for ${myApplication.position?.name ?? "a position"}`}
          action={<TextLink label="View my applications" onPress={() => router.push("/setting/election/Application")} />}
        >
          {myApplication.application_status === "approved"
            ? "Your application was approved: you are a candidate in this election."
            : "Your school is reviewing it. You can apply for one position per election."}
        </Notice>
      ) : canApply ? (
        <Notice tone="info" title="Choose the position you want to stand for">
          You can apply for one position in this election. Your school reviews every application before it reaches the ballot.
        </Notice>
      ) : election?.phase === "apply" ? (
        <Notice tone="warn" title="You can’t stand in this election">
          Your school hasn’t opened applications in this election to your class. You can still vote when voting opens.
        </Notice>
      ) : election?.phase === "soon" ? (
        <Notice tone="info" title="Applications are closed">
          Candidates are being confirmed. Their names will be on the ballot when voting opens.
        </Notice>
      ) : null}

      <SectionTitle title="Positions" caption={`${positions.length} open`} />
      {positions.map((position) => (
        <PositionCard
          key={position.id}
          position={position}
          phase={election?.phase}
          applied={myApplication?.position?.id === position.id ? myApplication.application_status : null}
          onApply={canApply && !myApplication ? () => apply(position) : null}
        />
      ))}
      {!positions.length ? (
        <Notice tone="info" title="No positions yet">Your school hasn’t set up the positions for this election.</Notice>
      ) : null}
    </ElectionScreen>
  );
}

/** One position: name, seats, term, what the role does, how many applied, and Apply. */
function PositionCard({ position, phase, applied, onApply }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const count =
    phase === "apply"
      ? `${position.applicants} ${position.applicants === 1 ? "application" : "applications"} so far`
      : `${position.candidates} ${position.candidates === 1 ? "candidate" : "candidates"}`;
  const status = applied ? APPLICATION_STATUS[applied] : null;
  return (
    <View style={[styles.card, applied && styles.cardMine]}>
      <View style={styles.cardTop}>
        <Text style={styles.name} accessibilityRole="header">
          {position.name}
        </Text>
        <Pill label={position.seatsLabel} color={c.textSecondary} backgroundColor={c.chip} />
      </View>
      {position.description ? <Text style={styles.description}>{position.description}</Text> : null}
      <View style={styles.meta}>
        {position.term ? <Text style={styles.metaText}>{position.term}</Text> : null}
        <Text style={styles.metaText}>{count}</Text>
      </View>
      {status ? (
        <Pill label={`Your application · ${status.label}`} {...toneColors(c, status.tone)} />
      ) : onApply ? (
        <ElectionButton label="Apply for this position" onPress={onApply} accessibilityLabel={`Apply for ${position.name}`} />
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
