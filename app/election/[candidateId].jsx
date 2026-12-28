import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Skeleton } from "moti/skeleton";
import { useSelector } from "react-redux";
import { ElectionButton, ElectionScreen, Notice, TextLink } from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import Avatar from "../../components/ui/Avatar";
import { useElectionBallot } from "../../hooks/api/election/useElectionBallot";
import { useStudentElections } from "../../hooks/api/election/useStudentElections";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { findCandidate, toBallot } from "../../utils/electionScreens";
import { getApiErrorMessage } from "../../utils/safe";
import { t } from "../../i18n/t";

/**
 * A candidate's profile: who they are, the position they stand for, and
 * their manifesto, vision and commitment in full. Opened from the ballot.
 * Read from the election's ballot (the same query the ballot screen uses).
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
  const params = useLocalSearchParams();
  const electionId = typeof params.electionId === "string" ? params.electionId : null;
  const authUser = useSelector((state) => state.auth.user);
  const electionsQuery = useStudentElections(authUser?.id);
  const ballotQuery = useElectionBallot(electionId);
  const election = (Array.isArray(electionsQuery.data?.data) ? electionsQuery.data.data : []).find((e) => e?.election_id === electionId) ?? null;
  const ballot = useMemo(() => toBallot(ballotQuery.data?.data), [ballotQuery.data]);
  const candidate = findCandidate(ballot, params.candidateId);
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace({ pathname: "/election/ElectionVoting", params: { electionId } });

  if (ballotQuery.isPending && electionId) {
    const mode = c.scheme;
    return (
      <ElectionScreen title={t("Candidate")} onBack={goBack}>
        <View style={styles.hero}>
          <Skeleton colorMode={mode} width={88} height={88} radius="round" />
          <Skeleton colorMode={mode} width={180} height={28} radius={8} />
        </View>
        <Skeleton colorMode={mode} width="100%" height={140} radius={16} />
      </ElectionScreen>
    );
  }

  if (ballotQuery.isError && !ballotQuery.data) {
    return (
      <ElectionScreen title={t("Candidate")} onBack={goBack}>
        <Notice tone="danger" title={t("Couldn’t load this candidate")} action={<TextLink label={t("Try again")} onPress={() => ballotQuery.refetch()} />}>
          {getApiErrorMessage(ballotQuery.error, t("Check your connection and try again."))}
        </Notice>
      </ElectionScreen>
    );
  }

  if (!candidate) {
    return (
      <ElectionScreen title={t("Candidate")} onBack={goBack}>
        <Notice tone="info" title={t("Candidate not found")}>{t("This candidate isn’t on the ballot any more. They may have withdrawn.")}</Notice>
      </ElectionScreen>
    );
  }

  const sections = [
    { title: t("Manifesto"), text: candidate.manifesto },
    { title: t("Vision"), text: candidate.vision },
    { title: t("Commitment"), text: candidate.commitment },
  ].filter((s) => s.text);

  return (
    <ElectionScreen title={t("Candidate")} onBack={goBack} footer={<ElectionButton variant="outline" label={t("Back to the ballot")} onPress={goBack} />}>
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
