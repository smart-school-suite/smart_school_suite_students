import { Skeleton } from "moti/skeleton";
import { StyleSheet, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

const GROUPS = [4, 4, 2];

/** Placeholder for the profile groups while they load. */
function ProfileSkeleton() {
  const mode = useColors().scheme;
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 20 }}>
      {GROUPS.map((rows, g) => (
        <View key={g} style={{ gap: 8 }}>
          <Skeleton colorMode={mode} height={12} width={80} radius={6} />
          <View style={styles.card}>
            {Array.from({ length: rows }, (_, i) => (
              <View key={i} style={styles.row}>
                <Skeleton colorMode={mode} height={34} width={34} radius={10} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Skeleton colorMode={mode} height={10} width="30%" radius={5} />
                  <Skeleton colorMode={mode} height={14} width="60%" radius={6} />
                </View>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
export default ProfileSkeleton;

const makeStyles = (c) =>
  StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 16,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60 },
  });
