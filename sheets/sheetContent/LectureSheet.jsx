import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Location } from "../../assets/icons/Location";
import { CourseCodeRow, CourseTypePills, JointCourseCard, lecturerInitials } from "../../components/course/courseParts";
import Avatar from "../../components/ui/Avatar";
import { colorPrimitives } from "../../constants/theme";
import { formatDuration } from "../../utils/schedule";
import { toSharedWith } from "../../utils/courseData";
import { clockLabel, dayLabel } from "../../utils/scheduleData";

const c = colorPrimitives;

function SectionTitle({ children }) {
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

function DetailRow({ icon, label, value, caption }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
        {caption ? <Text style={styles.detailCaption}>{caption}</Text> : null}
      </View>
    </View>
  );
}

/**
 * One lecture on the timetable. Opened with
 * SheetManager.show("lecture-sheet", { payload: { lecture, week } }), where
 * `week` lists every lecture of the same course this week.
 */
export default function LectureSheet(props) {
  const insets = useSafeAreaInsets();
  const l = props?.payload?.lecture ?? {};
  const week = Array.isArray(props?.payload?.week) ? props.payload.week : [];
  const iconColor = c.primary[700];
  const time = `${clockLabel(l.start_time)} – ${clockLabel(l.end_time)}`;
  const hallKind = (l.hall_types ?? []).join(", ");
  const sharedWith = toSharedWith(l.shared_specialties);

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <CourseCodeRow code={l.course_code} joint={l.is_joint} large />
            <CourseTypePills types={l.types} />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {l.course_title}
            </Text>
            <Text style={styles.meta}>
              {dayLabel(l.day)} · {time}
            </Text>
          </View>

          <View style={styles.details}>
            <DetailRow
              icon={<ClockLine width={18} height={18} color={iconColor} />}
              label="Time"
              value={time}
              caption={formatDuration(l.minutes ?? 0)}
            />
            {l.hall_name ? (
              <DetailRow
                icon={<Location width={18} height={18} color={iconColor} />}
                label="Hall"
                value={l.hall_name}
                caption={[l.hall_location, hallKind].filter(Boolean).join(" · ")}
              />
            ) : null}
          </View>

          {l.is_joint ? (
            <View style={styles.section}>
              <SectionTitle>Joint course</SectionTitle>
              <JointCourseCard sharedWith={sharedWith} />
            </View>
          ) : null}

          {l.teacher_name ? (
            <View style={styles.section}>
              <SectionTitle>Lecturer</SectionTitle>
              <View style={styles.person}>
                <Avatar
                  sources={l.teacher_avatar ? [l.teacher_avatar] : []}
                  initials={lecturerInitials(l.teacher_name)}
                  size={40}
                  accessibilityLabel={l.teacher_name}
                />
                <Text style={styles.personName}>{l.teacher_name}</Text>
              </View>
            </View>
          ) : null}

          {week.length > 1 ? (
            <View style={styles.section}>
              <SectionTitle>This course every week</SectionTitle>
              <View style={styles.week}>
                {week.map((w, i) => {
                  const current = w.id === l.id;
                  return (
                    <View key={w.id ?? i}>
                      {i > 0 ? <View style={styles.weekDivider} /> : null}
                      <View style={styles.weekRow}>
                        <View style={[styles.day, current && styles.dayCurrent]}>
                          <Text style={[styles.dayText, current && styles.dayTextCurrent]}>{dayLabel(w.day).slice(0, 3)}</Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.weekTime}>
                            {clockLabel(w.start_time)} – {clockLabel(w.end_time)}
                          </Text>
                          {w.hall_name ? (
                            <Text style={styles.weekHall} numberOfLines={1}>
                              {w.hall_name}
                              {w.hall_location ? ` · ${w.hall_location}` : ""}
                            </Text>
                          ) : null}
                        </View>
                        {current ? <Text style={styles.thisOne}>This one</Text> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => SheetManager.hide(props.sheetId)}>
          <Text style={styles.buttonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.light.colorTextPrimary },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextMuted },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  detailCaption: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextSecondary },
  person: { flexDirection: "row", alignItems: "center", gap: 12 },
  personName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  week: { paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: c.light.colorBorder },
  weekDivider: { height: StyleSheet.hairlineWidth, backgroundColor: c.light.colorBorder },
  weekRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  day: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary[50],
  },
  dayCurrent: { backgroundColor: c.light.colorPrimary },
  dayText: { fontFamily: "Poppins_700Bold", fontSize: 13, color: c.primary[700] },
  dayTextCurrent: { color: "#ffffff" },
  weekTime: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  weekHall: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextSecondary },
  thisOne: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: c.primary[700] },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  button: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorPrimary,
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
});
