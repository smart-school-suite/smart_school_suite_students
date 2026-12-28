import { Skeleton } from "moti/skeleton";
import { View } from "react-native";
import { useColors } from "../../theme/ThemeScope";
import { t } from "../../i18n/t";

/**
 * Placeholder for a finance page while its data loads: the summary card and
 * optionally a row of tabs (above the card with `tabsFirst`, as on the
 * tuition page), then a section title and a list card.
 */
export default function FinanceSkeleton({ tabs = 0, tabsFirst = false, rows = 3, summaryHeight = 150 }) {
  const mode = useColors().scheme;
  const tabRow = tabs ? (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {Array.from({ length: tabs }, (_, i) => (
        <Skeleton key={i} colorMode={mode} width={i === 0 ? 110 : 90} height={40} radius={999} />
      ))}
    </View>
  ) : null;
  return (
    <View style={{ gap: 20 }} accessibilityLabel={t("Loading")} accessibilityRole="progressbar">
      {tabsFirst ? tabRow : null}
      <Skeleton colorMode={mode} width={"100%"} height={summaryHeight} radius={20} />
      {tabsFirst ? null : tabRow}
      <View style={{ gap: 10 }}>
        <Skeleton colorMode={mode} width={120} height={18} />
        <Skeleton colorMode={mode} width={"100%"} height={rows * 76} radius={20} />
      </View>
    </View>
  );
}
