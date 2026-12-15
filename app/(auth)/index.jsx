import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FeatImg } from '../../assets/svgImages/featImg';
import { PrimaryButton } from '../../components/auth/AuthUi';
import { utilityStyles } from '../../styles/utility';
import { useColors, useThemedStyles } from '../../theme/ThemeScope';
import { useStatusBarFor } from '../../theme/useStatusBarFor';

function OnboardScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);

  return (
    <View style={styles.screen}>
      <View style={utilityStyles.flex1}>
        <View style={[utilityStyles.w100, utilityStyles.h100]}>
          <FeatImg width={"100%"} height={"100%"} />
        </View>
      </View>
      <SafeAreaView style={utilityStyles.flex1} edges={["bottom", "left", "right"]}>
        <View style={styles.content}>
          <View style={styles.bottom}>
            <View style={[utilityStyles.flexCol, utilityStyles.gMd]}>
              <Text style={styles.title}>Smart School Suite All Your School In One</Text>
              <Text style={styles.body}>
                Access your school timetable, monitor your progress, and never miss an important event or deadline again.
              </Text>
            </View>
            <PrimaryButton title="Get Started" onPress={() => router.push('/Login')} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
export default OnboardScreen;

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, flexDirection: 'column', backgroundColor: c.background },
    content: { paddingHorizontal: 20, paddingBottom: 16, flex: 1, flexDirection: 'column' },
    bottom: { marginTop: 'auto', flexDirection: 'column', gap: 16 },
    title: { ...utilityStyles.text4Xl, ...utilityStyles.fontBold, color: c.textPrimary },
    body: { ...utilityStyles.textMd, ...utilityStyles.fontRegular, color: c.textSecondary },
  });
