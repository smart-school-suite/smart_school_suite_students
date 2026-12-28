// Turns election API responses (positions, ballot, results, applications;
// shapes as the backend's Election services return them) into what the
// election screens show.
// Pure functions: every one tolerates missing or partial data.
import { toElectionCard } from "./electionData";
import { richTextOrEmpty } from "./richText";
import { dateLocale, t as tr, tn } from "../i18n/t";

const str = (v) => (v === null || v === undefined ? "" : String(v));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Choose 1" / "Choose up to 2". */
export const chooseLabel = (seats) => (Number(seats) > 1 ? tr("Choose up to {0}", [seats]) : tr("Choose 1"));

/** "1 seat" / "2 seats". */
export const seatsLabel = (seats) => tn(Math.max(1, Number(seats) || 1), "{0} seat", "{0} seats");

/**
 * An office term in words: "1-year term · can be re-elected (2 terms at most)",
 * "2-year term · one term only", or null without a term.
 */
export function termLabel(term) {
  if (!term) return null;
  const years = Number(term.duration_academic_years) || 1;
  const length = tr("{0}-year term", [years]);
  if (!term.allow_reelection) return tr("{0} · one term only", [length]);
  const max = Number(term.maximum_terms);
  return max > 1 ? tr("{0} · can be re-elected ({1} terms at most)", [length, max]) : tr("{0} · can be re-elected", [length]);
}

