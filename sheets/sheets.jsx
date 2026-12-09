import { registerSheet } from 'react-native-actions-sheet';
import AnnouncementSheet from "./sheetContent/AnnouncementSheet";
import CourseSheet from "./sheetContent/CourseSheet";
import ExamActionSheet from "./sheetContent/ExamActionSheet";
import ExamSheet from './sheetContent/ExamSheet';
registerSheet('exam-action-sheet', ExamActionSheet)
registerSheet('exam-sheet', ExamSheet);
registerSheet('course-sheet',CourseSheet)
registerSheet('announcement-sheet', AnnouncementSheet);
