// Sample data for the election screens (positions, application form, ballot,
// candidate profile, results and "My applications"), shaped exactly like the
// API responses so wiring the API in only means replacing these constants
// with the fetched data. utils/electionScreens.js turns them into what the
// screens show. Dates are Laravel datetimes (ISO), kept relative to now so
// every phase always shows.
import { studentElectionsResponse } from "./home";

const hoursFromNow = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();
const daysFromNow = (d) => hoursFromNow(d * 24);

// ── Elections ──────────────────────────────────────────────────────────────
// GET election/student/upcoming-elections (ElectionService::getParticipantElections).
// Home's three (applications open, voting open, voting soon) and one that is
// over, with its results out.
export const electionsResponse = [
  ...studentElectionsResponse,
  {
    election_id: "el-sug-2025",
    title: "2024/2025 Student Union Government Election",
    description: "Last year's Student Union Government election.",
    status: "completed",
    application_start: daysFromNow(-60),
    application_end: daysFromNow(-50),
    voting_start: daysFromNow(-6),
    voting_end: daysFromNow(-5),
    can_vote: true,
    can_apply: false,
    application_open: false,
    voting_open: false,
    has_voted: true,
    results_published: true,
  },
];

// ── People ─────────────────────────────────────────────────────────────────
// Candidates and applicants are Student models as the API serialises them.
const student = (id, first_name, last_name) => ({
  id,
  first_name,
  last_name,
  name: `${first_name} ${last_name}`,
  school_branch_id: "branch-1",
});
const people = {
  me: student("stu-me", "Precious", "Ngwa"),
  amina: student("stu-amina", "Amina", "Bello"),
  brice: student("stu-brice", "Brice", "Tchoumi"),
  clarisse: student("stu-clarisse", "Clarisse", "Mbah"),
  daniel: student("stu-daniel", "Daniel", "Fon"),
  esther: student("stu-esther", "Esther", "Nkeng"),
  franck: student("stu-franck", "Franck", "Etoundi"),
  grace: student("stu-grace", "Grace", "Ayuk"),
  hassan: student("stu-hassan", "Hassan", "Oumarou"),
  ines: student("stu-ines", "Inès", "Kamga"),
  joel: student("stu-joel", "Joel", "Tabi"),
};

// ── Positions ──────────────────────────────────────────────────────────────
// GET election-role/student/election/{electionId} (ElectionRoleService::
// getElectionRolesByElection, active only): the positions of the election's
// type, with their office term and how many applied / are standing.
const role = (id, name, description, seats, term, counts) => ({
  id,
  name,
  description,
  status: "active",
  seats,
  election_type_id: "type-sug",
  school_branch_id: "branch-1",
  office_term: term
    ? {
        id: `term-${id}`,
        election_role_id: id,
        duration_academic_years: term.years,
        allow_reelection: term.reelection,
        maximum_terms: term.max ?? null,
      }
    : null,
  candidates_count: counts.candidates,
  applications_count: counts.applications,
});

const SUG_ROLES = [
  role("role-president", "President", "Leads the Student Union Government, chairs the executive council and speaks for students before the administration.", 1, { years: 1, reelection: true, max: 2 }, { candidates: 0, applications: 4 }),
  role("role-vice", "Vice President", "Supports the President, steps in when they are away and coordinates the standing committees.", 1, { years: 1, reelection: true, max: 2 }, { candidates: 0, applications: 2 }),
  role("role-secretary", "Secretary General", "Keeps the union's records and minutes, and handles its correspondence and notices.", 1, { years: 1, reelection: false }, { candidates: 0, applications: 1 }),
  role("role-finance", "Financial Secretary", "Prepares the union's budget, keeps its accounts and reports on spending every semester.", 1, { years: 1, reelection: false }, { candidates: 0, applications: 0 }),
  role("role-sports", "Sports Coordinator", "Organises inter-department tournaments and represents students at sports council meetings.", 1, { years: 1, reelection: true }, { candidates: 0, applications: 3 }),
  role("role-delegates", "Level 200 Delegates", "Two delegates carry Level 200's questions and proposals to the union's general assembly.", 2, null, { candidates: 0, applications: 5 }),
];

