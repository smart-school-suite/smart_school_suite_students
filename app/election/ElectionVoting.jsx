import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import { Tick } from "../../assets/icons/Tick";
import {
  confirmAction,
  ElectionButton,
  ElectionScreen,
  ElectionSummary,
  Notice,
  SectionTitle,
  TextLink,
} from "../../components/election/ElectionUi";
import Pill from "../../components/home/Pill";
import Avatar from "../../components/ui/Avatar";
import { useCastVote, useElectionBallot, useMyBallot } from "../../hooks/api/election/useElectionBallot";
import { useStudentElections } from "../../hooks/api/election/useStudentElections";
import { useNow } from "../../hooks/useNow";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import {
  ballotReview,
  dateTime,
  toBallot,
  toElectionSummary,
  toggleChoice,
  toVoteRequest,
} from "../../utils/electionScreens";
import { getApiErrorMessage } from "../../utils/safe";
import RichContent from "../../components/ui/RichContent";
import { t, tn } from "../../i18n/t";

/**
 * The ballot: one position at a time, choose a candidate (or up to the
 * position's seats), skip a position if you want, read your choices back,
 * then submit. Afterwards the screen shows what the student chose; while
 * voting is open they can still vote for positions they skipped (the API
 * takes one vote per position). Ballot, votes and submission use the API.
 */
export default function ElectionVotingScreen() {
  return (
    <ThemeScope>
      <ElectionVotingContent />
    </ThemeScope>
  );
}

/** The positions the student has voted for: { positionId: [candidateIds] }, empty ones left out. */
const castVotes = (myBallot) =>
  Object.fromEntries(
    Object.entries(myBallot?.votes && typeof myBallot.votes === "object" ? myBallot.votes : {}).filter(
      ([, ids]) => Array.isArray(ids) && ids.length,
    ),
  );

