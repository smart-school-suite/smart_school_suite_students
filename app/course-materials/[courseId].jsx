import { useLocalSearchParams } from "expo-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import MaterialCard from "../../components/material/MaterialCard";
import MaterialsHeader from "../../components/material/MaterialsHeader";
import { CourseListSkeleteon } from "../../components/skeleton/CourseScreenSkeleton";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useDownloads, useMaterials } from "../../hooks/api/material/useMaterials";
import { t } from "../../i18n/t";
import { materialDownloads } from "../../services/materialDownloads";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { allMaterials, savedList } from "../../utils/materials";

// Shorter lists than this don't need a search box.
const SEARCH_FROM = 8;

/** What the lecturers of a course have shared. Offline, what is on the phone. */
export default function CourseMaterialsPage() {
  return (
    <ThemeScope>
      <CourseMaterials />
    </ThemeScope>
  );
}

function CourseMaterials() {
  const { courseId, title } = useLocalSearchParams();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const list = useMaterials(user?.id, courseId, search);
  const downloads = useDownloads();
  const [refreshing, setRefreshing] = useState(false);

  const pages = list.data?.pages;
  const loaded = useMemo(() => allMaterials(pages), [pages]);
  useEffect(() => {
    if (loaded.length) materialDownloads.learn(loaded);
  }, [loaded]);

  const offline = list.isError && !loaded.length;
  const materials = offline ? savedList(downloads.saved, courseId) : loaded;
  const total = pages?.[0]?.meta?.pagination?.total ?? 0;
  const searchable = !offline && (query !== "" || total > SEARCH_FROM);

  const refresh = async () => {
    setRefreshing(true);
    await list.refetch();
    setRefreshing(false);
  };

  const nothing = offline ? (
    <QueryError error={list.error} onRetry={list.refetch} />
  ) : list.isPending ? (
    <CourseListSkeleteon />
  ) : search ? (
    <EmptyState title={t("Nothing found")} message={t("No material matches “{0}”.", [search])} />
  ) : (
    <EmptyState title={t("Nothing shared yet")} message={t("Notes, slides and exercises from your lecturer will appear here.")} />
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <FlatList
        data={materials}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MaterialCard material={item} saved={Boolean(downloads.saved[item.id])} active={downloads.active[item.id]} />}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <MaterialsHeader title={t("Learning materials")} subtitle={title} />
            {searchable ? <SearchField value={query} onChangeText={setQuery} placeholder={t("Search materials")} /> : null}
            {offline && materials.length ? (
              <Text style={styles.note} accessibilityRole="alert">
                {t("Your school can’t be reached. These are the files on your phone.")}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={nothing}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={c.primary} /> : null}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.primary} colors={[c.primary]} progressBackgroundColor={c.card} />
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
    note: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  });
