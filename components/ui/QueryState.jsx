import { Image, Pressable, Text, View } from "react-native";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
import { getApiErrorMessage } from "../../utils/safe";

const notFoundImage = require("../../assets/images/maskot/404.png");

// Shown when a request fails, with a way to try again.
export function QueryError({ error, onRetry, message }) {
  const text = message ?? getApiErrorMessage(error, "We could not load this information.");
  return (
    <View
      style={[
        utilityStyles.flexCol,
        utilityStyles.alignCenter,
        utilityStyles.justifyCenter,
        utilityStyles.gMd,
        { paddingVertical: 40, paddingHorizontal: 12 },
      ]}
    >
      <Text style={[utilityStyles.fontMedium, lightModeStyles.textLight, utilityStyles.textCenter]}>
        {text}
      </Text>
      {typeof onRetry === "function" ? (
        <Pressable
          onPress={() => onRetry()}
          accessibilityRole="button"
          style={[
            lightModeStyles.bgPrimary,
            utilityStyles.roundedCircle,
            { paddingHorizontal: 24, paddingVertical: 12 },
          ]}
        >
          <Text style={[lightModeStyles.colorOnPrimary, utilityStyles.fontSemiBold, utilityStyles.textSm]}>
            Try Again
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Shown when a request succeeded but returned nothing.
export function EmptyState({ message = "Nothing to show yet." }) {
  return (
    <View
      style={[
        utilityStyles.flexCol,
        utilityStyles.alignCenter,
        utilityStyles.justifyCenter,
        utilityStyles.gSm,
        { paddingVertical: 24 },
      ]}
    >
      <Image source={notFoundImage} style={{ width: 200, height: 200, resizeMode: "contain" }} />
      <Text style={[utilityStyles.fontMedium, lightModeStyles.textLight, utilityStyles.textCenter]}>
        {message}
      </Text>
    </View>
  );
}
