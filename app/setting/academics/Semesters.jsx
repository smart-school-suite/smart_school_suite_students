import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { BookFilled } from "../../../assets/icons/BookFilled";
import { CalendarFilled } from "../../../assets/icons/CalendarFilled";
import { CalendarCheckFilled } from "../../../assets/icons/CalendarCheckFilled";
import { InfoLine } from "../../../assets/icons/InfoLine";
import { Star } from "../../../assets/icons/Star";
import FinanceSkeleton from "../../../components/finance/FinanceSkeleton";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import { useStudentSemesters } from "../../../hooks/api/semester/useStudentSemesters";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { formatDay } from "../../../utils/additionalFeeData";
import {
  courseLine,
  semesterProgressLine,
  semesterStatusLabel,
  toSemesterOverview,
} from "../../../utils/semesterData";
import { t } from "../../../i18n/t";

/** Colours per status: green while running, blue before, neutral once over. */
const statusTone = (status, c) =>
  ({
    ongoing: { fg: c.successText, bg: c.successSoft },
    upcoming: { fg: c.primaryText, bg: c.primarySoft },
  })[status] ?? { fg: c.textSecondary, bg: c.chip };

/** "12 Jan – 30 May 2026"; the year shows once when both dates share it. */
const dateRange = (s) => {
  if (!s.start && !s.end) return t("Dates not set yet");
  if (!s.start || !s.end) return s.start ? t("From {0}", [formatDay(s.start, true)]) : t("Until {0}", [formatDay(s.end, true)]);
  const sameYear = s.start.getFullYear() === s.end.getFullYear();
  return `${formatDay(s.start, !sameYear)} – ${formatDay(s.end, true)}`;
};

function StatusPill({ semester }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = statusTone(semester.status, c);
  return (
    <View style={[styles.pill, { backgroundColor: tone.bg }]}>
      <Text style={[styles.pillText, { color: tone.fg }]} numberOfLines={1}>
        {semesterStatusLabel(semester)}
      </Text>
    </View>
  );
}

function Stat({ icon: Icon, value, label }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label}`}>
      <Icon width={18} height={18} color={c.accentIcon} />
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** The student's semester now: dates, how far through it they are, and shortcuts. */
function CurrentSemester({ semester, onCourses, onTimetable }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const progressLine = semesterProgressLine(semester);
  const eyebrow =
    semester.status === "ongoing" ? t("Current semester") : semester.status === "upcoming" ? t("Next semester") : t("Last semester");
  return (
    <View style={styles.hero}>
      <View style={styles.heroTop}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <StatusPill semester={semester} />
      </View>
      <View style={{ gap: 2 }}>
        <Text style={styles.heroTitle} accessibilityRole="header">
          {semester.name}
        </Text>
        <Text style={styles.heroMeta} numberOfLines={2}>
          {[semester.schoolYear, semester.level].filter(Boolean).join(" · ") || t("Your school year")}
        </Text>
      </View>

      <View style={{ gap: 8 }}>
        <View style={styles.heroDates}>
          <CalendarFilled width={16} height={16} color={c.textSecondary} />
          <Text style={styles.heroDatesText}>{dateRange(semester)}</Text>
        </View>
        {semester.totalDays ? (
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(semester.progress * 100) }}
          >
            <View style={[styles.fill, { width: `${Math.round(semester.progress * 100)}%` }]} />
          </View>
        ) : null}
        {progressLine ? <Text style={styles.progressLine}>{progressLine}</Text> : null}
      </View>

      <View style={styles.stats}>
        <Stat icon={BookFilled} value={String(semester.courses)} label={semester.courses === 1 ? t("Course") : t("Courses")} />
        <View style={styles.statDivider} />
        <Stat icon={Star} value={String(semester.credits)} label={semester.credits === 1 ? t("Credit") : t("Credits")} />
        <View style={styles.statDivider} />
        <Stat icon={CalendarCheckFilled} value={semester.timetablePublished ? t("Ready") : t("Not yet")} label={t("Timetable")} />
      </View>

      <View style={styles.actions}>
        <Pressable onPress={onCourses} accessibilityRole="button" accessibilityLabel={t("View your courses")} style={{ flex: 1 }}>
          {({ pressed }) => (
            <View style={[styles.action, styles.actionPrimary, pressed && { opacity: 0.85 }]}>
              <Text style={[styles.actionText, { color: c.onPrimary }]}>{t("View courses")}</Text>
            </View>
          )}
        </Pressable>
        {semester.timetablePublished && semester.status !== "finished" ? (
          <Pressable onPress={onTimetable} accessibilityRole="button" accessibilityLabel={t("View your timetable")} style={{ flex: 1 }}>
            {({ pressed }) => (
              <View style={[styles.action, styles.actionSecondary, pressed && { opacity: 0.85 }]}>
                <Text style={[styles.actionText, { color: c.primaryText }]}>{t("Timetable")}</Text>
              </View>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function SemesterRow({ semester, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = statusTone(semester.status, c);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${semester.name}, ${dateRange(semester)}, ${semesterStatusLabel(semester)}, ${courseLine(semester)}`}
    >
      <View style={[styles.icon, { backgroundColor: tone.bg }]}>
        <Text style={[styles.iconText, { color: tone.fg }]}>{semester.order || "–"}</Text>
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <View style={styles.rowTitleLine}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {semester.name}
            </Text>
            {semester.isCurrent ? <View style={styles.dot} accessibilityElementsHidden /> : null}
          </View>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {dateRange(semester)}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {courseLine(semester)}
          </Text>
        </View>
        <StatusPill semester={semester} />
      </View>
    </View>
  );
}

