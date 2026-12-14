// What the student does in the election screens while they run on sample
// data: votes cast, applications sent or withdrawn. Kept in memory until the
// app restarts, and answered in the API's shapes (see mocks/elections.js), so
// swapping these functions for API calls leaves the screens unchanged.
import { useSyncExternalStore } from "react";
import {
  ballotResponse,
  electionRolesResponse,
  electionsResponse,
  myApplicationsResponse,
  myBallotResponse,
} from "./elections";

/** How long a sample request "takes", so the screens show their busy state. */
export const MOCK_LATENCY_MS = 700;

let state = { ballots: {}, applications: [], withdrawn: {} };
const listeners = new Set();
const set = (next) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const wait = (value) => new Promise((resolve) => setTimeout(() => resolve(value), MOCK_LATENCY_MS));

/** The session's state; re-renders when the student votes, applies or withdraws. */
export const useElectionSession = () => useSyncExternalStore(subscribe, () => state, () => state);

/** For tests: forget everything done in this session. */
export const resetElectionSession = () => set({ ballots: {}, applications: [], withdrawn: {} });

// ── Reads (GET responses, with this session's changes applied) ─────────────

export const getElections = (session = state) =>
  electionsResponse.map((e) =>
    session.ballots[e.election_id] ? { ...e, has_voted: true } : e,
  );

export const getElection = (electionId, session = state) =>
  getElections(session).find((e) => e.election_id === electionId) ?? null;

export const getElectionRoles = (electionId) => electionRolesResponse[electionId] ?? [];

export const getBallot = (electionId) => ballotResponse[electionId] ?? [];

export const getMyBallot = (electionId, session = state) => {
  const base = myBallotResponse[electionId] ?? { election_id: electionId, can_vote: true, voting_open: false, votes: {} };
  const cast = session.ballots[electionId];
  return cast ? { ...base, votes: cast.votes, voted_at: cast.voted_at } : base;
};

export const getMyApplications = (session = state) =>
  [...session.applications, ...myApplicationsResponse].map((a) =>
    session.withdrawn[a.id] ? { ...a, application_status: "withdrawn" } : a,
  );

// ── Writes (POST requests) ─────────────────────────────────────────────────

/**
 * POST election/cast-vote with { election_id, votes: [{ position_id, candidate_id }] }.
 * Resolves with { election_id, positions_voted, votes_cast, voted_at }.
 */
export function castVote({ election_id, votes }) {
  if (!Array.isArray(votes) || !votes.length) {
    return Promise.reject(new Error("Choose at least one candidate before you submit your ballot."));
  }
  if (state.ballots[election_id]) {
    return Promise.reject(new Error("You have already voted in this election."));
  }
  const voted_at = new Date().toISOString();
  const byPosition = {};
  votes.forEach((v) => {
    byPosition[v.position_id] = [...(byPosition[v.position_id] ?? []), v.candidate_id];
  });
  set({ ballots: { ...state.ballots, [election_id]: { votes: byPosition, voted_at } } });
  return wait({
    election_id,
    positions_voted: Object.keys(byPosition),
    votes_cast: votes.length,
    voted_at,
  });
}

/**
 * POST election-application with { election_id, election_role_id, manifesto,
 * personal_vision, commitment_statement }. Resolves with the application as
 * the API presents it (status "pending").
 */
export function submitApplication(body) {
  const election = getElection(body.election_id);
  const position = getElectionRoles(body.election_id).find((r) => r.id === body.election_role_id);
  if (!election || !position) return Promise.reject(new Error("This position is no longer open for applications."));
  const active = getMyApplications().find(
    (a) => a.election_id === body.election_id && !["withdrawn", "rejected"].includes(a.application_status),
  );
  if (active) {
    return Promise.reject(new Error(`You have already applied for ${active.position?.name ?? "a position"} in this election.`));
  }
  const created = {
    id: `app-session-${Date.now()}`,
    election_id: election.election_id,
    election_title: election.title,
    position: { id: position.id, name: position.name, seats: position.seats, description: position.description },
    applicant_type: "student",
    applicant_id: "stu-me",
    applicant_name: null,
    applicant: null,
    manifesto: body.manifesto,
    personal_vision: body.personal_vision,
    commitment_statement: body.commitment_statement,
    application_status: "pending",
    reviewed_at: null,
    review_remarks: null,
    candidate_id: null,
    created_at: new Date().toISOString(),
  };
  set({ applications: [created, ...state.applications] });
  return wait(created);
}

/** POST election-application/{id}/withdraw. Resolves with the withdrawn application. */
export function withdrawApplication(applicationId) {
  const found = getMyApplications().find((a) => a.id === applicationId);
  if (!found || found.application_status !== "pending") {
    return Promise.reject(new Error("Only an application that is still being reviewed can be withdrawn."));
  }
  set({ withdrawn: { ...state.withdrawn, [applicationId]: true } });
  return wait({ ...found, application_status: "withdrawn" });
}

/**
 * The sample election a screen shows: the one asked for when the samples
 * have it, otherwise the first that suits the screen ("apply": applications
 * open, "vote": voting open, "results": results out). Home links with real
 * election ids, which the samples do not have.
 */
export function resolveElectionId(electionId, want = "any", session = state) {
  const all = getElections(session);
  if (electionId && all.some((e) => e.election_id === electionId)) return electionId;
  const suits = {
    apply: (e) => e.application_open,
    vote: (e) => e.voting_open,
    results: (e) => e.results_published,
  }[want];
  return (suits ? all.find(suits) : null)?.election_id ?? all[0]?.election_id ?? null;
}
