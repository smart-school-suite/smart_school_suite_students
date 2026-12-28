import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useMemo, useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { HeartFilled } from "../../assets/icons/HeartFilled";
import { HeartLine } from "../../assets/icons/HeartLine";
import { Location } from "../../assets/icons/Location";
import { UserLine } from "../../assets/icons/UserLine";
import Pill from "../../components/home/Pill";
import { useSchoolEvent, useToggleSchoolEventLike } from "../../hooks/api/event/useSchoolEvents";
import { useNow } from "../../hooks/useNow";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { toEventDetail } from "../../utils/eventData";
import { describeApiError } from "../../utils/safe";
import RichContent from "../../components/ui/RichContent";
import { t, tn } from "../../i18n/t";

// Shown for an event without a picture (the same as on Home).
const EVENT_IMAGE = require("../../assets/images/event-img.jpg");
const HERO_HEIGHT = 300;
const LIKED = "#e0245e";

/**
 * A school event the student is invited to: its pictures, when and where it
 * is, who organises it, what it is about and its tags, with a like button.
 * Opened from Home or from an event notification.
 */
export default function EventDetailScreen() {
  return (
    <ThemeScope>
      <EventDetailContent />
    </ThemeScope>
  );
}

function EventDetailContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const insets = useSafeAreaInsets();
  const now = useNow(60000);
  const params = useLocalSearchParams();
  const eventId = typeof params.eventId === "string" ? params.eventId : null;
  const authUser = useSelector((state) => state.auth.user);
  const eventQuery = useSchoolEvent(eventId, authUser?.id);
  const toggleLike = useToggleSchoolEventLike(authUser?.id);
  const event = useMemo(() => toEventDetail(eventQuery.data?.data, now), [eventQuery.data, now]);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Home"));

  const [refreshing, setRefreshing] = useState(false);
  const { refetch } = eventQuery;
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const backButton = (
    <Pressable
      onPress={goBack}
      accessibilityRole="button"
      accessibilityLabel={t("Go back")}
      hitSlop={8}
      style={({ pressed }) => [styles.back, { top: insets.top + 8 }, pressed && styles.backPressed]}
    >
      <Back width={22} height={22} color="#ffffff" />
    </Pressable>
  );

  if (!event) {
    const failed = eventQuery.isError || !eventId;
    const problem = failed ? describeApiError(eventQuery.error) : null;
    return (
      <SafeAreaView style={styles.screen} edges={["bottom"]}>
        <View style={[styles.hero, styles.heroEmpty]}>
          {failed ? null : <Skeleton colorMode={c.scheme} width="100%" height={HERO_HEIGHT} radius={0} />}
          {backButton}
        </View>
        <View style={styles.body}>
          {failed ? (
            <View style={styles.problem}>
              <Text style={styles.problemTitle}>
                {!eventId || problem?.kind === "notFound" ? t("This event isn’t available") : problem.title}
              </Text>
              <Text style={styles.problemText}>
                {!eventId || problem?.kind === "notFound"
                  ? t("It may have been removed, or you weren’t invited to it.")
                  : problem.message}
              </Text>
              {eventId && problem?.kind !== "notFound" ? (
                <Pressable onPress={refresh} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && { opacity: 0.85 }]}>
                  <Text style={styles.retryText}>{t("Try again")}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <>
              <Skeleton colorMode={c.scheme} width="40%" height={22} radius={11} />
              <Skeleton colorMode={c.scheme} width="90%" height={30} radius={8} />
              <Skeleton colorMode={c.scheme} width="100%" height={150} radius={20} />
              <Skeleton colorMode={c.scheme} width="100%" height={90} radius={12} />
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const Heart = event.liked ? HeartFilled : HeartLine;
  const status =
    event.status === "ongoing"
      ? { color: c.successText, backgroundColor: c.successSoft }
      : event.status === "ended"
        ? { color: c.textSecondary, backgroundColor: c.chip }
        : { color: c.primaryText, backgroundColor: c.primarySoft };
  const likesText =
    event.likes === 0
      ? t("Be the first to like this event")
      : event.liked
        ? event.likes === 1
          ? t("You like this event")
          : tn(event.likes - 1, "You and {0} other like this", "You and {0} others like this")
        : tn(event.likes, "{0} person likes this", "{0} people like this");

  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textSecondary} colors={[c.primary]} />}
      >
        <View style={styles.hero}>
          <Gallery images={event.images} title={event.title} />
          {backButton}
        </View>

        <View style={styles.body}>
          <View style={styles.pills}>
            <Pill label={event.statusLabel} {...status} />
            {event.category ? <Pill label={event.category} color={c.textSecondary} backgroundColor={c.chip} /> : null}
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {event.title}
          </Text>

          <View style={styles.facts}>
            <Fact Icon={CalendarLine} title={event.when.day} text={event.when.time} />
            {event.location ? <Fact Icon={Location} title={event.location} text={t("Location")} /> : null}
            {event.organizer ? <Fact Icon={UserLine} title={event.organizer} text={t("Organiser")} /> : null}
          </View>

          {event.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("About this event")}</Text>
              <RichContent html={event.description} style={styles.description} selectable />
            </View>
          ) : null}

          {event.tags.length ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("Tags")}</Text>
              <View style={styles.tags}>
                {event.tags.map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.likesText} numberOfLines={2}>
          {likesText}
        </Text>
        <Pressable
          onPress={() => toggleLike.mutate(event.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: event.liked }}
          accessibilityLabel={`${event.liked ? t("Unlike") : t("Like")} ${event.title}, ${tn(event.likes, "{0} like", "{0} likes")}`}
          style={({ pressed }) => [styles.like, event.liked && styles.likeOn, pressed && { opacity: 0.8 }]}
        >
          <Heart width={20} height={20} color={event.liked ? LIKED : c.textPrimary} />
          <Text style={[styles.likeText, event.liked && styles.likeTextOn]}>{event.liked ? t("Liked") : t("Like")}</Text>
          <Text style={[styles.likeCount, event.liked && styles.likeTextOn]}>{event.likes}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

