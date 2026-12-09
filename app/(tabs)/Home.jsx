import { useRouter } from "expo-router";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { BellLine } from "../../assets/icons/BellLine";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Dash } from "../../assets/icons/Dash";
import { HeartLine } from "../../assets/icons/HeartLine";
import { SettingLine } from "../../assets/icons/SettingLine";
import { ExamCard } from "../../components/card/Exam";
import Announcement from "../../components/home/Announcement";
import LiveTimetable from "../../components/home/LiveTimetable";
import SectionHeader from "../../components/home/SectionHeader";
import { colorPrimitives } from "../../constants/theme";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
import { upcomingExam, weeklyTimetable } from "../../mocks/home";
function HomeScreen() {
  const router = useRouter();
  const authUser = useSelector((state) => state.auth.user);
  const userImage = require("../../assets/images/user.jpg");
  const eventImage = require("../../assets/images/event-img.jpg");
  return (
    <>
      <SafeAreaView
        style={[
          utilityStyles.flex1,
          utilityStyles.flexCol,
          lightModeStyles.bgSurface,
          utilityStyles.gMd,
        ]}
      >
        <ScrollView>
          <View
            style={[
              utilityStyles.flex1,
              utilityStyles.flexCol,
              utilityStyles.gMd,
              { paddingInline: 20, paddingTop: 10 },
            ]}
          >
            <View
              style={[
                utilityStyles.flexRow,
                utilityStyles.w100,
                utilityStyles.alignCenter,
                utilityStyles.justifyBetween,
              ]}
            >
              <View
                style={[
                  utilityStyles.flexRow,
                  utilityStyles.gXs,
                  utilityStyles.alignCenter,
                ]}
              >
                <Pressable  onPress={() => router.push("/profile/Profile")}>
                  <Image
                  source={userImage}
                  style={{
                    width: 40,
                    height: 40,
                    resizeMode: "contain",
                    borderRadius: 999,
                  }}
                />
                </Pressable>
                <View style={[utilityStyles.flexCol]}>
                  <Text
                    style={[
                      utilityStyles.textSm,
                      utilityStyles.fontBold,
                      lightModeStyles.textLight,
                    ]}
                  >
                    {authUser?.name}
                  </Text>
                  <Text
                    style={[
                      utilityStyles.textSm,
                      utilityStyles.fontSemiBold,
                      lightModeStyles.textLight,
                    ]}
                  >
                    Engineering Level 100
                  </Text>
                </View>
              </View>
              <View
                style={[
                  utilityStyles.flexRow,
                  utilityStyles.alignCenter,
                  utilityStyles.gSm,
                ]}
              >
                <Pressable
                  style={[
                    utilityStyles.relative,
                    utilityStyles.flexCol,
                    utilityStyles.alignCenter,
                    { width: 40, height: 40 },
                  ]}
                  onPress={() => router.push("/notification/Notification")}
                >
                  <View
                    style={[
                      utilityStyles.absolute,
                      utilityStyles.bgSuccess400,
                      {
                        width: 10,
                        height: 10,
                        zIndex: 999,
                        top: 0,
                        right: 10,
                        borderRadius: 999,
                      },
                    ]}
                  ></View>
                  <BellLine
                    width={24}
                    height={24}
                    color={colorPrimitives.light.colorTextPrimary}
                  />
                </Pressable>
                <Pressable
                  style={[
                    utilityStyles.relative,
                    utilityStyles.flexCol,
                    utilityStyles.alignCenter,
                    { width: 40, height: 40 },
                  ]}
                  onPress={() => {
                    router.push("/setting");
                  }}
                >
                  <SettingLine
                    width={24}
                    height={24}
                    color={colorPrimitives.light.colorTextPrimary}
                  />
                </Pressable>
              </View>
            </View>
            <View>
              <Text
                style={[
                  utilityStyles.text4Xl,
                  utilityStyles.fontBold,
                  lightModeStyles.textLight,
                ]}
              >
                ₣ 25,000
              </Text>
            </View>
            <LiveTimetable timetable={weeklyTimetable} />
            <Announcement />
            <View style={{ gap: 12 }}>
              <SectionHeader
                title="Upcoming exam"
                actionLabel="See all"
                onAction={() => router.push("/Exam")}
              />
              <ExamCard {...upcomingExam} onPress={() => router.push("/Exam")} />
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gXs,
                utilityStyles.w100,
              ]}
            >
              <SectionHeader title="Elections" />
              <ScrollView
                horizontal={true}
                contentContainerStyle={{
                  columnGap: 12,
                }}
              >
                <View
                  style={[
                    utilityStyles.roundedXl,
                    utilityStyles.pMd,
                    lightModeStyles.borderColor,
                    utilityStyles.flexCol,
                    utilityStyles.gMd,
                    { backgroundColor: "#fff", borderWidth: 0.5, width: 365 },
                  ]}
                >
                  <Text
                    style={[
                      utilityStyles.fontSemiBold,
                      utilityStyles.textSm,
                      lightModeStyles.textLight,
                    ]}
                  >
                    Student Union Government Election
                  </Text>
                  <Text
                    style={[
                      utilityStyles.fontRegular,
                      utilityStyles.textSm,
                      lightModeStyles.textLight,
                      {
                        letterSpacing: 0.2,
                        lineHeight: 20,
                      },
                    ]}
                  >
                    Exciting News! The window is now open for you to submit your
                    candidacy. Don&apos;t miss this chance to be part of our upcoming
                    election—step up, get involved, and make your voice heard!
                  </Text>
                  <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
                    <Text
                      style={[
                        utilityStyles.fontRegular,
                        utilityStyles.textSm,
                        lightModeStyles.textLight,
                        {
                          letterSpacing: 0.2,
                          lineHeight: 20,
                        },
                      ]}
                    >
                      Application Window Period
                    </Text>
                    <View
                      style={[
                        utilityStyles.flexRow,
                        utilityStyles.alignCenter,
                        utilityStyles.gXs,
                      ]}
                    >
                      <View>
                        <CalendarLine
                          width={14}
                          height={14}
                          color={colorPrimitives.light.colorTextPrimary}
                        />
                      </View>
                      <View
                        style={[
                          utilityStyles.flexRow,
                          utilityStyles.alignCenter,
                          utilityStyles.gXs,
                        ]}
                      >
                        <Text
                          style={[
                            utilityStyles.fontMedium,
                            utilityStyles.textSm,
                            lightModeStyles.textLight,
                            {
                              letterSpacing: 0.2,
                              lineHeight: 20,
                            },
                          ]}
                        >
                          Jan 24 2026
                        </Text>
                        <Dash
                          width={14}
                          height={14}
                          color={colorPrimitives.light.colorTextPrimary}
                        />
                        <Text
                          style={[
                            utilityStyles.fontMedium,
                            utilityStyles.textSm,
                            lightModeStyles.textLight,
                            {
                              letterSpacing: 0.2,
                              lineHeight: 20,
                            },
                          ]}
                        >
                          Jan 30 2026
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={[utilityStyles.justifyEnd]}>
                    <TouchableOpacity
                      style={[
                        lightModeStyles.bgPrimary,
                        utilityStyles.roundedCircle,
                        { paddingVertical: 16, paddingHorizontal: 4 },
                      ]}
                      onPress={() => router.push("/election/ElectionRole")}
                    >
                      <Text
                        style={[
                          lightModeStyles.colorOnPrimary,
                          utilityStyles.fontMedium,
                          utilityStyles.textXs,
                          utilityStyles.textCenter,
                        ]}
                      >
                        Apply
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View
                  style={[
                    utilityStyles.roundedXl,
                    utilityStyles.pMd,
                    lightModeStyles.borderColor,
                    utilityStyles.flexCol,
                    utilityStyles.gMd,
                    { backgroundColor: "#fff", borderWidth: 0.5, width: 365 },
                  ]}
                >
                  <Text
                    style={[
                      utilityStyles.fontSemiBold,
                      utilityStyles.textSm,
                      lightModeStyles.textLight,
                    ]}
                  >
                    Student Union Government Election
                  </Text>
                  <Text
                    style={[
                      utilityStyles.fontRegular,
                      utilityStyles.textSm,
                      lightModeStyles.textLight,
                      {
                        letterSpacing: 0.2,
                        lineHeight: 20,
                      },
                    ]}
                  >
                    Exciting News! The window is now open for you to submit your
                    candidacy. Don&apos;t miss this chance to be part of our upcoming
                    election—step up, get involved, and make your voice heard!
                  </Text>
                  <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
                    <Text
                      style={[
                        utilityStyles.fontRegular,
                        utilityStyles.textSm,
                        lightModeStyles.textLight,
                        {
                          letterSpacing: 0.2,
                          lineHeight: 20,
                        },
                      ]}
                    >
                      Application Window Period
                    </Text>
                    <View
                      style={[
                        utilityStyles.flexRow,
                        utilityStyles.alignCenter,
                        utilityStyles.gXs,
                      ]}
                    >
                      <View>
                        <CalendarLine
                          width={14}
                          height={14}
                          color={colorPrimitives.light.colorTextPrimary}
                        />
                      </View>
                      <View
                        style={[
                          utilityStyles.flexRow,
                          utilityStyles.alignCenter,
                          utilityStyles.gXs,
                        ]}
                      >
                        <Text
                          style={[
                            utilityStyles.fontMedium,
                            utilityStyles.textSm,
                            lightModeStyles.textLight,
                            {
                              letterSpacing: 0.2,
                              lineHeight: 20,
                            },
                          ]}
                        >
                          Jan 24 2026
                        </Text>
                        <Dash
                          width={14}
                          height={14}
                          color={colorPrimitives.light.colorTextPrimary}
                        />
                        <Text
                          style={[
                            utilityStyles.fontMedium,
                            utilityStyles.textSm,
                            lightModeStyles.textLight,
                            {
                              letterSpacing: 0.2,
                              lineHeight: 20,
                            },
                          ]}
                        >
                          Jan 30 2026
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View>
                    <TouchableOpacity
                      style={[
                        lightModeStyles.bgPrimary,
                        utilityStyles.roundedCircle,
                        { paddingVertical: 16, paddingHorizontal: 4 },
                      ]}
                      onPress={() => router.push("/election/ElectionVoting")}
                    >
                      <Text
                        style={[
                          lightModeStyles.colorOnPrimary,
                          utilityStyles.fontMedium,
                          utilityStyles.textXs,
                          utilityStyles.textCenter,
                        ]}
                      >
                        Cast Vote
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gXs,
                utilityStyles.w100,
              ]}
            >
              <SectionHeader title="School Events" />
              <ScrollView
                horizontal={true}
                contentContainerStyle={{
                  columnGap: 12,
                }}
              >
                <View
                  style={[
                    utilityStyles.flexCol,
                    utilityStyles.gSm,
                    { width: 350, height: "auto", maxHeight: 400 },
                  ]}
                >
                  <Image
                    source={eventImage}
                    style={{ width: "100%", height: 300, borderRadius: 24 }}
                  />
                  <View
                    style={[
                      utilityStyles.flexRow,
                      utilityStyles.justifyBetween,
                      utilityStyles.alignCenter,
                    ]}
                  >
                    <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
                      <Text
                        style={[
                          utilityStyles.fontSemiBold,
                          utilityStyles.textSm,
                          lightModeStyles.textLight,
                        ]}
                      >
                        Cultural Week Activities
                      </Text>
                      <View>
                        <View
                          style={[
                            utilityStyles.flexRow,
                            utilityStyles.alignCenter,
                            utilityStyles.gXs,
                          ]}
                        >
                          <View>
                            <CalendarLine
                              width={14}
                              height={14}
                              color={colorPrimitives.light.colorTextPrimary}
                            />
                          </View>
                          <View
                            style={[
                              utilityStyles.flexRow,
                              utilityStyles.alignCenter,
                              utilityStyles.g2Xs,
                            ]}
                          >
                            <Text
                              style={[
                                utilityStyles.fontMedium,
                                utilityStyles.textSm,
                                lightModeStyles.textLight,
                                {
                                  letterSpacing: 0.2,
                                  lineHeight: 20,
                                },
                              ]}
                            >
                              Jan 24 2026
                            </Text>
                            <Dash
                              width={14}
                              height={14}
                              color={colorPrimitives.light.colorTextPrimary}
                            />
                            <Text
                              style={[
                                utilityStyles.fontMedium,
                                utilityStyles.textSm,
                                lightModeStyles.textLight,
                                {
                                  letterSpacing: 0.2,
                                  lineHeight: 20,
                                },
                              ]}
                            >
                              Jan 30 2026
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    <View
                      style={[
                        utilityStyles.flexRow,
                        utilityStyles.gXs,
                        utilityStyles.alignCenter,
                      ]}
                    >
                      <Text
                        style={[
                          utilityStyles.fontSemiBold,
                          utilityStyles.textSm,
                          lightModeStyles.textLight,
                        ]}
                      >
                        200
                      </Text>
                      <HeartLine
                        width={24}
                        height={24}
                        color={colorPrimitives.light.colorTextPrimary}
                      />
                    </View>
                  </View>
                </View>
                <View
                  style={[
                    utilityStyles.flexCol,
                    utilityStyles.gSm,
                    { width: 350, height: "auto", maxHeight: 400 },
                  ]}
                >
                  <Image
                    source={eventImage}
                    style={{ width: "100%", height: 300, borderRadius: 24 }}
                  />
                  <View
                    style={[
                      utilityStyles.flexRow,
                      utilityStyles.justifyBetween,
                      utilityStyles.alignCenter,
                    ]}
                  >
                    <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
                      <Text
                        style={[
                          utilityStyles.fontSemiBold,
                          utilityStyles.textSm,
                          lightModeStyles.textLight,
                        ]}
                      >
                        Cultural Week Activities
                      </Text>
                      <View>
                        <View
                          style={[
                            utilityStyles.flexRow,
                            utilityStyles.alignCenter,
                            utilityStyles.gXs,
                          ]}
                        >
                          <View>
                            <CalendarLine
                              width={14}
                              height={14}
                              color={colorPrimitives.light.colorTextPrimary}
                            />
                          </View>
                          <View
                            style={[
                              utilityStyles.flexRow,
                              utilityStyles.alignCenter,
                              utilityStyles.g2Xs,
                            ]}
                          >
                            <Text
                              style={[
                                utilityStyles.fontMedium,
                                utilityStyles.textSm,
                                lightModeStyles.textLight,
                                {
                                  letterSpacing: 0.2,
                                  lineHeight: 20,
                                },
                              ]}
                            >
                              Jan 24 2026
                            </Text>
                            <Dash
                              width={14}
                              height={14}
                              color={colorPrimitives.light.colorTextPrimary}
                            />
                            <Text
                              style={[
                                utilityStyles.fontMedium,
                                utilityStyles.textSm,
                                lightModeStyles.textLight,
                                {
                                  letterSpacing: 0.2,
                                  lineHeight: 20,
                                },
                              ]}
                            >
                              Jan 30 2026
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    <View
                      style={[
                        utilityStyles.flexRow,
                        utilityStyles.gXs,
                        utilityStyles.alignCenter,
                      ]}
                    >
                      <Text
                        style={[
                          utilityStyles.fontSemiBold,
                          utilityStyles.textSm,
                          lightModeStyles.textLight,
                        ]}
                      >
                        200
                      </Text>
                      <HeartLine
                        width={24}
                        height={24}
                        color={colorPrimitives.light.colorTextPrimary}
                      />
                    </View>
                  </View>
                </View>
              </ScrollView>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
export default HomeScreen;
