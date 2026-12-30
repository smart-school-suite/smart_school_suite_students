import { registerSheet } from 'react-native-actions-sheet';
import AnnouncementSheet from "./sheetContent/AnnouncementSheet";
import CourseSheet from "./sheetContent/CourseSheet";
import ExamActionSheet from "./sheetContent/ExamActionSheet";
import AdditionalFeeSheet from "./sheetContent/AdditionalFeeSheet";
import ClearCacheSheet from "./sheetContent/ClearCacheSheet";
import DarkModeSheet from "./sheetContent/DarkModeSheet";
import LanguageSheet from "./sheetContent/LanguageSheet";
import ExamSheet from './sheetContent/ExamSheet';
import LectureSheet from "./sheetContent/LectureSheet";
import LogoutSheet from "./sheetContent/LogoutSheet";
import MaterialSheet from "./sheetContent/MaterialSheet";
import ProfilePhotoSheet from "./sheetContent/ProfilePhotoSheet";
import ResitSheet from "./sheetContent/ResitSheet";
import TransactionSheet from "./sheetContent/TransactionSheet";
registerSheet('exam-action-sheet', ExamActionSheet)
registerSheet('exam-sheet', ExamSheet);
registerSheet('course-sheet',CourseSheet)
registerSheet('material-sheet', MaterialSheet);
registerSheet('announcement-sheet', AnnouncementSheet);
registerSheet('resit-sheet', ResitSheet);
registerSheet('lecture-sheet', LectureSheet);
registerSheet('additional-fee-sheet', AdditionalFeeSheet);
registerSheet('logout-sheet', LogoutSheet);
registerSheet('profile-photo-sheet', ProfilePhotoSheet);
registerSheet('transaction-sheet', TransactionSheet);
registerSheet('dark-mode-sheet', DarkModeSheet);
registerSheet('language-sheet', LanguageSheet);
registerSheet('clear-cache-sheet', ClearCacheSheet);
