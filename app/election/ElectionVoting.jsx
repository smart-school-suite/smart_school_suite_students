import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import {
  ElectionButton,
  ElectionScreen,
  ElectionSummary,
  Notice,
  SampleDataNote,
  SectionTitle,
  TextLink,
} from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import Avatar from "../../components/ui/Avatar";
import { useNow } from "../../hooks/useNow";
import {
  castVote,
  getBallot,
  getElection,
  getMyBallot,
  resolveElectionId,
  useElectionSession,
} from "../../mocks/electionSession";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import {
  ballotReview,
  dateTime,
  toBallot,
  toElectionSummary,
  toggleChoice,
  toVoteRequest,
} from "../../utils/electionScreens";

/**
 * The ballot: one position at a time, choose a candidate (or up to the
 * position's seats), skip a position if you want, read your choices back,
 * then submit once. After voting the screen shows what you chose. Runs on
 * sample data for now (mocks/elections.js).
 */
export default function ElectionVotingScreen() {
  return (
    <ThemeScope>
      <ElectionVotingContent />
    </ThemeScope>
  );
}

function ElectionVotingContent() {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const now = useNow(60000);
  const session = useElectionSession();
  const params = useLocalSearchParams();
  const electionId = resolveElectionId(params.electionId, "vote", session);
  const raw = getElection(electionId, session);
  const election = useMemo(() => toElectionSummary(raw, now), [raw, now]);
  const ballot = useMemo(() => toBallot(getBallot(electionId)), [electionId]);
  const myBallot = getMyBallot(electionId, session);
  const alreadyVoted = Object.keys(myBallot.votes ?? {}).length > 0;

  const [index, setIndex] = useState(0); // ballot.length = the review step
  const [selection, setSelection] = useState({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const scrollRef = useRef(null);
  const toTop = () => scrollRef.current?.scrollTo({ y: 0, animated: false });
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/Home"));
  const openProfile = (candidate) =>
    router.push({ pathname: "/election/[candidateId]", params: { candidateId: candidate.id, electionId } });

  // Already voted: what they chose, read only.
  if (alreadyVoted) {
    return (
      <ElectionScreen title="Your ballot" onBack={leave} footer={<ElectionButton variant="outline" label="Done" onPress={leave} />}>
        <SampleDataNote />
        <ElectionSummary election={election} />
        <Notice tone="success" title="Your vote is in">
          {`Submitted ${dateTime(myBallot.voted_at) || "earlier"}. Votes can’t be changed once they are cast. Results come out when your school publishes them.`}
        </Notice>
        <ReviewList review={ballotReview(ballot, myBallot.votes)} onProfile={openProfile} />
      </ElectionScreen>
    );
  }

  // Voting not open (yet, or any more).
  if (!raw?.voting_open || !raw?.can_vote || !ballot.length) {
    const title = !raw?.can_vote
      ? "You can’t vote in this election"
      : !ballot.length
        ? "The ballot isn’t ready"
        : election?.phase === "results"
          ? "Voting has closed"
          : "Voting hasn’t opened yet";
    const message = !raw?.can_vote
      ? "Your school hasn’t included your class among this election’s voters."
      : !ballot.length
        ? "Candidates are still being confirmed. Check back when voting opens."
        : election?.phase === "results"
          ? "This election is over."
          : election?.countdown ?? "You’ll get a notification when voting opens.";
    return (
      <ElectionScreen title="Ballot" onBack={leave}>
        <SampleDataNote />
        <ElectionSummary election={election} />
        <Notice tone="info" title={title}>{message}</Notice>
      </ElectionScreen>
    );
  }

  const reviewing = index >= ballot.length;
  const position = ballot[Math.min(index, ballot.length - 1)];
  const chosen = selection[position.id] ?? [];
  const review = ballotReview(ballot, selection);
  const votesChosen = review.reduce((n, r) => n + r.chosen.length, 0);

  const go = (to) => {
    setIndex(to);
    setFailure(null);
    toTop();
  };
  const back = () => (index > 0 ? go(index - 1) : leave());

  const submit = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await castVote(toVoteRequest(electionId, selection));
    } catch (error) {
      setFailure(error?.message ?? "Your ballot couldn’t be submitted. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const confirmSubmit = () => {
    const skipped = review.filter((r) => !r.chosen.length).length;
    Alert.alert(
      "Submit your ballot?",
      `${skipped ? `You skipped ${skipped} ${skipped === 1 ? "position" : "positions"}. ` : ""}Your vote can’t be changed after you submit it.`,
      [
        { text: "Not yet", style: "cancel" },
        { text: "Submit", style: "default", onPress: submit },
      ],
    );
  };

  const footer = reviewing ? (
    <>
      <ElectionButton label="Submit ballot" onPress={confirmSubmit} busy={busy} disabled={!votesChosen} />
      <ElectionButton variant="outline" label="Back" onPress={back} disabled={busy} />
    </>
  ) : (
    <View style={styles.footerRow}>
      <View style={styles.footerSmall}>
        <ElectionButton variant="outline" label={index > 0 ? "Back" : "Cancel"} onPress={back} />
      </View>
      <View style={styles.footerBig}>
        <ElectionButton
          label={!chosen.length ? "Skip this position" : index === ballot.length - 1 ? "Review ballot" : "Next position"}
          variant={chosen.length ? "solid" : "outline"}
          onPress={() => go(index + 1)}
        />
      </View>
    </View>
  );

  return (
    <ElectionScreen title={reviewing ? "Review your ballot" : "Ballot"} onBack={back} footer={footer} scrollRef={scrollRef}>
      <SampleDataNote />
      <Progress ballot={ballot} index={index} selection={selection} onJump={(i) => go(i)} />

      {reviewing ? (
        <>
          <Text style={styles.lead}>Check your choices. Tap Change to go back to a position.</Text>
          <ReviewList review={review} onChange={(i) => go(i)} onProfile={openProfile} />
          {!votesChosen ? (
            <Notice tone="warn" title="You haven’t chosen anyone">Choose at least one candidate to submit your ballot.</Notice>
          ) : null}
          {failure ? <Notice tone="danger" title="Not submitted">{failure}</Notice> : null}
        </>
      ) : (
        <>
          <View style={styles.positionHead}>
            <Text style={styles.election}>{election?.title}</Text>
            <Text style={styles.positionName} accessibilityRole="header">
              {position.name}
            </Text>
            {position.description ? <Text style={styles.positionText}>{position.description}</Text> : null}
            <Pill
              label={`${position.chooseLabel}${position.seats > 1 ? ` · ${chosen.length} chosen` : ""}`}
              color={position.seats > 1 && chosen.length >= position.seats ? styles.full.color : styles.choose.color}
              backgroundColor={styles.choose.backgroundColor}
            />
          </View>
          <View style={styles.list} accessibilityRole={position.seats > 1 ? undefined : "radiogroup"}>
            {position.candidates.map((candidate) => (
              <CandidateOption
                key={candidate.id}
                candidate={candidate}
                multiple={position.seats > 1}
                selected={chosen.includes(candidate.id)}
                full={position.seats > 1 && chosen.length >= position.seats && !chosen.includes(candidate.id)}
                onToggle={() => setSelection((s) => toggleChoice(s, position, candidate.id))}
                onProfile={() => openProfile(candidate)}
              />
            ))}
          </View>
        </>
      )}
    </ElectionScreen>
  );
}

/** One dot per position (filled once chosen) and a "Review" dot; each jumps there. */
function Progress({ ballot, index, selection, onJump }) {
  const styles = useThemedStyles(makeStyles);
  const reviewing = index >= ballot.length;
  return (
    <View style={styles.progress}>
      <Text style={styles.progressText}>
        {reviewing ? "Review" : `Position ${index + 1} of ${ballot.length}`}
      </Text>
      <View style={styles.dots}>
        {ballot.map((p, i) => (
          <Pressable
            key={p.id}
            onPress={() => onJump(i)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${p.name}${(selection[p.id] ?? []).length ? ", chosen" : ""}`}
            style={[
              styles.dot,
              (selection[p.id] ?? []).length > 0 && styles.dotDone,
              i === index && styles.dotHere,
            ]}
          />
        ))}
        <View style={[styles.dot, styles.dotReview, reviewing && styles.dotHere]} />
      </View>
    </View>
  );
}

/** A candidate to choose: initials, name, the start of their manifesto, and a radio or check box. */
function CandidateOption({ candidate, multiple, selected, full, onToggle, onProfile }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={full ? undefined : onToggle}
      accessibilityRole={multiple ? "checkbox" : "radio"}
      accessibilityState={{ checked: selected, disabled: full }}
      accessibilityLabel={`${candidate.name}${full ? ", all seats chosen" : ""}`}
      style={({ pressed }) => [styles.option, selected && styles.optionOn, full && styles.optionFull, pressed && !full && styles.optionPressed]}
    >
      <View style={styles.optionTop}>
        <Avatar initials={candidate.initials} size={48} accessibilityLabel={candidate.name} />
        <View style={styles.optionName}>
          <Text style={styles.name}>{candidate.name}</Text>
          <TextLink label="View profile" onPress={onProfile} accessibilityLabel={`View ${candidate.name}’s profile`} />
        </View>
        <View style={[multiple ? styles.check : styles.radio, selected && styles.markOn]}>
          {selected ? (
            multiple ? <CheckFilled width={14} height={14} color="#ffffff" /> : <View style={styles.radioDot} />
          ) : null}
        </View>
      </View>
      {candidate.manifesto ? (
        <Text style={styles.manifesto} numberOfLines={3}>
          {candidate.manifesto}
        </Text>
      ) : null}
      {selected ? (
        <Text style={[styles.picked, { color: c.scheme === "dark" ? c.primaryText : c.primary }]}>
          {multiple ? "Chosen" : "Your choice"}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Each position with the candidates chosen (or "No vote"), and Change when editable. */
function ReviewList({ review, onChange, onProfile }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.list}>
      {review.map(({ position, chosen }, i) => (
        <View key={position.id} style={styles.reviewCard}>
          <View style={styles.reviewHead}>
            <SectionTitle title={position.name} />
            {onChange ? <TextLink label="Change" onPress={() => onChange(i)} accessibilityLabel={`Change ${position.name}`} /> : null}
          </View>
          {chosen.length ? (
            chosen.map((candidate) => (
              <Pressable
                key={candidate.id}
                onPress={() => onProfile(candidate)}
                accessibilityRole="button"
                accessibilityHint="Opens their profile"
                style={styles.reviewRow}
              >
                <Avatar initials={candidate.initials} size={36} accessibilityLabel={candidate.name} />
                <Text style={styles.reviewName}>{candidate.name}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.skipped}>No vote for this position</Text>
          )}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    lead: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    footerRow: { flexDirection: "row", gap: 10 },
    footerSmall: { flex: 2 },
    footerBig: { flex: 3 },

    progress: { gap: 8 },
    progressText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.4, color: muted },
    dots: { flexDirection: "row", gap: 6 },
    dot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: c.primaryTrack },
    dotDone: { backgroundColor: c.primaryBorder },
    dotReview: { flex: 0.6, backgroundColor: c.chip },
    dotHere: { backgroundColor: c.primary },

    positionHead: { gap: 6 },
    election: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    positionName: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary },
    positionText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    choose: { color: c.primaryText, backgroundColor: c.primarySoft },
    full: { color: c.successText },

    list: { gap: 12 },
    option: { gap: 10, padding: 14, borderRadius: 20, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.card },
    optionOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    optionFull: { opacity: 0.5 },
    optionPressed: { backgroundColor: c.pressed },
    optionTop: { flexDirection: "row", alignItems: "center", gap: 12 },
    optionName: { flex: 1, gap: 2 },
    name: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    manifesto: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    picked: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
    radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.border, alignItems: "center", justifyContent: "center" },
    check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: c.border, alignItems: "center", justifyContent: "center" },
    markOn: { borderColor: c.primary, backgroundColor: c.primary },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#ffffff" },

    reviewCard: { gap: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    reviewHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    reviewRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    reviewName: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textPrimary },
    skipped: { fontFamily: "Poppins_400Regular", fontSize: 13, fontStyle: "italic", color: muted },
  });
};