/** The event's pictures, one per page, with dots when there are several. */
function Gallery({ images, title }) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  if (!images.length) {
    return <Image source={EVENT_IMAGE} style={[styles.heroImage, { width }]} accessibilityLabel={title} />;
  }
  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={64}
      >
        {images.map((uri, i) => (
          <Image
            key={uri}
            source={{ uri }}
            style={[styles.heroImage, { width }]}
            accessibilityLabel={t("{0}, picture {1} of {2}", [title, i + 1, images.length])}
          />
        ))}
      </ScrollView>
      {images.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {images.map((uri, i) => (
            <View key={uri} style={[styles.dot, i === page && styles.dotOn]} />
          ))}
        </View>
      ) : null}
    </>
  );
}

/** An icon, a main line and a quieter second line. */
function Fact({ Icon, title, text }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.fact}>
      <View style={styles.factIcon}>
        <Icon width={20} height={20} color={c.scheme === "dark" ? c.primaryText : c.primary} />
      </View>
      <View style={styles.factText}>
        <Text style={styles.factTitle}>{title}</Text>
        {text ? <Text style={styles.factSub}>{text}</Text> : null}
      </View>
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    scroll: { paddingBottom: 24 },
    hero: { height: HERO_HEIGHT, backgroundColor: c.card },
    heroEmpty: { overflow: "hidden" },
    heroImage: { height: HERO_HEIGHT, resizeMode: "cover", backgroundColor: c.card },
    back: {
      position: "absolute",
      left: 16,
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(0, 0, 0, 0.45)",
    },
    backPressed: { backgroundColor: "rgba(0, 0, 0, 0.65)" },
    // Above the 24px the content sheet overlaps the pictures by.
    dots: { position: "absolute", bottom: 38, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255, 255, 255, 0.55)" },
    dotOn: { width: 18, backgroundColor: "#ffffff" },

    body: {
      gap: 16,
      marginTop: -24,
      paddingHorizontal: 20,
      paddingTop: 22,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: c.background,
    },
    pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 32, color: c.textPrimary },

    facts: { gap: 14, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    fact: { flexDirection: "row", alignItems: "center", gap: 12 },
    factIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft },
    factText: { flex: 1, gap: 1 },
    factTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    factSub: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: muted },

    section: { gap: 8 },
    sectionTitle: { fontFamily: "Poppins_700Bold", fontSize: 16, color: c.textPrimary },
    description: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.textSecondary },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: c.chip },
    tagText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary },

    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      backgroundColor: c.background,
    },
    likesText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: muted },
    like: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 18,
      height: 46,
      borderRadius: 23,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    likeOn: { borderColor: "rgba(224, 36, 94, 0.45)", backgroundColor: "rgba(224, 36, 94, 0.1)" },
    likeText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    likeCount: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textSecondary, fontVariant: ["tabular-nums"] },
    likeTextOn: { color: LIKED },

    problem: { alignItems: "center", gap: 6, paddingVertical: 32, paddingHorizontal: 16 },
    problemTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, textAlign: "center", color: c.textPrimary },
    problemText: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, textAlign: "center", color: muted },
    retry: { marginTop: 10, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999, backgroundColor: c.primary },
    retryText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.onPrimary },
  });
};
