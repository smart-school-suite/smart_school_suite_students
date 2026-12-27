import { Image, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, Line, RadialGradient, Rect, Stop } from "react-native-svg";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

const LOGO = require("../../assets/images/app-logo.png");

/** The app icon (white logo on the brand blue) as a rounded tile. */
export function AppLogo({ size = 40, shadow = false }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[{ width: size, height: size, borderRadius: size * 0.26 }, shadow && styles.logoShadow]}>
      <Image
        source={LOGO}
        style={{ width: size, height: size, borderRadius: size * 0.26 }}
        accessibilityRole="image"
        accessibilityLabel="Smart School Suite logo"
      />
    </View>
  );
}

/** The logo with the app's name, at the top of the sign-in screens. */
export function AuthBrand() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.brand}>
      <AppLogo size={40} />
      <Text style={styles.brandName}>Smart School Suite</Text>
    </View>
  );
}

const GRID = 32;

/**
 * The welcome screen's panel, after the desktop app's sign-in hero: the
 * brand's pale blue with a soft glow and a faint grid, the logo in the
 * middle, and its line "Everything connected. Nothing scattered."
 */
export function AuthHero({ width, height }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const dark = c.scheme === "dark";
  const cols = Math.ceil(width / GRID);
  const rows = Math.ceil(height / GRID);
  const lineColor = dark ? "#ffffff" : "#083049";
  return (
    <View style={[styles.hero, { width, height }]}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="46%" r="45%">
            <Stop offset="0" stopColor="#0EA7E9" stopOpacity={dark ? 0.28 : 0.18} />
            <Stop offset="1" stopColor="#0EA7E9" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {Array.from({ length: cols + 1 }, (_, i) => (
          <Line key={`v${i}`} x1={i * GRID} y1={0} x2={i * GRID} y2={height} stroke={lineColor} strokeOpacity={dark ? 0.05 : 0.045} strokeWidth={1} />
        ))}
        {Array.from({ length: rows + 1 }, (_, i) => (
          <Line key={`h${i}`} x1={0} y1={i * GRID} x2={width} y2={i * GRID} stroke={lineColor} strokeOpacity={dark ? 0.05 : 0.045} strokeWidth={1} />
        ))}
        <Rect x={0} y={0} width={width} height={height} fill="url(#glow)" />
      </Svg>
      <View style={styles.heroCenter}>
        <AppLogo size={104} shadow />
        <View style={{ alignItems: "center", gap: 2 }}>
          <Text style={styles.heroTagline}>Everything connected. Nothing scattered.</Text>
          <Text style={styles.heroName}>Smart School Suite</Text>
        </View>
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    logoShadow: {
      backgroundColor: c.primary,
      shadowColor: "#083049",
      shadowOpacity: 0.22,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 14 },
      elevation: 10,
    },
    brand: { flexDirection: "row", alignItems: "center", gap: 10 },
    brandName: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: c.textPrimary },
    hero: { overflow: "hidden", backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
    heroCenter: { alignItems: "center", gap: 20 },
    heroTagline: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary, textAlign: "center" },
    heroName: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.textSecondary },
  });
