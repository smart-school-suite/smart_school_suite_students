import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import SectionHeader from "../../components/home/SectionHeader";
import ResitCard from "../../components/resit/ResitCard";
import FilterTab from "../../components/ui/FilterTab";
import { colorPrimitives } from "../../constants/theme";
import { resitDetailsResponses, studentResitsResponse } from "../../mocks/resits";
import { resitTotals, toResits, toResitSections, toResitTabs } from "../../utils/resitData";
import { formatAmount, getCurrencyLabel } from "../../utils/student";

const c = colorPrimitives;

// Until the API is wired in, the mocks stand in for its responses.
const MOCK_SECTIONS = toResitSections(toResits(studentResitsResponse, resitDetailsResponses));

/** What is left to pay across the resits on show. */
function Summary({ totals, currency }) {
  const clear = totals.balance <= 0;
  return (
    <View style={styles.summary}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.summaryLabel}>{clear ? "Resit fees" : "Resit fees to pay"}</Text>
        {clear ? (
          <View style={styles.clearRow}>
            <CheckFilled width={20} height={20} color={c.success[500]} />
            <Text style={styles.clearText}>All paid</Text>
          </View>
        ) : (
          <Text style={styles.summaryAmount}>
            {formatAmount(totals.balance)}
            <Text style={styles.summaryCurrency}> {currency}</Text>
          </Text>
        )}
      </View>
      <View style={styles.summarySide}>
        <Text style={styles.sideValue}>
          {totals.settled}/{totals.count}
        </Text>
        <Text style={styles.sideLabel}>paid</Text>
      </View>
    </View>
  );
}

function ResitScreen({ sections = MOCK_SECTIONS }) {
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const tabs = useMemo(() => toResitTabs(sections), [sections]);
  const [tab, setTab] = useState("all");

  const visible = tab === "all" ? sections : sections.filter((s) => s.id === tab);
  const totals = useMemo(() => resitTotals(visible.flatMap((s) => s.resits)), [visible]);

  const open = (resit) => SheetManager.show("resit-sheet", { payload: { resit, currency } });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Resits
          </Text>
          <Text style={styles.subtitle}>Courses you need to retake and their fees</Text>
        </View>

        {sections.length ? (
          <>
            <Summary totals={totals} currency={currency} />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabsScroller}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
            >
              {tabs.map((t) => (
                <FilterTab key={t.id} label={t.label} count={t.count} selected={tab === t.id} onPress={() => setTab(t.id)} />
              ))}
            </ScrollView>

            {visible.map((section) => {
              const s = resitTotals(section.resits);
              return (
                <View key={section.id} style={styles.group}>
                  <SectionHeader
                    title={section.title}
                    caption={
                      section.isCarryOver
                        ? `Carried into this year · ${s.count} ${s.count === 1 ? "course" : "courses"}`
                        : `${s.count} ${s.count === 1 ? "resit" : "resits"}${s.balance ? ` · ${formatAmount(s.balance)} ${currency} to pay` : " · all paid"}`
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
          <View style={styles.empty}>
            <CheckFilled width={28} height={28} color={c.success[500]} />
            <Text style={styles.emptyTitle}>No resits</Text>
            <Text style={styles.emptyText}>You passed every course. Nothing to retake.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ResitScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.light.colorSurface },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
  header: { gap: 2 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextMuted },
  summaryAmount: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 36, color: c.light.colorTextPrimary },
  summaryCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextSecondary },
  clearRow: { flexDirection: "row", alignItems: "center", gap: 8, height: 36 },
  clearText: { fontFamily: "Poppins_700Bold", fontSize: 20, color: c.light.colorTextPrimary },
  summarySide: {
    alignItems: "center",
    paddingLeft: 16,
    borderLeftWidth: 1,
    borderLeftColor: c.light.colorBorder,
  },
  sideValue: { fontFamily: "Poppins_700Bold", fontSize: 20, color: c.light.colorTextPrimary },
  sideLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
  tabs: { columnGap: 8, paddingHorizontal: 20 },
  group: { gap: 12 },
  empty: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: c.light.colorTextMuted },
});
