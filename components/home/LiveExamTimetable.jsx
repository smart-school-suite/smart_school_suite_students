import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { useNow } from "../../hooks/useNow";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examRangeLabel, isResit, papersOn, timetablePath } from "../../utils/examTimetable";
import { compareDay, getDaySchedule } from "../../utils/schedule";
import DateWheel from "../schedule/DateWheel";
import Pill from "./Pill";
import SectionHeader from "./SectionHeader";
import TimetableCard from "./TimetableCard";
import { dateLocale, t as tr, tn } from "../../i18n/t";

const GAP = 12;

/** `date` kept within the exam's first and last day. */
const clampDay = (date, period) => {
  if (compareDay(date, period.firstDay) < 0) return new Date(period.firstDay);
  if (compareDay(date, period.lastDay) > 0) return new Date(period.lastDay);
  return date;
};

/**
 * Home's timetable during the exam period, in place of the lectures: the
 * date wheel over the exam's days and the chosen day's papers as cards, with
 * live statuses and countdowns, like the lectures it replaces. Tapping a
 * paper opens the full exam (or resit) timetable.
 *
 * `exam`, `papers` and `period` come from GET exam-timetable/student/{id}/current
 * (see utils/examTimetable.js).
 */
export default function LiveExamTimetable({ exam, papers, period }) {
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  const router = useRouter();
  const now = useNow(15000);
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(Math.round(screenWidth * 0.78), 330);
  const [selected, setSelected] = useState(() => clampDay(new Date(), period));
  const hasPapers = useCallback((d) => papersOn(papers, d).length > 0, [papers]);
  const dayCmp = compareDay(selected, now);
  const isToday = dayCmp === 0;
  const items = useMemo(() => getDaySchedule(papersOn(papers, selected), selected, now), [papers, selected, now]);
  const ongoing = items.find((i) => i.status === "ongoing");
  const next = items.find((i) => i.status === "next");
  const focusIndex = isToday && (ongoing ?? next) ? items.indexOf(ongoing ?? next) : 0;

  const listRef = useRef(null);
  const dayKey = selected.toDateString();
  useEffect(() => {
    const t = setTimeout(
      () => listRef.current?.scrollTo({ x: Math.max(0, focusIndex) * (cardWidth + GAP), animated: true }),
      50,
    );
    return () => clearTimeout(t);
  }, [dayKey, focusIndex, cardWidth]);

  const resit = isResit(exam);
  const open = () => router.push(timetablePath(exam.exam_id, resit));
  const dayName = selected.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "short" });
  const caption = `${dayName} · ${items.length ? tn(items.length, "{0} paper", "{0} papers") : tr("No papers")}`;
  const canGoToday = !isToday && compareDay(now, period.firstDay) >= 0 && compareDay(now, period.lastDay) <= 0;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={resit ? (isToday ? tr("Today's resits") : dayCmp < 0 ? tr("Past resits") : tr("Upcoming resits")) : isToday ? tr("Today's exams") : dayCmp < 0 ? tr("Past exams") : tr("Upcoming exams")}
        caption={caption}
        actionLabel={canGoToday ? tr("Today") : tr("Full timetable")}
        onAction={canGoToday ? () => setSelected(clampDay(new Date(), period)) : open}
      />

      {/* Says why the lectures are gone, and until when. */}
      <View style={styles.banner}>
        <Pill label={resit ? tr("Resit period") : tr("Exam period")} color={p.primaryText} backgroundColor={p.primarySoft} />
        <Text style={styles.bannerText} numberOfLines={1}>
          {exam.exam_name} · {examRangeLabel(period)}
        </Text>
      </View>

      <DateWheel
        selected={selected}
        onSelect={setSelected}
        now={now}
        hasLectures={hasPapers}
        minDate={period.firstDay}
        maxDate={period.lastDay}
      />

      {items.length ? (
        <>
          {isToday && !ongoing && !next ? (
            <View style={styles.done}>
              <CheckFilled width={16} height={16} color={p.success} />
              <Text style={styles.doneText} numberOfLines={1}>
                {"All of today's papers are done. Well done!"}
              </Text>
            </View>
          ) : null}
          <ScrollView
            key={dayKey}
            ref={listRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + GAP}
            decelerationRate="fast"
            style={styles.rail}
            contentContainerStyle={styles.railContent}
          >
            {items.map((item) => (
              <TimetableCard key={item.id} item={item} width={cardWidth} isToday={isToday} onPress={open} />
            ))}
          </ScrollView>
        </>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{tr("No papers on this day")}</Text>
          <Text style={styles.emptyText}>{tr("A day to revise. Pick a marked day to see its papers.")}</Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    section: { gap: 12 },
    rail: { marginHorizontal: -20 },
    railContent: { columnGap: GAP, paddingHorizontal: 20, alignItems: "stretch" },
    banner: { flexDirection: "row", alignItems: "center", gap: 8 },
    bannerText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    done: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.successBorder,
      backgroundColor: c.successSoft,
    },
    doneText: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1, color: c.successText },
    empty: {
      alignItems: "center",
      gap: 6,
      paddingVertical: 24,
      paddingHorizontal: 24,
      borderRadius: 20,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: c.border,
      backgroundColor: c.card,
    },
    emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary, textAlign: "center" },
    emptyText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  });
