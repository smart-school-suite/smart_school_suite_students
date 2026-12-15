import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ElectionButton, ElectionScreen, Notice, SampleDataNote } from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import Avatar from "../../components/ui/Avatar";
import { getBallot, getElection, resolveElectionId, useElectionSession } from "../../mocks/electionSession";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { findCandidate, toBallot } from "../../utils/electionScreens";

/**
 * A candidate's profile: who they are, the position they stand for, and
 * their manifesto, vision and commitment in full. Opened from the ballot.
 * Runs on sample data for now (mocks/elections.js).
 */
export default function CandidateDetailScreen() {
  return (
    <ThemeScope>
      <CandidateContent />
    </ThemeScope>
  );
}

function CandidateContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const session = useElectionSession();
  const params = useLocalSearchParams();
  const electionId = resolveElectionId(params.electionId, "vote", session);
  const election = getElection(electionId, session);
  const ballot = useMemo(() => toBallot(getBallot(electionId)), [electionId]);
  const candidate = findCandidate(ballot, params.candidateId);
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace({ pathname: "/election/ElectionVoting", params: { electionId } });

  if (!candidate) {
    return (
      <ElectionScreen title="Candidate" onBack={goBack}>
        <SampleDataNote />
        <Notice tone="info" title="Candidate not found">
          This candidate isn’t on the ballot any more. They may have withdrawn.
        </Notice>
      </ElectionScreen>
    );
  }

  const sections = [
    { title: "Manifesto", text: candidate.manifesto },
    { title: "Vision", text: candidate.vision },
    { title: "Commitment", text: candidate.commitment },
  ].filter((s) => s.text);

  return (
    <ElectionScreen title="Candidate" onBack={goBack} footer={<ElectionButton variant="outline" label="Back to the ballot" onPress={goBack} />}>
      <SampleDataNote />
      <View style={styles.hero}>
        <Avatar initials={candidate.initials} size={88} accessibilityLabel={candidate.name} />
        <Text style={styles.name} accessibilityRole="header">
          {candidate.name}
        </Text>
        <Pill label={`For ${candidate.positionName}`} color={c.primaryText} backgroundColor={c.primarySoft} style={styles.center} />
        {election?.title ? <Text style={styles.election}>{election.title}</Text> : null}
      </View>
      {sections.map((s) => (
        <View key={s.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{s.title}</Text>
          <Text style={styles.sectionText}>{s.text}</Text>
        </View>
      ))}
    </ElectionScreen>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    hero: { alignItems: "center", gap: 8, paddingVertical: 8 },
    center: { alignSelf: "center" },
    name: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary, textAlign: "center", marginTop: 4 },
    election: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted, textAlign: "center" },
    section: { gap: 6, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 13, letterSpacing: 0.4, textTransform: "uppercase", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    sectionText: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.textPrimary },
  });