function ElectionVotingContent() {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const now = useNow(60000);
  const params = useLocalSearchParams();
  const electionId = typeof params.electionId === "string" ? params.electionId : null;
  const authUser = useSelector((state) => state.auth.user);

  const electionsQuery = useStudentElections(authUser?.id);
  const ballotQuery = useElectionBallot(electionId);
  const myBallotQuery = useMyBallot(electionId);
  const castMutation = useCastVote();

  const raw = useMemo(
    () => (Array.isArray(electionsQuery.data?.data) ? electionsQuery.data.data : []).find((e) => e?.election_id === electionId) ?? null,
    [electionsQuery.data, electionId],
  );
  const election = useMemo(() => toElectionSummary(raw, now), [raw, now]);
  const fullBallot = useMemo(() => toBallot(ballotQuery.data?.data), [ballotQuery.data]);
  const myBallot = myBallotQuery.data?.data ?? null;
  const votes = useMemo(() => castVotes(myBallot), [myBallot]);
  const alreadyVoted = Object.keys(votes).length > 0;
  // my-ballot is read fresh for this screen; the elections list may be older.
  const votingOpen = Boolean(myBallot ? myBallot.voting_open : raw?.voting_open);
  const canVote = Boolean(myBallot ? myBallot.can_vote : raw?.can_vote);
  // Positions still open to this student: all of them before the first vote.
  const ballot = useMemo(() => fullBallot.filter((p) => !votes[p.id]), [fullBallot, votes]);

  const [continuing, setContinuing] = useState(false); // voting for skipped positions
  const [index, setIndex] = useState(0); // ballot.length = the review step
  const [selection, setSelection] = useState({});
  const [failure, setFailure] = useState(null);
  const [votedAt, setVotedAt] = useState(null);
  const scrollRef = useRef(null);
  const busy = castMutation.isPending;
  const toTop = () => scrollRef.current?.scrollTo({ y: 0, animated: false });
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/Home"));
  const openProfile = (candidate) =>
    router.push({ pathname: "/election/[candidateId]", params: { candidateId: candidate.id, electionId } });

  if (!electionId) {
    return (
      <ElectionScreen title={t("Ballot")} onBack={leave}>
        <Notice tone="warn" title={t("No election chosen")}>{t("Open an election from Home to see its ballot.")}</Notice>
      </ElectionScreen>
    );
  }

  const queries = [electionsQuery, ballotQuery, myBallotQuery];
  const loadError = queries.find((q) => q.isError && !q.data);
  if ((electionsQuery.isPending && !!authUser?.id) || ballotQuery.isPending || myBallotQuery.isPending || loadError) {
    return (
      <ElectionScreen title={t("Ballot")} onBack={leave}>
        {loadError ? (
          <Notice
            tone="danger"
            title={t("Couldn’t load the ballot")}
            action={<TextLink label={t("Try again")} onPress={() => queries.forEach((q) => q.refetch())} />}
          >
            {getApiErrorMessage(loadError.error, t("Check your connection and try again."))}
          </Notice>
        ) : (
          <LoadingBallot />
        )}
      </ElectionScreen>
    );
  }

  const canVoteMore = votingOpen && canVote && ballot.length > 0;

  // Already voted: what they chose, read only, and the positions they can still vote for.
  if (alreadyVoted && !continuing) {
    const skipped = ballot.length;
    return (
      <ElectionScreen
        title={t("Your ballot")}
        onBack={leave}
        footer={
          canVoteMore ? (
            <>
              <ElectionButton
                label={t("Vote for {0} you skipped", [skipped === 1 ? t("the position") : t("the {0} positions", [skipped])])}
                onPress={() => {
                  setContinuing(true);
                  setIndex(0);
                  setSelection({});
                  setFailure(null);
                  toTop();
                }}
              />
              <ElectionButton variant="outline" label={t("Done")} onPress={leave} />
            </>
          ) : (
            <ElectionButton variant="outline" label={t("Done")} onPress={leave} />
          )
        }
      >
        <ElectionSummary election={election} />
        <Notice tone="success" title={t("Your vote is in")}>
          {t("{0}Votes can’t be changed once they are cast. Results come out when your school publishes them.", [votedAt ? t("Submitted {0}. ", [dateTime(votedAt)]) : ""])}
        </Notice>
        {canVoteMore ? (
          <Notice tone="info" title={t("You skipped {0}", [skipped === 1 ? t("a position") : t("{0} positions", [skipped])])}>
            {t("You can still vote for {0} until voting closes.", [skipped === 1 ? t("it") : t("them")])}
          </Notice>
        ) : null}
        <ReviewList review={ballotReview(fullBallot, votes)} onProfile={openProfile} />
      </ElectionScreen>
    );
  }

  // Voting not open (yet, or any more), not allowed, or nothing on the ballot.
  if (!canVoteMore) {
    const title = !canVote
      ? t("You can’t vote in this election")
      : !fullBallot.length
        ? t("The ballot isn’t ready")
        : election?.phase === "results"
          ? t("Voting has closed")
          : votingOpen
            ? t("Nothing left to vote for")
            : t("Voting hasn’t opened yet");
    const message = !canVote
      ? t("Your school hasn’t included your class among this election’s voters.")
      : !fullBallot.length
        ? t("Candidates are still being confirmed. Check back when voting opens.")
        : election?.phase === "results"
          ? t("This election is over.")
          : votingOpen
            ? t("You have voted for every position on this ballot.")
            : election?.countdown ?? t("You’ll get a notification when voting opens.");
    return (
      <ElectionScreen title={t("Ballot")} onBack={leave}>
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
  const back = () => (index > 0 ? go(index - 1) : continuing ? setContinuing(false) : leave());

  const submit = async () => {
    if (busy) return;
    setFailure(null);
    try {
      const response = await castMutation.mutateAsync(toVoteRequest(electionId, selection));
      setVotedAt(response?.data?.voted_at ?? new Date().toISOString());
      setSelection({});
      setIndex(0);
      setContinuing(false);
      toTop();
      // my-ballot is fetched again, so the receipt below shows these votes.
      await myBallotQuery.refetch();
    } catch (error) {
      setFailure(getApiErrorMessage(error, t("Your ballot couldn’t be submitted. Try again.")));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    }
  };
  const confirmSubmit = () => {
    const skipped = review.filter((r) => !r.chosen.length).length;
    confirmAction(
      t("Submit your ballot?"),
      t("{0}Your votes can’t be changed after you submit them.", [skipped ? tn(skipped, "You skipped {0} position; you can vote for it later while voting is open. ", "You skipped {0} positions; you can vote for them later while voting is open. ") : ""]),
      t("Submit"),
      submit,
    );
  };

  const footer = reviewing ? (
    <>
      <ElectionButton label={t("Submit ballot")} onPress={confirmSubmit} busy={busy} disabled={!votesChosen} />
      <ElectionButton variant="outline" label={t("Back")} onPress={back} disabled={busy} />
    </>
  ) : (
    <View style={styles.footerRow}>
      <View style={styles.footerSmall}>
        <ElectionButton variant="outline" label={index > 0 ? t("Back") : t("Cancel")} onPress={back} />
      </View>
      <View style={styles.footerBig}>
        <ElectionButton
          label={!chosen.length ? t("Skip this position") : index === ballot.length - 1 ? t("Review ballot") : t("Next position")}
          variant={chosen.length ? "solid" : "outline"}
          onPress={() => go(index + 1)}
        />
      </View>
    </View>
  );

  return (
    <ElectionScreen title={reviewing ? t("Review your ballot") : t("Ballot")} onBack={back} footer={footer} scrollRef={scrollRef}>
      <Progress ballot={ballot} index={index} selection={selection} onJump={(i) => go(i)} />

      {reviewing ? (
        <>
          <Text style={styles.lead}>{t("Check your choices. Tap Change to go back to a position.")}</Text>
          <ReviewList review={review} onChange={(i) => go(i)} onProfile={openProfile} />
          {!votesChosen ? (
            <Notice tone="warn" title={t("You haven’t chosen anyone")}>{t("Choose at least one candidate to submit your ballot.")}</Notice>
          ) : null}
          {failure ? <Notice tone="danger" title={t("Not submitted")}>{failure}</Notice> : null}
        </>
      ) : (
        <>
          <View style={styles.positionHead}>
            <Text style={styles.election}>{election?.title}</Text>
            <Text style={styles.positionName} accessibilityRole="header">
              {position.name}
            </Text>
            {position.description ? <RichContent html={position.description} style={styles.positionText} gap={6} /> : null}
            <Pill
              label={`${position.chooseLabel}${position.seats > 1 ? t(" · {0} chosen", [chosen.length]) : ""}`}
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

/** Grey placeholders in the ballot's shape while it loads. */
function LoadingBallot() {
  const mode = useColors().scheme;
  return (
    <>
      <Skeleton colorMode={mode} width="100%" height={6} radius={3} />
      <Skeleton colorMode={mode} width="70%" height={30} radius={8} />
      <Skeleton colorMode={mode} width="100%" height={120} radius={20} />
      <Skeleton colorMode={mode} width="100%" height={120} radius={20} />
    </>
  );
}

/** One dot per position (filled once chosen) and a "Review" dot; each jumps there. */
function Progress({ ballot, index, selection, onJump }) {
  const styles = useThemedStyles(makeStyles);
  const reviewing = index >= ballot.length;
  return (
    <View style={styles.progress}>
      <Text style={styles.progressText}>
        {reviewing ? t("Review") : t("Position {0} of {1}", [index + 1, ballot.length])}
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
          <TextLink label={t("View profile")} onPress={onProfile} accessibilityLabel={t("View {0}’s profile", [candidate.name])} />
        </View>
        <View style={[multiple ? styles.check : styles.radio, selected && styles.markOn]}>
          {selected ? (
            multiple ? <Tick width={14} height={14} color={c.onPrimary} /> : <View style={styles.radioDot} />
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
          {multiple ? t("Chosen") : t("Your choice")}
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
            {onChange ? <TextLink label={t("Change")} onPress={() => onChange(i)} accessibilityLabel={t("Change {0}", [position.name])} /> : null}
          </View>
          {chosen.length ? (
            chosen.map((candidate) => (
              <Pressable
                key={candidate.id}
                onPress={() => onProfile(candidate)}
                accessibilityRole="button"
                accessibilityHint={t("Opens their profile")}
                style={styles.reviewRow}
              >
                <Avatar initials={candidate.initials} size={36} accessibilityLabel={candidate.name} />
                <Text style={styles.reviewName}>{candidate.name}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.skipped}>{t("No vote for this position")}</Text>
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
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.onPrimary },

    reviewCard: { gap: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    reviewHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    reviewRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    reviewName: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textPrimary },
    skipped: { fontFamily: "Poppins_400Regular", fontSize: 13, fontStyle: "italic", color: muted },
  });
};