export default function SemestersScreen(props) {
  return (
    <ThemeScope>
      <SemestersContent {...props} />
    </ThemeScope>
  );
}

function SemestersContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useStudentSemesters(user?.id);
  const { current, years, count } = useMemo(() => toSemesterOverview(data), [data]);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        <View style={styles.header}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")} style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">{t("Semesters")}</Text>
        </View>

        {isLoading || !user?.id ? (
          <FinanceSkeleton rows={3} summaryHeight={300} />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : count ? (
          <>
            {current ? (
              <CurrentSemester
                semester={current}
                onCourses={() => router.push("/Course")}
                onTimetable={() => router.push("/Schedule")}
              />
            ) : null}

            {years.map((year) => (
              <View key={year.id} style={{ gap: 8 }}>
                <View style={styles.sectionHead}>
                  <Text style={styles.sectionTitle}>{year.title}</Text>
                  {year.subtitle ? (
                    <Text style={styles.sectionSub} numberOfLines={1}>
                      {year.subtitle}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.card}>
                  {year.semesters.map((s, i) => (
                    <SemesterRow key={s.id} semester={s} last={i === year.semesters.length - 1} />
                  ))}
                </View>
              </View>
            ))}

            <View style={styles.note}>
              <InfoLine width={18} height={18} color={c.accentIcon} />
              <Text style={styles.noteText}>{t("Semester dates are set by your school and may change. Courses and credits are those of your specialty.")}</Text>
            </View>
          </>
        ) : (
          <EmptyState mascot="sad" title={t("No semesters yet")} message={t("Your semesters will show here once your school sets them up.")} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, gap: 20 },
    // Same header as the other settings pages: the title is centred and the
    // back button sits on top of the row at the left edge.
    header: { minHeight: 44, justifyContent: "center" },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, textAlign: "center" },

    hero: { gap: 16, padding: 18, borderRadius: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    eyebrow: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    heroTitle: { fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 32, color: c.textPrimary },
    heroMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    heroDates: { flexDirection: "row", alignItems: "center", gap: 8 },
    heroDatesText: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textPrimary },
    track: { height: 8, borderRadius: 999, backgroundColor: c.chip, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 999, backgroundColor: c.primary },
    progressLine: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.textSecondary },

    stats: {
      flexDirection: "row",
      alignItems: "stretch",
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: c.scheme === "dark" ? c.page : c.primarySoft,
    },
    stat: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 4 },
    statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: c.border },
    statValue: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 22, color: c.textPrimary },
    statLabel: { fontFamily: "Poppins_400Regular", fontSize: 11, color: c.textSecondary },

    actions: { flexDirection: "row", gap: 10 },
    action: { height: 46, borderRadius: 999, alignItems: "center", justifyContent: "center" },
    actionPrimary: { backgroundColor: c.primary },
    actionSecondary: { backgroundColor: c.primarySoft, borderWidth: 1, borderColor: c.primaryBorder },
    actionText: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },

    sectionHead: { paddingHorizontal: 4, gap: 1 },
    sectionTitle: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    sectionSub: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.textSecondary },
    card: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
    icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    iconText: { fontFamily: "Poppins_700Bold", fontSize: 16 },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 76, paddingVertical: 12, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowTitleLine: { flexDirection: "row", alignItems: "center", gap: 6 },
    rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary, flexShrink: 1 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.primary },
    rowMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    pill: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, flexShrink: 0 },
    pillText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },

    note: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.primarySoft },
    noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.noteText },
  });