export const electionRolesResponse = {
  "el-sug-2026": SUG_ROLES,
  "el-faculty": [
    role("role-fac-delegate", "Faculty Delegate", "Represents Engineering students on the faculty council.", 2, { years: 1, reelection: true }, { candidates: 3, applications: 4 }),
    role("role-fac-secretary", "Council Secretary", "Keeps the faculty council's minutes and publishes its decisions.", 1, { years: 1, reelection: false }, { candidates: 2, applications: 2 }),
  ],
  "el-class-rep": [
    role("role-rep", "Class Representative", "Speaks for the class to lecturers and the department, and shares notices with everyone.", 1, { years: 1, reelection: true }, { candidates: 3, applications: 3 }),
    role("role-assistant", "Assistant Class Representative", "Supports the class representative and stands in for them.", 1, { years: 1, reelection: true }, { candidates: 2, applications: 2 }),
    role("role-class-delegates", "Class Delegates", "Two delegates sit on the department's student-staff committee.", 2, null, { candidates: 4, applications: 4 }),
  ],
  "el-sug-2025": SUG_ROLES.slice(0, 3).map((r) => ({ ...r, candidates_count: 2, applications_count: 3 })),
};

// ── Ballot ─────────────────────────────────────────────────────────────────
// GET election-candidate/election/{electionId}/ballot (ElectionCandidateService::
// getBallot): one entry per position with its active candidates, each as
// ElectionCandidateService::present() returns them.
const position = (r) => ({ id: r.id, name: r.name, seats: r.seats, description: r.description });
const candidate = (id, electionId, r, person, manifesto, vision, commitment) => ({
  id,
  election_id: electionId,
  position: { id: r.id, name: r.name, seats: r.seats, description: r.description },
  candidate_type: "student",
  candidate_id: person.id,
  name: person.name,
  candidate: person,
  status: "active",
  status_reason: null,
  application_id: `app-${id}`,
  manifesto,
  personal_vision: vision,
  commitment_statement: commitment,
});

const [rep, assistant, delegates] = electionRolesResponse["el-class-rep"];
export const ballotResponse = {
  "el-class-rep": [
    {
      position: position(rep),
      candidates: [
        candidate("cand-amina", "el-class-rep", rep, people.amina,
          "I will publish every lecture change in our group the moment it is announced, hold a short feedback meeting with the class every month, and take our questions on course materials straight to the lecturers.",
          "A class where nobody misses a change of venue or a deadline, and where every student feels heard.",
          "I will answer messages within a day, share the minutes of every department meeting and step down if the class loses trust in me."),
        candidate("cand-brice", "el-class-rep", rep, people.brice,
          "Shared revision sessions before every CA, a class drive with past questions for every course, and fair rotation of lab groups.",
          "Every one of us passing our courses at the first attempt.",
          "I will organise at least one revision session per course each semester."),
        candidate("cand-clarisse", "el-class-rep", rep, people.clarisse,
          "I want to bring a quiet study room to our block, push for lecture recordings and make sure our timetable is shared a week before it starts.",
          "A department that plans with its students, not for them.",
          "I will report back to the class after every meeting with the head of department."),
      ],
    },
    {
      position: position(assistant),
      candidates: [
        candidate("cand-daniel", "el-class-rep", assistant, people.daniel,
          "I will keep our class list, attendance sheets and contacts up to date and make sure no one is left out of announcements.",
          "Organised, reliable support for the class and its representative.",
          "Available every day after lectures to help with anything the class needs."),
        candidate("cand-esther", "el-class-rep", assistant, people.esther,
          "I will run our class welfare fund openly and organise study groups for the hardest courses.",
          "A class that looks out for each other.",
          "I will publish the welfare fund's accounts every month."),
      ],
    },
    {
      position: position(delegates),
      candidates: [
        candidate("cand-franck", "el-class-rep", delegates, people.franck,
          "Fair continuous assessment: clear marking guides and results within two weeks.",
          "Transparent assessment for every course.",
          "I will raise our concerns at every committee meeting."),
        candidate("cand-grace", "el-class-rep", delegates, people.grace,
          "Better lab equipment and longer lab hours during project season.",
          "Practical skills that match what employers expect.",
          "I will present a lab improvement plan to the committee this semester."),
        candidate("cand-hassan", "el-class-rep", delegates, people.hassan,
          "Internship links with companies in Douala and Yaoundé for every Level 200 student.",
          "Everyone leaves with real work experience.",
          "I will contact at least ten companies on the class's behalf."),
        candidate("cand-ines", "el-class-rep", delegates, people.ines,
          "Course materials on time, and a say for students when the department sets the exam timetable.",
          "Students heard before decisions are made.",
          "I will survey the class before every committee meeting."),
      ],
    },
  ],
};

