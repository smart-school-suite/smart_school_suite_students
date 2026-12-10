import { registerSheet } from 'react-native-actions-sheet';
import AnnouncementSheet from "./sheetContent/AnnouncementSheet";
import CourseSheet from "./sheetContent/CourseSheet";
import ExamActionSheet from "./sheetContent/ExamActionSheet";
import AdditionalFeeSheet from "./sheetContent/AdditionalFeeSheet";
import ExamSheet from './sheetContent/ExamSheet';
import LectureSheet from "./sheetContent/LectureSheet";
import LogoutSheet from "./sheetContent/LogoutSheet";
import ResitSheet from "./sheetContent/ResitSheet";
registerSheet('exam-action-sheet', ExamActionSheet)
registerSheet('exam-sheet', ExamSheet);
registerSheet('course-sheet',CourseSheet)
registerSheet('announcement-sheet', AnnouncementSheet);
registerSheet('resit-sheet', ResitSheet);
registerSheet('lecture-sheet', LectureSheet);
registerSheet('additional-fee-sheet', AdditionalFeeSheet);
registerSheet('logout-sheet', LogoutSheet);
