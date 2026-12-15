import axiosInstance from "../axios/authAxios";

// GET election/student/upcoming-elections (ElectionService::getParticipantElections):
// the elections the signed-in student takes part in, with what they can do
// now (application_open, voting_open, has_voted, results_published...).
export const getStudentElections = async () => {
  const response = await axiosInstance.get("election/student/upcoming-elections");
  return response.data;
};

// GET election-role/student/election/{electionId} (ElectionRoleService::
// getElectionRolesByElection, active only): the positions in an election, each
// with seats, office_term, candidates_count and applications_count.
export const getElectionRoles = async (electionId) => {
  const response = await axiosInstance.get(`election-role/student/election/${electionId}`);
  return response.data;
};

// GET election-application/mine/election/{electionId}
// (ElectionApplicationService::getParticipantApplications): the signed-in
// student's applications in one election, newest first.
export const getMyElectionApplications = async (electionId) => {
  const response = await axiosInstance.get(`election-application/mine/election/${electionId}`);
  return response.data;
};

// POST election-application (ElectionApplicationService::createApplication)
// with { election_id, election_role_id, manifesto, personal_vision,
// commitment_statement }. Answers 201 with the application as
// ElectionApplicationService::present() gives it.
export const applyForElectionRole = async (payload) => {
  const response = await axiosInstance.post("election-application", payload);
  return response.data;
};

// GET election-candidate/election/{electionId}/ballot (ElectionCandidateService::
// getBallot): [{ position: { id, name, seats, description }, candidates: [...] }],
// active candidates only.
export const getElectionBallot = async (electionId) => {
  const response = await axiosInstance.get(`election-candidate/election/${electionId}/ballot`);
  return response.data;
};

// GET election/{electionId}/my-ballot (ElectionVoteService::getVoterBallotStatus):
// { election_id, can_vote, voting_open, votes: { positionId: [candidateIds] } }.
export const getMyBallot = async (electionId) => {
  const response = await axiosInstance.get(`election/${electionId}/my-ballot`);
  return response.data;
};

// POST election/cast-vote with { election_id, votes: [{ position_id, candidate_id }] }.
// Answers 201 with { election_id, positions_voted, votes_cast, voted_at }.
export const castElectionVote = async (payload) => {
  const response = await axiosInstance.post("election/cast-vote", payload);
  return response.data;
};

// GET election/{electionId}/results (ElectionResultService::getResults): only
// once the school has published them (403 before). { election, is_final,
// turnout, results: [{ position_id, ..., candidates: [{ ..., voted_by_me }] }] }.
export const getElectionResults = async (electionId) => {
  const response = await axiosInstance.get(`election/${electionId}/results`);
  return response.data;
};

// GET election-application/mine: every application of the signed-in student, newest first.
export const getMyApplications = async () => {
  const response = await axiosInstance.get("election-application/mine");
  return response.data;
};

// POST election-application/{applicationId}/withdraw: pending or approved
// applications, until voting starts. Answers with the application.
export const withdrawElectionApplication = async (applicationId) => {
  const response = await axiosInstance.post(`election-application/${applicationId}/withdraw`);
  return response.data;
};
