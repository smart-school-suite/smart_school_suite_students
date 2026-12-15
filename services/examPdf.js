// Makes the exam PDFs on the phone and hands them to the share sheet, where
// the student can save them (Files, Drive, Downloads) or send them on. The
// data is fetched from the API first, so the PDF matches the school records.

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { cacheDirectory, deleteAsync, moveAsync } from "expo-file-system/legacy";
import { Platform } from "react-native";
import { formBHtml, pdfFileName, timetableHtml } from "../utils/examDocuments";
import { getExamTimetable, getFormB, getResitTimetable } from "./exam";

/** Renders `html` to a PDF named `fileName` and opens the share sheet for it. */
export async function sharePdf(html, fileName) {
  if (Platform.OS === "web") {
    // The browser's print dialog saves as PDF.
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  let file = uri;
  if (cacheDirectory) {
    const named = `${cacheDirectory}${fileName}`;
    try {
      await deleteAsync(named, { idempotent: true });
      await moveAsync({ from: uri, to: named });
      file = named;
    } catch {
      // Keep the generated name.
    }
  }
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Saving files is not available on this device.");
  }
  await Sharing.shareAsync(file, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: fileName });
}

/** Form B for one exam, from GET exam/student/{id}/exam/{examId}/form-b. */
export async function downloadFormB(studentId, examId) {
  const response = await getFormB(studentId, examId);
  const formB = response?.data ?? {};
  const name = formB.student?.name || [formB.student?.first_name, formB.student?.last_name].filter(Boolean).join(" ");
  await sharePdf(formBHtml(formB), pdfFileName("Form-B", formB.exam?.exam_name, name));
}

/**
 * The exam's timetable as a PDF; with `resit`, the resit's (only the papers
 * the student writes). `student` is the signed-in student (name and school).
 */
export async function downloadExamTimetable(studentId, examId, student, { resit = false } = {}) {
  const response = await (resit ? getResitTimetable(studentId, examId) : getExamTimetable(studentId, examId));
  const timetable = response?.data ?? {};
  const branch = student?.schoolbranches;
  const school = branch
    ? {
        name: branch.school?.name,
        branch: branch.name,
        address: [branch.address, branch.city].filter(Boolean).join(", "),
        phone: branch.phone_one,
        email: branch.email,
      }
    : null;
  await sharePdf(
    timetableHtml(timetable, { studentName: student?.name, school }),
    pdfFileName(resit ? "Resit-Timetable" : "Exam-Timetable", timetable.exam?.exam_name),
  );
}
