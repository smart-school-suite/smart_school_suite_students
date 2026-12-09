import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Chevron } from "../../assets/icons/Chevron";
import { colorPrimitives } from "../../constants/theme";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";

// Screen shell for the sign-in flow: safe area, keyboard avoidance and a
// scroll view so the button never ends up hidden behind the keyboard.
export function AuthScreen({ children, contentStyle }) {
  return (
    <SafeAreaView
      style={[utilityStyles.flex1, { backgroundColor: "#ffff" }]}
    >
      <KeyboardAvoidingView
        style={utilityStyles.flex1}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[{ flexGrow: 1, paddingBottom: 24 }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AuthHeader({ title, onBack }) {
  return (
    <View
      style={[
        utilityStyles.flexRow,
        utilityStyles.alignCenter,
        utilityStyles.w100,
        utilityStyles.justifyBetween,
      ]}
    >
      <Pressable
        onPress={onBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Chevron width={24} height={24} color={colorPrimitives.light.colorTextPrimary} />
      </Pressable>
      <Text style={[utilityStyles.textXl, utilityStyles.fontBold, lightModeStyles.textLight]}>
        {title}
      </Text>
      <View style={{ width: 24 }} />
    </View>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: "#FDECEA",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderWidth: 0.5,
        borderColor: "#e53935",
      }}
    >
      <Text style={[utilityStyles.fontMedium, utilityStyles.textSm, { color: "#B71C1C" }]}>
        {message}
      </Text>
    </View>
  );
}

export function FormNotice({ message }) {
  if (!message) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: "#E8F5E9",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
      }}
    >
      <Text style={[utilityStyles.fontMedium, utilityStyles.textSm, { color: "#1B5E20" }]}>
        {message}
      </Text>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading = false, disabled = false }) {
  const isDisabled = loading || disabled;
  return (
    <TouchableOpacity
      style={[
        lightModeStyles.bgPrimary,
        utilityStyles.w100,
        utilityStyles.roundedCircle,
        { height: 58, padding: 20, justifyContent: "center", opacity: isDisabled ? 0.6 : 1 },
      ]}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      <View
        style={[
          utilityStyles.flexRow,
          utilityStyles.gSm,
          utilityStyles.alignCenter,
          utilityStyles.justifyCenter,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colorPrimitives.light.colorOnPrimary} />
        ) : null}
        <Text
          style={[utilityStyles.textSm, lightModeStyles.colorOnPrimary, utilityStyles.fontSemiBold]}
        >
          {title}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
