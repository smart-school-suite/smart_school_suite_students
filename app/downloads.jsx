import { FlatList, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCard from "../components/material/MaterialCard";
import MaterialsHeader from "../components/material/MaterialsHeader";
import { EmptyState } from "../components/ui/QueryState";
import { useDownloads } from "../hooks/api/material/useMaterials";
import { t, tn } from "../i18n/t";
import { ThemeScope, useColors, useThemedStyles } from "../theme/ThemeScope";
import { useStatusBarFor } from "../theme/useStatusBarFor";
import { formatBytes } from "../utils/appCache";
import { savedList, totalSize } from "../utils/materials";

/** Every course file kept on this phone. Needs no connection. */
export default function DownloadsPage() {
  return (
    <ThemeScope>
      <Downloads />
    </ThemeScope>
  );
}

function Downloads() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const { saved, ready } = useDownloads();
  const materials = savedList(saved);
  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <FlatList
        data={materials}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MaterialCard material={item} saved showCourse />}
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <MaterialsHeader
              title={t("Downloads")}
              subtitle={
                materials.length
                  ? tn(materials.length, "{0} file on your phone · {1}", "{0} files on your phone · {1}", [formatBytes(totalSize(materials))])
                  : null
              }
            />
          </View>
        }
        ListEmptyComponent={
          ready ? (
            <EmptyState
              title={t("Nothing downloaded yet")}
              message={t("Files you download from a course stay here, so you can open them without internet.")}
            />
          ) : null
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    list: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 12 },
  });
