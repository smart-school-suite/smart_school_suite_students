// Turns the student's elections (GET election/student/upcoming-elections, see
// mocks/home.js) into what the Home election cards show. Tolerates missing
// or partial data.
import { richTextOrEmpty } from "./richText";
import { dateLocale, t, tn } from "../i18n/t";

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "in 25 min", "in 6h", "in 4 days" */
export const timeLeft = (ms) => {
  const mins = Math.max(1, Math.ceil(ms / 60000));
  if (mins < 60) return t("in {0} min", [mins]);
  const hours = Math.round(mins / 60);
  if (hours < 48) return t("in {0}h", [hours]);
  const days = Math.round(hours / 24);
  return tn(days, "in {0} day", "in {0} days");
};

/** 24 Jan – 30 Jan 2026 (the year once, unless the window spans two). */
export const windowLabel = (start, end) => {
  if (!start || !end) return "";
  const sameYear = start.getFullYear() === end.getFullYear();
  const day = (d, withYear) =>
    d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
  return `${day(start, !sameYear)} – ${day(end, true)}`;
};

/**
 * Which phase the card shows, and what it offers:
 *  - apply:    applications open and the student may stand
 *  - vote:     voting open and the student may vote
 *  - voted:    voting open, the student has voted
 *  - soon:     waiting for voting (or applications) to open
 *  - results:  over; results out or coming
 * Each comes with the window that matters now (start, end), how far through
 * it we are (0..1) and the countdown to its next moment.
 */
export function toElectionCard(raw, now = new Date()) {
  if (!raw?.election_id) return null;
  const appStart = toDate(raw.application_start);
  const appEnd = toDate(raw.application_end);
  const voteStart = toDate(raw.voting_start);
  const voteEnd = toDate(raw.voting_end);
  const progress = (start, end) =>
    start && end && end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 0;

  let phase;
  if (raw.voting_open) phase = raw.has_voted ? "voted" : "vote";
  else if (raw.application_open) phase = "apply";
  else if (raw.results_published || raw.status === "completed" || raw.status === "voting_closed" || (voteEnd && voteEnd < now))
    phase = "results";
  else phase = "soon";

  const base = { id: raw.election_id, title: raw.title || t("Election"), description: richTextOrEmpty(raw.description), phase };

  switch (phase) {
    case "apply":
      return {
        ...base,
        windowName: t("Applications"),
        start: appStart,
        end: appEnd,
        progress: progress(appStart, appEnd),
        countdown: appEnd ? t("Closes {0}", [timeLeft(appEnd - now)]) : null,
      };
    case "vote":
    case "voted":
      return {
        ...base,
        windowName: t("Voting"),
        start: voteStart,
        end: voteEnd,
        progress: progress(voteStart, voteEnd),
        countdown: voteEnd ? t("Closes {0}", [timeLeft(voteEnd - now)]) : null,
      };
    case "soon": {
      // Before applications open, the next moment is that; otherwise voting.
      const appsAhead = appStart && appStart > now && raw.can_apply;
      const start = appsAhead ? appStart : voteStart;
      const end = appsAhead ? appEnd : voteEnd;
      return {
        ...base,
        windowName: appsAhead ? t("Applications") : t("Voting"),
        start,
        end,
        progress: 0,
        countdown: start && start > now ? (appsAhead ? t("Applications open {0}", [timeLeft(start - now)]) : t("Voting opens {0}", [timeLeft(start - now)])) : null,
      };
    }
    default:
      return {
        ...base,
        windowName: t("Voting"),
        start: voteStart,
        end: voteEnd,
        progress: 1,
        countdown: raw.results_published ? null : t("Results coming soon"),
        resultsOut: Boolean(raw.results_published),
      };
  }
}

/** The cards in the order a student acts on them: vote, apply, soon, voted, results. */
export function toElectionCards(rows, now = new Date()) {
  const order = { vote: 0, apply: 1, soon: 2, voted: 3, results: 4 };
  return (Array.isArray(rows) ? rows : [])
    .map((r) => toElectionCard(r, now))
    .filter(Boolean)
    .sort((a, b) => order[a.phase] - order[b.phase] || (a.end ?? 0) - (b.end ?? 0));
}

/** How long an election stays on Home after voting ends (its results card). */
export const RESULTS_ON_HOME_DAYS = 14;

/**
 * Home's cards: every election still running, and those that ended in the
 * last RESULTS_ON_HOME_DAYS days (older ones stay in the election history).
 */
export function toHomeElectionCards(rows, now = new Date()) {
  const cutoff = now.getTime() - RESULTS_ON_HOME_DAYS * 86400000;
  return toElectionCards(rows, now).filter((e) => e.phase !== "results" || !e.end || e.end.getTime() >= cutoff);
}
