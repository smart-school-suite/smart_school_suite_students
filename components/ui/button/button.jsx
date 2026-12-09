import { forwardRef, memo, useCallback, useMemo } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { colorPrimitives } from "../../../constants/theme";
import { lightModeStyles } from "../../../styles/theme/light";
import { utilityStyles } from "../../../styles/utility";

const SIZES = {
  sm: { height: 40, paddingHorizontal: 14 },
  md: { height: 48, paddingHorizontal: 18 },
  lg: { height: 58, paddingHorizontal: 20 },
};

const Button = forwardRef((props, ref) => {
  const {
    title,
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    testID,
    style,
    accessibilityLabel,
    onPress,
  } = props;

  const handlePress = useCallback(
    (e) => {
      if (!disabled && !loading && onPress) onPress(e);
    },
    [disabled, loading, onPress]
  );

  const isOutline = variant === "outline" || variant === "ghost";
  const containerStyle = [
    utilityStyles.flexRow,
    utilityStyles.alignCenter,
    utilityStyles.justifyCenter,
    utilityStyles.roundedCircle,
    SIZES[size] ?? SIZES.md,
    isOutline
      ? {
          backgroundColor: "transparent",
          borderWidth: variant === "outline" ? 1 : 0,
          borderColor: colorPrimitives.light.colorPrimary,
        }
      : lightModeStyles.bgPrimary,
    fullWidth && utilityStyles.w100,
    (disabled || loading) && { opacity: 0.6 },
  ];
  const textStyle = [
    utilityStyles.textSm,
    utilityStyles.fontSemiBold,
    isOutline ? lightModeStyles.colorPrimary : lightModeStyles.colorOnPrimary,
  ];

  const leftIconEl = useMemo(
    () => leftIcon && <View style={{ marginRight: 8 }}>{leftIcon}</View>,
    [leftIcon]
  );
  const rightIconEl = useMemo(
    () => rightIcon && <View style={{ marginLeft: 8 }}>{rightIcon}</View>,
    [rightIcon]
  );

  return (
      <TouchableOpacity
        ref={ref}
        activeOpacity={0.7}
        onPress={handlePress}
        disabled={disabled || loading}
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        testID={testID}
        style={[containerStyle, style]} // `style` prop wins
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={
              variant === "outline" || variant === "ghost"
                ? colorPrimitives.light.colorPrimary
                : "#FFFFFF"
            }
          />
        ) : (
          <>
            {leftIconEl}
            <Text style={textStyle}>{title}</Text>
            {rightIconEl}
          </>
        )}
      </TouchableOpacity>
  );
});

Button.displayName = "Button";

export default memo(Button);