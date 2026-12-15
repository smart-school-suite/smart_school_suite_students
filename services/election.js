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