// ── My ballot ──────────────────────────────────────────────────────────────
// GET election/{electionId}/my-ballot (ElectionVoteService::getVoterBallotStatus):
// what the student already voted for, position id -> candidate ids.
export const myBallotResponse = {
  "el-class-rep": { election_id: "el-class-rep", can_vote: true, voting_open: true, votes: {} },
  "el-sug-2025": {
    election_id: "el-sug-2025",
    can_vote: true,
    voting_open: false,
    votes: { "role-president": ["cand-25-joel"], "role-vice": ["cand-25-amina"] },
  },
};

// POST election/cast-vote answers (ElectionVoteService::castVote):
//   { election_id, positions_voted: [position ids], votes_cast, voted_at }
// with the request body { election_id, votes: [{ position_id, candidate_id }] }.

// ── My applications ────────────────────────────────────────────────────────
// GET election-application/mine (ElectionApplicationService::getParticipantApplications),
// newest first, each as ElectionApplicationService::present() returns it.
// POST election-application takes { election_id, election_role_id, manifesto,
// personal_vision, commitment_statement } and answers with the same shape.
const application = (id, electionId, electionTitle, r, status, createdDaysAgo, extra = {}) => ({
  id,
  election_id: electionId,
  election_title: electionTitle,
  position: { id: r.id, name: r.name, seats: r.seats, description: r.description },
  applicant_type: "student",
  applicant_id: people.me.id,
  applicant_name: people.me.name,
  applicant: people.me,
  manifesto:
    "I will make the union's spending public every month, set up a student help desk in every faculty and hold open meetings at the start of each semester.",
  personal_vision: "A union that every student knows, trusts and can reach.",
  commitment_statement: "I will be available to students every weekday and report on my work at each general assembly.",
  application_status: status,
  reviewed_at: status === "pending" ? null : daysFromNow(-createdDaysAgo + 2),
  review_remarks: null,
  candidate_id: status === "approved" ? `cand-${id}` : null,
  created_at: daysFromNow(-createdDaysAgo),
  ...extra,
});

const [president, vice, secretary] = SUG_ROLES;
export const myApplicationsResponse = [
  application("app-fac-1", "el-faculty", "Faculty Delegates Election", electionRolesResponse["el-faculty"][0], "approved", 12),
  application("app-25-1", "el-sug-2025", "2024/2025 Student Union Government Election", secretary, "rejected", 55, {
    review_remarks: "Applicants for Secretary General must have completed at least one year at the school.",
  }),
];

// ── Results ────────────────────────────────────────────────────────────────
// GET election/{electionId}/results (ElectionResultService::getResults).
const tallied = (id, name, votes) => ({
  candidate_id: id,
  candidate_type: "student",
  participant_id: name.id,
  name: name.name,
  participant: name,
  status: "active",
  vote_count: votes,
});
const positionResult = (r, voters, candidates, winners) => ({
  position_id: r.id,
  position_name: r.name,
  seats: r.seats,
  total_votes: candidates.reduce((sum, c) => sum + c.vote_count, 0),
  total_voters: voters,
  requires_tie_resolution: false,
  tied_candidate_ids: [],
  candidates: candidates.map((c) => ({
    ...c,
    vote_percentage: voters ? Math.round((c.vote_count / voters) * 10000) / 100 : 0,
    is_winner: winners.includes(c.candidate_id),
    is_tied: false,
  })),
});

export const resultsResponse = {
  "el-sug-2025": {
    election: {
      id: "el-sug-2025",
      title: "2024/2025 Student Union Government Election",
      status: "completed",
      voting_start: daysFromNow(-6),
      voting_end: daysFromNow(-5),
      is_results_published: true,
      results_published_at: daysFromNow(-4),
    },
    is_final: true,
    turnout: { eligible_voters: 1240, voters_participated: 868, turnout_percentage: 70 },
    results: [
      positionResult(president, 860, [tallied("cand-25-joel", people.joel, 452), tallied("cand-25-clarisse", people.clarisse, 408)], ["cand-25-joel"]),
      positionResult(vice, 851, [tallied("cand-25-amina", people.amina, 523), tallied("cand-25-daniel", people.daniel, 328)], ["cand-25-amina"]),
      positionResult(secretary, 842, [tallied("cand-25-grace", people.grace, 611), tallied("cand-25-hassan", people.hassan, 231)], ["cand-25-grace"]),
    ],
  },
};
