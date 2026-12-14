import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Dash } from "../../assets/icons/Dash";
import { HeartLine } from "../../assets/icons/HeartLine";
import { ExamCard } from "../../components/card/Exam";
import HomeHeader from "../../components/home/HomeHeader";
import { useAuth } from "../../context/authContext";
import Announcement from "../../components/home/Announcement";
import LiveTimetable from "../../components/home/LiveTimetable";
import SectionHeader from "../../components/home/SectionHeader";
import { studentElectionsResponse } from "../../mocks/home";
import { useGetAnnouncementLabels } from "../../hooks/api/announcement/useGetAnnouncementLabel";
import { useMarkAnnouncementSeen, useStudentAnnouncements } from "../../hooks/api/announcement/useStudentAnnouncements";
import { useGetAllExams } from "../../hooks/api/exam/useGetAllExams";
import { useStudentTimetable } from "../../hooks/api/timetable/useStudentTimetable";
import { pickUpcomingExam } from "../../utils/homeData";
import { toElectionCards } from "../../utils/electionData";
import ElectionCard from "../../components/home/ElectionCard";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";

// The elections and events still come from the mocks until those cards are
// wired in.

// Where each election card's action leads.
const ELECTION_ROUTES = {
  vote: "/election/ElectionVoting",
  apply: "/election/ElectionRole",
  soon: "/election/ElectionRole",
  voted: "/election/ElectionRole",
  results: "/setting/election/ElectionResult",
};
/**
 * Home follows the student's dark mode choice, so everything in it reads its
 * colours from this scope.
 */
// Placeholder events until the events API is wired in.
const SCHOOL_EVENTS = [
  { id: "cultural-week-1", title: "Cultural Week Activities", start: "Jan 24 2026", end: "Jan 30 2026", likes: 200 },
  { id: "cultural-week-2", title: "Cultural Week Activities", start: "Jan 24 2026", end: "Jan 30 2026", likes: 200 },
];
const EVENT_IMAGE = require("../../assets/images/event-img.jpg");

/** One school event: its picture, title, dates and likes. */
function EventCard({ event }) {
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.event}>
      <Image source={EVENT_IMAGE} style={styles.eventImage} />
      <View style={styles.eventRow}>
        <View style={styles.eventText}>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <View style={styles.eventDates}>
            <CalendarLine width={14} height={14} color={palette.textPrimary} />
            <View style={styles.eventDateRange}>
              <Text style={styles.eventDate}>{event.start}</Text>
              <Dash width={14} height={14} color={palette.textPrimary} />
              <Text style={styles.eventDate}>{event.end}</Text>
            </View>
          </View>
        </View>
        <View style={styles.eventLikes}>
          <Text style={styles.eventTitle}>{event.likes}</Text>
          <HeartLine width={24} height={24} color={palette.textPrimary} />
        </View>
      </View>
    </View>
  );
}

function HomeScreen() {
  return (
    <ThemeScope>
      <HomeContent />
    </ThemeScope>
  );
}

function HomeContent() {
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(palette);
  const router = useRouter();
  const authUser = useSelector((state) => state.auth.user);
  const { getAuthenticatedUser } = useAuth();
  // Shares its cache with the Schedule tab.
  const timetable = useStudentTimetable(authUser?.id);
  const refetchTimetable = timetable.refetch;
  const announcements = useStudentAnnouncements(authUser?.id);
  const announcementLabels = useGetAnnouncementLabels();
  const markSeen = useMarkAnnouncementSeen(authUser?.id);
  // Shares its cache with the Exams tab.
  const exams = useGetAllExams(authUser?.id);
  const upcomingExam = useMemo(() => pickUpcomingExam(exams.data?.data), [exams.data]);
  const { refetch: refetchAnnouncements } = announcements;
  const { refetch: refetchExams } = exams;
  const elections = useMemo(() => toElectionCards(studentElectionsResponse), []);
  const { width: screenWidth } = useWindowDimensions();
  const electionWidth = Math.min(Math.round(screenWidth * 0.82), 340);
  const toVote = elections.filter((e) => e.phase === "vote").length;
  const toApply = elections.filter((e) => e.phase === "apply").length;
  const electionCaption =
    [toVote ? `${toVote} open for voting` : null, toApply ? `${toApply} open for applications` : null]
      .filter(Boolean)
      .join(" · ") || `${elections.length} ${elections.length === 1 ? "election" : "elections"}`;
  const [refreshing, setRefreshing] = useState(false);
  // Pull down to reload the student's details (name, avatar, tuition owed),
  // their timetable, announcements and exams.
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([getAuthenticatedUser(), refetchTimetable(), refetchAnnouncements(), refetchExams()]);
    } finally {
      setRefreshing(false);
    }
  }, [getAuthenticatedUser, refetchTimetable, refetchAnnouncements, refetchExams]);
  return (
    <>
      <SafeAreaView style={styles.screen}>
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={palette.primary}
              colors={[palette.primary]}
              progressBackgroundColor={palette.card}
            />
          }
        >
          <View style={styles.content}>
            <HomeHeader user={authUser} />
            <LiveTimetable query={timetable} />
            <Announcement
              query={announcements}
              labelsQuery={announcementLabels}
              onSeen={(id) => markSeen.mutate(id)}
            />
            {upcomingExam ? (
              <View style={{ gap: 12 }}>
                <SectionHeader
                  title="Upcoming exam"
                  actionLabel="See all"
                  onAction={() => router.push("/Exam")}
                />
                {/* Tapping the card opens the exam details drawer. */}
                <ExamCard {...upcomingExam} />
              </View>
            ) : null}
            {elections.length ? (
              <View style={{ gap: 12 }}>
                <SectionHeader title="Elections" caption={electionCaption} />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={electionWidth + 12}
                  decelerationRate="fast"
                  style={{ marginHorizontal: -20 }}
                  contentContainerStyle={{ columnGap: 12, paddingHorizontal: 20, alignItems: "stretch" }}
                >
                  {elections.map((election) => (
                    <ElectionCard
                      key={election.id}
                      election={election}
                      width={electionWidth}
                      onAction={() => router.push(ELECTION_ROUTES[election.phase] ?? "/election/ElectionRole")}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}
            <View style={styles.events}>
              <SectionHeader title="School Events" />
              <ScrollView horizontal={true} contentContainerStyle={{ columnGap: 12 }}>
                {SCHOOL_EVENTS.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </ScrollView>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
export default HomeScreen;

// Sizes follow the shared utility styles the page used before (gaps 16/8/4/12, text 14).
const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, flexDirection: "column", gap: 16, backgroundColor: c.page },
    content: { flex: 1, flexDirection: "column", gap: 16, paddingInline: 20, paddingTop: 10 },
    events: { flexDirection: "column", gap: 8, width: "100%" },
    event: { flexDirection: "column", gap: 12, width: 350, height: "auto", maxHeight: 400 },
    eventImage: { width: "100%", height: 300, borderRadius: 24 },
    eventRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    eventText: { flexDirection: "column", gap: 4 },
    eventTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    eventDates: { flexDirection: "row", alignItems: "center", gap: 8 },
    eventDateRange: { flexDirection: "row", alignItems: "center", gap: 4 },
    eventDate: { fontFamily: "Poppins_500Medium", fontSize: 14, letterSpacing: 0.2, lineHeight: 20, color: c.textPrimary },
    eventLikes: { flexDirection: "row", gap: 8, alignItems: "center" },
  });