/** Initials for a candidate or applicant from the participant model or their name: "AB". */
export function personInitials(person, name) {
  const parts = [person?.first_name, person?.last_name].map(str).map((p) => p.trim()).filter(Boolean);
  const source = parts.length ? parts : str(name ?? person?.name).trim().split(/\s+/);
  return (
    source
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

/** The election's heading data (toElectionCard), or null. */
export const toElectionSummary = (raw, now = new Date()) => (raw ? toElectionCard(raw, now) : null);

// ── Positions ──────────────────────────────────────────────────────────────

/** The student's application that still counts in an election (not withdrawn or rejected). */
export const activeApplicationFor = (applications, electionId) =>
  (Array.isArray(applications) ? applications : []).find(
    (a) => a?.election_id === electionId && !["withdrawn", "rejected"].includes(a.application_status),
  ) ?? null;

/** GET election-role/student/election/{id} rows -> the positions list. */
export function toPositions(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r?.id && r.status !== "inactive")
    .map((r) => ({
      id: r.id,
      name: str(r.name) || tr("Position"),
      description: richTextOrEmpty(str(r.description)),
      seats: Math.max(1, Number(r.seats) || 1),
      seatsLabel: seatsLabel(r.seats),
      term: termLabel(r.office_term),
      applicants: Number(r.applications_count) || 0,
      candidates: Number(r.candidates_count) || 0,
    }));
}

// ── Ballot ─────────────────────────────────────────────────────────────────

/** GET .../ballot rows -> positions with their candidates, in the ballot's order. */
export function toBallot(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter((row) => row?.position?.id)
    .map((row) => {
      const seats = Math.max(1, Number(row.position.seats) || 1);
      return {
        id: row.position.id,
        name: str(row.position.name) || tr("Position"),
        description: richTextOrEmpty(str(row.position.description)),
        seats,
        chooseLabel: chooseLabel(seats),
        candidates: (Array.isArray(row.candidates) ? row.candidates : [])
          .filter((c) => c?.id && (c.status ?? "active") === "active")
          .map((c) => ({
            id: c.id,
            name: str(c.name) || str(c.candidate?.name) || tr("Candidate"),
            initials: personInitials(c.candidate, c.name),
            manifesto: str(c.manifesto),
            vision: str(c.personal_vision),
            commitment: str(c.commitment_statement),
            positionId: row.position.id,
            positionName: str(row.position.name),
          })),
      };
    })
    .filter((p) => p.candidates.length);
}

/** A candidate anywhere on a ballot, with their position, or null. */
export function findCandidate(ballot, candidateId) {
  for (const position of Array.isArray(ballot) ? ballot : []) {
    const found = position.candidates.find((c) => c.id === candidateId);
    if (found) return { ...found, position };
  }
  return null;
}

/**
 * Choosing a candidate: one seat swaps the choice; several seats add it until
 * they are all filled (then the choice is refused: returns the selection
 * unchanged). Choosing a chosen candidate again takes them off.
 * `selection` is { positionId: [candidateIds] }.
 */
export function toggleChoice(selection, position, candidateId) {
  const current = selection?.[position.id] ?? [];
  let next;
  if (current.includes(candidateId)) next = current.filter((id) => id !== candidateId);
  else if (position.seats <= 1) next = [candidateId];
  else if (current.length >= position.seats) return selection;
  else next = [...current, candidateId];
  return { ...selection, [position.id]: next };
}

/** For the review step: each position with the candidates chosen (empty when skipped). */
export function ballotReview(ballot, selection) {
  return (Array.isArray(ballot) ? ballot : []).map((position) => ({
    position,
    chosen: (selection?.[position.id] ?? [])
      .map((id) => position.candidates.find((c) => c.id === id))
      .filter(Boolean),
  }));
}

/** POST election/cast-vote body: { election_id, votes: [{ position_id, candidate_id }] }. */
export function toVoteRequest(electionId, selection) {
  const votes = Object.entries(selection ?? {}).flatMap(([position_id, ids]) =>
    (Array.isArray(ids) ? ids : []).map((candidate_id) => ({ position_id, candidate_id })),
  );
  return { election_id: electionId, votes };
}

// ── Results ────────────────────────────────────────────────────────────────

/** GET election/{id}/results -> turnout and each position's candidates, most votes first. */
export function toResults(response) {
  if (!response || typeof response !== "object") return null;
  const t = response.turnout ?? {};
  const eligible = Number(t.eligible_voters) || 0;
  const voted = Number(t.voters_participated) || 0;
  return {
    final: Boolean(response.is_final),
    title: str(response.election?.title),
    turnout: {
      eligible,
      voted,
      percent: Number(t.turnout_percentage) || (eligible ? Math.round((voted / eligible) * 1000) / 10 : 0),
    },
    positions: (Array.isArray(response.results) ? response.results : []).map((p) => {
      const total = Number(p.total_votes) || 0;
      const candidates = (Array.isArray(p.candidates) ? p.candidates : [])
        .map((c) => ({
          id: c.candidate_id,
          name: str(c.name) || tr("Candidate"),
          initials: personInitials(c.participant, c.name),
          votes: Number(c.vote_count) || 0,
          // Share of the votes cast for this position, for the bar.
          share: total ? (Number(c.vote_count) || 0) / total : 0,
          winner: Boolean(c.is_winner),
          tied: Boolean(c.is_tied),
          votedByMe: Boolean(c.voted_by_me),
        }))
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
      return {
        id: p.position_id,
        name: str(p.position_name) || tr("Position"),
        seats: Math.max(1, Number(p.seats) || 1),
        totalVotes: total,
        tieToResolve: Boolean(p.requires_tie_resolution),
        hasVoted: Boolean(p.has_voted),
        candidates,
      };
    }),
  };
}

// ── Applications ───────────────────────────────────────────────────────────

/** Fields of the application form, with the API's limits (CreateApplicationRequest). */
export const APPLICATION_FIELDS = [
  {
    key: "manifesto",
    get label() {
    return tr("Manifesto");
  },
    get hint() {
    return tr("What you will do in this position, and how.");
  },
    placeholder: "e.g. I will publish the union's spending every month and set up a help desk in every faculty…",
    max: 10000,
  },
  {
    key: "personal_vision",
    get label() {
    return tr("Personal vision");
  },
    get hint() {
    return tr("The change you want to see by the end of your term.");
  },
    placeholder: "e.g. A union that every student knows and can reach.",
    max: 5000,
  },
  {
    key: "commitment_statement",
    get label() {
    return tr("Commitment");
  },
    get hint() {
    return tr("What you promise the students who vote for you.");
  },
    placeholder: "e.g. I will report on my work at every general assembly.",
    max: 5000,
  },
];

/** { field: message } for what stops the form being sent (empty when it can go). */
export function validateApplication(form) {
  const errors = {};
  APPLICATION_FIELDS.forEach((f) => {
    const value = str(form?.[f.key]).trim();
    if (!value) errors[f.key] = tr("Write your {0}.", [f.label.toLowerCase()]);
    else if (value.length > f.max) errors[f.key] = tr("Keep it under {0} characters.", [f.max.toLocaleString(dateLocale())]);
  });
  return errors;
}

/** Status pill text and tone for an application. */
export const APPLICATION_STATUS = {
  pending: { get label() {
    return tr("Under review");
  }, tone: "warn" },
  approved: { get label() {
    return tr("Approved");
  }, tone: "success" },
  rejected: { get label() {
    return tr("Not approved");
  }, tone: "danger" },
  withdrawn: { get label() {
    return tr("Withdrawn");
  }, tone: "muted" },
};

/** GET election-application/mine rows -> cards, newest first. */
export function toApplications(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter((a) => a?.id)
    .map((a) => ({
      id: a.id,
      electionId: a.election_id,
      election: str(a.election_title) || tr("Election"),
      position: str(a.position?.name) || tr("Position"),
      status: APPLICATION_STATUS[a.application_status] ? a.application_status : "pending",
      submittedAt: a.created_at ?? null,
      reviewedAt: a.reviewed_at ?? null,
      remarks: str(a.review_remarks),
      manifesto: str(a.manifesto),
      vision: str(a.personal_vision),
      commitment: str(a.commitment_statement),
      standing: Boolean(a.candidate_id),
    }))
    .sort((a, b) => new Date(b.submittedAt ?? 0) - new Date(a.submittedAt ?? 0));
}

/** "12 Dec 2026" */
export const shortDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" })
    : "";
};

/** "12 Dec 2026, 14:05" */
export const dateTime = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime())
    ? `${shortDate(d)}, ${d.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}`
    : "";
};
