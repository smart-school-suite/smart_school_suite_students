// Placeholder data for the Transactions screen, shaped exactly like the
// backend: GET fee-payment/student/transactions
// (TuitionFeePaymentService::getStudentFinancialTransactions). It merges the
// student's tuition, additional fee and registration fee payments, newest
// first. `amount` is a decimal string, `payment_date` the row's created_at,
// and `payment_title` is "Tuition Fee", "Registration Fee" or the additional
// fee's category title. Dates are relative to today.

const DAY = 24 * 60 * 60 * 1000;
const at = (daysAgo, hour, minute) => {
  const d = new Date(Date.now() - daysAgo * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const PAYER = "Jane Student";

const rows = [
  { id: "txn-9", transaction_id: "TUI-2026-0091", payment_date: at(2, 10, 24), payment_title: "Tuition Fee", payment_method: "bank_transfer", amount: "75000.00" },
  { id: "txn-8", transaction_id: "ADD-2026-0042", payment_date: at(6, 14, 5), payment_title: "Laboratory Fee", payment_method: "cash", amount: "15000.00" },
  { id: "txn-7", transaction_id: "ADD-2026-0037", payment_date: at(19, 9, 40), payment_title: "Library Fee", payment_method: "debit_card", amount: "5000.00" },
  { id: "txn-6", transaction_id: "TUI-2026-0064", payment_date: at(38, 11, 12), payment_title: "Tuition Fee", payment_method: "cheque", amount: "50000.00" },
  { id: "txn-5", transaction_id: "ADD-2026-0019", payment_date: at(45, 16, 30), payment_title: "Sports Fee", payment_method: "cash", amount: "7500.00" },
  { id: "txn-4", transaction_id: "TUI-2026-0021", payment_date: at(70, 8, 55), payment_title: "Tuition Fee", payment_method: "credit_card", amount: "50000.00" },
  { id: "txn-3", transaction_id: "REG-2026-0008", payment_date: at(96, 13, 20), payment_title: "Registration Fee", payment_method: "bank_transfer", amount: "25000.00" },
];

export const studentTransactionsResponse = {
  status: "success",
  message: "Student Transactions Fetched Successfully",
  data: rows.map((row) => ({ ...row, payer_name: PAYER })),
  errors: null,
};
