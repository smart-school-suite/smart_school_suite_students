import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { Trophy } from "../../../assets/icons/Trophy";
import ExamIntro from "../../../components/exam/ExamIntro";
import Pill from "../../../components/home/Pill";
import SectionHeader from "../../../components/home/SectionHeader";
import Avatar from "../../../components/ui/Avatar";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import SearchField from "../../../components/ui/SearchField";
import { useGetExamStandings } from "../../../hooks/api/results/useGetExamStandings";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { formatGpa, formatNumber } from "../../../utils/examResult";
import { ordinal, searchStandings, toExamStandings } from "../../../utils/examStandings";
import { t, tn } from "../../../i18n/t";

// Gold, silver and bronze for the first three positions, in each scheme.
const MEDALS = {
  light: {
    1: { color: "#92400e", backgroundColor: "#fde68a" },
    2: { color: "#334155", backgroundColor: "#e2e8f0" },
    3: { color: "#9a3412", backgroundColor: "#fed7aa" },
  },
  dark: {
    1: { color: "#fcd34d", backgroundColor: "rgba(251, 191, 36, 0.22)" },
    2: { color: "#e2e8f0", backgroundColor: "rgba(203, 213, 225, 0.22)" },
    3: { color: "#fdba74", backgroundColor: "rgba(249, 115, 22, 0.22)" },
  },
};
const medalFor = (position, c) => MEDALS[c.scheme === "dark" ? "dark" : "light"][position] ?? null;

// Search shows once the class is too long to scan by eye.
const SEARCH_FROM = 9;

const students = (n) => tn(n, "{0} student", "{0} students");

function ExamStandingsScreen() {
  return (
    <ThemeScope>
      <ExamStandingsContent />
    </ThemeScope>
  );
}
export default ExamStandingsScreen;

function ExamStandingsContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const { examId } = useLocalSearchParams();
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetExamStandings(user?.id, examId);
  const view = useMemo(() => toExamStandings(data?.data), [data]);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Exam"));

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel={t("Go back")} hitSlop={12} style={styles.back}>
          <Back width={22} height={22} color={c.textPrimary} />
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>{t("Standings")}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        {isLoading || !user?.id ? (
          <StandingsSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <>
            <ExamIntro exam={view?.exam} />
            {!view ? (
              <EmptyState title={t("No standings to show")} message={t("We couldn’t read the standings for this exam. Pull down to try again.")} />
            ) : !view.released ? (
              <EmptyState
                title={t("Standings not out yet")}
                message={t("Standings appear once your school publishes the results for this exam.")}
              />
            ) : !view.rows.length ? (
              <EmptyState title={t("No standings yet")} message={t("No one has scores recorded in this exam yet.")} />
            ) : (
              <>
                <MyPosition me={view.me} total={view.total} />
                <ClassList rows={view.rows} total={view.total} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Where the student came: the position, out of how many, and their GPA and total. */
function MyPosition({ me, total }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (!me) {
    return (
      <View style={styles.mine}>
        <Text style={styles.mineLabel}>{t("Your position")}</Text>
        <Text style={styles.noteText}>{t("You don’t have a position in this exam because no scores are recorded for you.")}</Text>
      </View>
    );
  }
  const first = me.position === 1;
  const line = me.tiedWith
    ? t("Tied with {0}{1}", [students(me.tiedWith), me.ahead ? t(" · ahead of {0}", [students(me.ahead)]) : ""])
    : first
      ? total > 1
        ? t("You came first in the class")
        : t("You are the only one ranked so far")
      : me.ahead
        ? t("Ahead of {0}", [students(me.ahead)])
        : t("Last in the class this time");
  const medal = medalFor(me.position, c);
  return (
    <View
      style={[styles.mine, first && { borderColor: medal?.backgroundColor }]}
      accessible
      accessibilityLabel={t("Your position: {0} of {1}. {2}.", [ordinal(me.position), total, line])}
    >
      <View style={styles.mineTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.mineLabel}>{t("Your position")}</Text>
          <Text style={styles.minePosition}>
            {ordinal(me.position)}
            <Text style={styles.mineOf}>{" "}{t("of {0}", [total])}</Text>
          </Text>
        </View>
        <View style={[styles.trophy, { backgroundColor: medal?.backgroundColor ?? c.primarySoft }]}>
          <Trophy width={26} height={26} color={medal?.color ?? c.accentIcon} />
        </View>
      </View>
      <Text style={styles.mineLine}>{line}</Text>
      <View style={styles.stats}>
        <Stat label="GPA" value={formatGpa(me.gpa)} />
        <Stat label={t("Total score")} value={formatNumber(me.totalScore)} />
        <Stat
          label={t("Result")}
          value={me.passed ? t("Passed") : me.failed ? t("Failed") : "–"}
          color={me.passed ? c.successText : me.failed ? c.dangerStrong : undefined}
        />
      </View>
    </View>
  );
}

function Stat({ label, value, color }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
    </View>
  );
}

/** Everyone, best first, with a search once the class is long. */
function ClassList({ rows, total }) {
  const styles = useThemedStyles(makeStyles);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => searchStandings(rows, query), [rows, query]);
  const searching = query.trim().length > 0;
  return (
    <View style={{ gap: 12 }}>
      <SectionHeader title={t("Class standings")} caption={t("{0} · ranked by GPA, then total score", [students(total)])} />
      {rows.length >= SEARCH_FROM ? (
        <SearchField value={query} onChangeText={setQuery} placeholder={t("Search by name")} accessibilityLabel={t("Search standings")} />
      ) : null}
      {searching && !shown.length ? (
        <EmptyState title={t("No one found")} message={t("Nobody in this exam matches “{0}”.", [query.trim()])} />
      ) : (
        <View style={styles.list}>
          {shown.map((row, i) => (
            <StandingRow key={row.id} row={row} last={i === shown.length - 1} />
          ))}
        </View>
      )}
    </View>
  );
}

function StandingRow({ row, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const medal = medalFor(row.position, c);
  return (
    <View
      style={[styles.row, !last && styles.rowDivider, row.isMe && styles.rowMine]}
      accessible
      accessibilityLabel={`${ordinal(row.position)}${row.tied ? ", tied" : ""}: ${row.isMe ? "you, " : ""}${row.name}${
        row.gpa != null ? `, GPA ${formatGpa(row.gpa)}` : ""
      }`}
    >
      <View style={[styles.badge, medal ? { backgroundColor: medal.backgroundColor } : null]}>
        <Text style={[styles.badgeText, medal && { color: medal.color }]} numberOfLines={1} adjustsFontSizeToFit>
          {row.position}
        </Text>
      </View>
      <Avatar sources={row.avatar ? [row.avatar] : []} initials={row.initials} size={40} />
      <View style={styles.rowText}>
        <View style={styles.nameLine}>
          <Text style={styles.rowName} numberOfLines={1}>
            {row.name}
          </Text>
          {row.isMe ? <Pill label={t("You")} color={c.onPrimary} backgroundColor={c.primary} style={styles.youPill} /> : null}
        </View>
        <Text style={styles.rowMeta}>
          {ordinal(row.position)}
          {row.tied ? " · tied" : ""}
        </Text>
      </View>
      {row.gpa != null ? (
        <View style={styles.rowGpa}>
          <Text style={styles.rowGpaValue}>{formatGpa(row.gpa)}</Text>
          <Text style={styles.rowMeta}>{t("GPA")}</Text>
        </View>
      ) : null}
    </View>
  );
}

function StandingsSkeleton() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }}>
      <Skeleton colorMode={mode} width={80} height={24} radius={12} />
      <Skeleton colorMode={mode} width={"70%"} height={28} />
      <Skeleton colorMode={mode} width={"100%"} height={200} radius={20} />
      {[...Array(5)].map((_, i) => (
        <Skeleton key={i} colorMode={mode} width={"100%"} height={56} />
      ))}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: { minHeight: 44, justifyContent: "center", marginHorizontal: 20, marginTop: 6 },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    heading: {
      fontFamily: "Poppins_700Bold",
      fontSize: 20,
      lineHeight: 28,
      color: c.textPrimary,
      textAlign: "center",
      paddingHorizontal: 48,
    },
    scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 20, flexGrow: 1 },

    mine: { gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    mineTop: { flexDirection: "row", alignItems: "center", gap: 12 },
    mineLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: muted },
    minePosition: { fontFamily: "Poppins_700Bold", fontSize: 40, lineHeight: 48, color: c.textPrimary },
    mineOf: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: c.textSecondary },
    mineLine: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    noteText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    trophy: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" },
    stats: {
      flexDirection: "row",
      gap: 8,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    stat: { flex: 1, gap: 2 },
    statLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    statValue: { fontFamily: "Poppins_700Bold", fontSize: 18, color: c.textPrimary },

    list: { borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
    rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowMine: { backgroundColor: c.primarySoft },
    badge: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.chip,
    },
    badgeText: { fontFamily: "Poppins_700Bold", fontSize: 14, color: c.textSecondary },
    rowText: { flex: 1, gap: 0 },
    nameLine: { flexDirection: "row", alignItems: "center", gap: 8 },
    rowName: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    youPill: { paddingVertical: 2, paddingHorizontal: 8 },
    rowGpa: { alignItems: "flex-end" },
    rowGpaValue: { fontFamily: "Poppins_700Bold", fontSize: 16, color: c.textPrimary },
    rowMeta: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
  });
};
