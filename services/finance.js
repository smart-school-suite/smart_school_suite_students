import axiosInstance from "../axios/authAxios";

// The signed-in student's fees and payments. Each returns the API's envelope
// ({ status, message, data }); the utils in utils/*FeeData.js and
// utils/transactionData.js turn it into what the screens show.

/** Registration fees, one per level (RegistrationFeeResource rows). */
export const getStudentRegistrationFees = async () => {
  const response = await axiosInstance.get("registration-fees/student/registration-fees");
  return response.data;
};

/** Additional fees with one status: "unpaid", "due" or "paid". */
export const getStudentAdditionalFees = async (status) => {
  const response = await axiosInstance.get(`additional-fees/student/additional-fees/status/${status}`);
  return response.data;
};

/** Tuition, additional and registration fee payments, newest first. */
export const getStudentTransactions = async () => {
  const response = await axiosInstance.get("tuition-fee/student/transactions");
  return response.data;
};

/** Tuition fees and installment progress, one entry per level. */
export const getStudentFeeSchedule = async () => {
  const response = await axiosInstance.get("fee-schedule/payment-schedule/student");
  return response.data;
};
