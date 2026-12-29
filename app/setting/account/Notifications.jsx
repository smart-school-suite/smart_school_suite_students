import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Switch, Text, View } from "react-native";
import { useSelector } from "react-redux";
import { Skeleton } from "moti/skeleton";
import { BellFilled } from "../../../assets/icons/BellFilled";
import {
  ElectionButton as Button,
  ElectionScreen as Screen,
  Notice,
  SectionTitle,
} from "../../../components/election/ElectionUi";
import { QueryError } from "../../../components/ui/QueryState";
import {
  useNotificationPreferences,
  useSendTestNotification,
  useUpdateNotificationPreferences,
} from "../../../hooks/api/notification/useNotificationPreferences";
import { usePushPermission } from "../../../hooks/usePushPermission";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { devicePermissionInfo, toPreferences } from "../../../utils/notificationPreferences";
import { getApiErrorMessage } from "../../../utils/safe";
import { t } from "../../../i18n/t";

/**
 * Which notifications also alert the student on their phone
 * (GET/PUT student/notification-preferences). The in-app list always gets
 * everything; only push can be turned off, altogether or per category.
 */
export default function NotificationSettingsScreen() {
  return (
    <ThemeScope>
      <NotificationSettingsContent />
    </ThemeScope>
  );
}

function NotificationSettingsContent() {
  const router = useRouter();
  const c = useColors();
  const user = useSelector((state) => state.auth.user);
  const query = useNotificationPreferences(user?.id);
  const update = useUpdateNotificationPreferences(user?.id);
  const test = useSendTestNotification();
  const { permission, allow, reconnect, problem } = usePushPermission();
  const [testResult, setTestResult] = useState(null);
  const prefs = toPreferences(query.data);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  const change = (changes) => {
    update.reset();
    update.mutate(changes);
  };

  const sendTest = () => {
    setTestResult(null);
    test.mutate(undefined, {
      onSuccess: () => setTestResult({ tone: "success", text: t("Sent. It should arrive in a few seconds.") }),
      onError: (error) =>
        setTestResult({
          tone: "danger",
          text:
            error?.response?.status === 429
              ? t("You've sent a few already. Wait a minute and try again.")
              : getApiErrorMessage(error, t("The test notification couldn't be sent. Try again.")),
        }),
    });
  };

  return (
    <Screen
      title={t("Notifications")}
      onBack={goBack}
      refreshControl={
        <RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={c.textSecondary} colors={[c.primary]} />
      }
    >
      {query.isLoading || !user?.id ? (
        <LoadingState />
      ) : query.isError && !prefs ? (
        <QueryError error={query.error} onRetry={query.refetch} />
      ) : prefs ? (
        <>
          <Notice tone="info">{t("Every notification always appears in your notification list in the app. These settings choose which ones also alert you on your phone.")}</Notice>

          <DeviceCard permission={permission} problem={problem} onAllow={allow} onRetry={reconnect} />

          {update.isError ? (
            <Notice tone="danger" title={t("Your change wasn't saved")}>
              {getApiErrorMessage(update.error, t("Check your connection and try again."))}
            </Notice>
          ) : null}

          <View style={{ gap: 8 }}>
            <SectionTitle title={t("Phone alerts")} />
            <View style={styleCard(c)}>
              <ToggleRow
                label={t("Push notifications")}
                hint={prefs.pushEnabled ? t("On for the topics below") : t("Off for everything")}
                value={prefs.pushEnabled}
                onChange={(v) => change({ push_enabled: v })}
                icon
                last
              />
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <SectionTitle title={t("Alert me about")} caption={prefs.pushEnabled ? null : t("Turn on push to choose")} />
            <View style={styleCard(c)}>
              {prefs.categories.map((cat, i) => (
                <ToggleRow
                  key={cat.key}
                  label={cat.label}
                  hint={cat.hint}
                  value={prefs.pushEnabled && cat.enabled}
                  disabled={!prefs.pushEnabled}
                  onChange={(v) => change({ categories: { [cat.key]: v } })}
                  last={i === prefs.categories.length - 1}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 10 }}>
            <SectionTitle title={t("Check it works")} />
            <Button variant="outline" label={t("Send a test notification")} onPress={sendTest} busy={test.isPending} />
            {testResult ? <Notice tone={testResult.tone}>{testResult.text}</Notice> : null}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styleCard = (c) => ({
  backgroundColor: c.card,
  borderRadius: 20,
  borderWidth: 1,
  borderColor: c.border,
  overflow: "hidden",
});

/** What the phone allows, with a way to allow it when it doesn't. */
function DeviceCard({ permission, problem, onAllow, onRetry }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const info = devicePermissionInfo(permission, problem);
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };
  const tone = {
    on: { dot: c.success },
    blocked: { dot: c.danger },
    problem: { dot: c.danger },
    ask: { dot: c.warnText ?? c.primary },
  }[info.state] ?? { dot: c.textSecondary };
  return (
    <View style={[styleCard(c), styles.device]} accessible={info.state !== "ask" && info.state !== "blocked"}>
      <View style={styles.deviceHead}>
        <View style={[styles.statusDot, { backgroundColor: tone.dot }]} />
        <Text style={styles.deviceTitle}>{info.title}</Text>
      </View>
      {info.text ? <Text style={styles.deviceText}>{info.text}</Text> : null}
      {info.state === "ask" || info.state === "blocked" ? (
        <Button label={info.state === "ask" ? t("Allow notifications") : t("Open phone settings")} onPress={onAllow} />
      ) : null}
      {info.state === "problem" ? <Button variant="outline" label={t("Try again")} onPress={retry} busy={retrying} /> : null}
    </View>
  );
}

function ToggleRow({ label, hint, value, onChange, disabled = false, last = false, icon = false }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={() => !disabled && onChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint ?? undefined}
      accessibilityState={{ checked: value, disabled }}
      style={({ pressed }) => [styles.row, pressed && !disabled && styles.rowPressed]}
    >
      {icon ? (
        <View style={styles.iconTile}>
          <BellFilled width={18} height={18} color={c.accentIcon} />
        </View>
      ) : null}
      <View style={[styles.rowBody, !icon && styles.rowBodyPlain, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0, opacity: disabled ? 0.5 : 1 }}>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
          {hint ? (
            <Text style={styles.hint} numberOfLines={2}>
              {hint}
            </Text>
          ) : null}
        </View>
        <Switch
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          trackColor={{ false: c.scheme === "dark" ? "#3f3f46" : "#d4d4d8", true: c.primary }}
          thumbColor="#ffffff"
          activeThumbColor="#ffffff"
          ios_backgroundColor={c.scheme === "dark" ? "#3f3f46" : "#d4d4d8"}
          // The row reads as the switch; this one is only what it looks like.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      </View>
    </Pressable>
  );
}

function LoadingState() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 20 }} accessibilityLabel={t("Loading")} accessibilityRole="progressbar">
      <Skeleton colorMode={mode} width={"100%"} height={70} radius={16} />
      <Skeleton colorMode={mode} width={"100%"} height={90} radius={20} />
      <Skeleton colorMode={mode} width={"100%"} height={72} radius={20} />
      <Skeleton colorMode={mode} width={"100%"} height={8 * 66} radius={20} />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    device: { padding: 16, gap: 10 },
    deviceHead: { flexDirection: "row", alignItems: "center", gap: 8 },
    statusDot: { width: 9, height: 9, borderRadius: 5 },
    deviceTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    deviceText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },

    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
    rowPressed: { backgroundColor: c.scheme === "dark" ? "#1f1f23" : c.pressed },
    iconTile: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 10, paddingRight: 16 },
    rowBodyPlain: { paddingLeft: 0 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    label: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  });
