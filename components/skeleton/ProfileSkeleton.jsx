import { Skeleton } from "moti/skeleton";
import { StyleSheet, View } from "react-native";
import { colorPrimitives as c } from "../../constants/theme";

const GROUPS = [4, 3, 2];

/** Placeholder for the profile groups while they load. */
function ProfileSkeleton() {
  return (
    <View style={{ gap: 20 }}>
      {GROUPS.map((rows, g) => (
        <View key={g} style={{ gap: 8 }}>
          <Skeleton colorMode="light" height={12} width={80} radius={6} />
          <View style={styles.card}>
            {Array.from({ length: rows }, (_, i) => (
              <View key={i} style={styles.row}>
                <Skeleton colorMode="light" height={34} width={34} radius={10} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Skeleton colorMode="light" height={10} width="30%" radius={5} />
                  <Skeleton colorMode="light" height={14} width="60%" radius={6} />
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    paddingHorizontal: 16,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60 },
});
