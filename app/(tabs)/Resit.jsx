import { useMemo, useState } from "react";
import { Skeleton } from "moti/skeleton";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import SectionHeader from "../../components/home/SectionHeader";
import ResitCard from "../../components/resit/ResitCard";
import ResitTimetableLinks from "../../components/resit/ResitTimetableLinks";
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useGetAllResit } from "../../hooks/api/resit/useGetAllResit";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { searchResitSections, toResits, toResitSections, toResitTabs } from "../../utils/resitData";
import { getCurrencyLabel } from "../../utils/student";
import { t as tr, tn } from "../../i18n/t";
import { useOpenFromLink } from "../../hooks/useOpenFromLink";

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Tabs and cards while the resits load. */
function ResitSkeleton() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[90, 150, 160].map((w) => (
          <Skeleton key={w} colorMode={mode} width={w} height={40} radius={999} />
        ))}
      </View>
      <Skeleton colorMode={mode} width={"100%"} height={48} radius={16} />
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ gap: 12 }}>
          {i === 0 ? <Skeleton colorMode={mode} width={140} height={22} /> : null}
          <Skeleton colorMode={mode} width={"100%"} height={250} radius={20} />
        </View>
      ))}
    </View>
  );
}

function ResitScreen() {
  return (
    <ThemeScope>
      <ResitContent />
    </ThemeScope>
  );
}

function ResitContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetAllResit(user?.id);
  const sections = useMemo(() => toResitSections(toResits(data?.data)), [data]);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const matches = useMemo(() => searchResitSections(sections, query), [sections, query]);

  // The tabs stay put while searching; their counts say how many match.
  const tabs = useMemo(() => {
    const base = toResitTabs(sections);
    if (!searching) return base;
    const counts = toResitTabs(matches);
    return base.map((t) => ({ ...t, count: counts.find((m) => m.id === t.id)?.count ?? 0 }));
  }, [sections, matches, searching]);

  const activeTab = tabs.some((t) => t.id === tab) ? tab : "all";
  const visible = activeTab === "all" ? matches : matches.filter((s) => s.id === activeTab);
  const found = visible.reduce((sum, s) => sum + s.resits.length, 0);
  const inTab = activeTab === "all" ? "" : tr(" in {0}", [tabs.find((tab) => tab.id === activeTab)?.label ?? tr("this tab")]);

  const open = (resit) => SheetManager.show("resit-sheet", { payload: { resit, currency, scheme: c.scheme } });
  // A notification about one resit opens it (?resitId=).
  const allResits = useMemo(() => sections.flatMap((s) => s.resits), [sections]);
  useOpenFromLink("resitId", allResits, open);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">{tr("Resits")}</Text>
          <Text style={styles.subtitle}>{tr("Courses you need to retake and their fees")}</Text>
        </View>

        {user?.id ? <ResitTimetableLinks studentId={user.id} /> : null}

        {isLoading || !user?.id ? (
          <ResitSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : sections.length ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabsScroller}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
            >
              {tabs.map((t) => (
                <FilterTab key={t.id} label={t.label} count={t.count} selected={activeTab === t.id} onPress={() => setTab(t.id)} />
              ))}
            </ScrollView>

            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder={tr("Search by course, code or unpaid")}
              accessibilityLabel={tr("Search resits")}
            />

            {searching && found ? (
              <Text style={styles.resultCount} accessibilityLiveRegion="polite">
                {tn(found, "{0} resit matches “{1}”{2}", "{0} resits match “{1}”{2}", [query.trim(), inTab])}
              </Text>
            ) : null}

            {searching && !found ? (
              <EmptyState
                title={tr("No resits found")}
                message={`Nothing matches “${query.trim()}”${inTab}. Try a course name, a code like MAT101, or paid / unpaid.`}
              />
            ) : null}

            {visible.map((section) => {
              const settled = section.resits.filter((r) => r.status === "paid").length;
              return (
                <View key={section.id} style={styles.group}>
                  <SectionHeader
                    title={section.title}
                    caption={
                      section.isCarryOver
                        ? tr("Carried into this year · {0}", [tn(section.resits.length, "{0} course", "{0} courses")])
                        : `${tn(section.resits.length, "{0} resit", "{0} resits")} · ${tr("{0} paid", [settled])}`
                    }
                  />
                  {section.resits.map((resit) => (
                    <ResitCard key={resit.id} resit={resit} currency={currency} onPress={() => open(resit)} />
                  ))}
                </View>
              );
            })}
          </>
        ) : (
          <EmptyState mascot="happy" title={tr("No resits")} message={tr("You passed every course. Nothing to retake.")} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ResitScreen;

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
    header: { gap: 2 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    resultCount: {
      fontFamily: "Poppins_500Medium",
      fontSize: 13,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
    tabs: { columnGap: 8, paddingHorizontal: 20 },
    group: { gap: 12 },
  });
