import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Dash } from "../../assets/icons/Dash";
import { HeartLine } from "../../assets/icons/HeartLine";
import { ExamCard } from "../../components/card/Exam";
import HomeHeader from "../../components/home/HomeHeader";
import { useAuth } from "../../context/authContext";
import Announcement from "../../components/home/Announcement";
import LiveTimetable from "../../components/home/LiveTimetable";
import SectionHeader from "../../components/home/SectionHeader";
import { colorPrimitives } from "../../constants/theme";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
import { studentExamsResponse } from "../../mocks/home";
import { useStudentTimetable } from "../../hooks/api/timetable/useStudentTimetable";
import { pickUpcomingExam } from "../../utils/homeData";

// The upcoming exam still comes from the mocks until that card is wired in.
function HomeScreen() {
  const router = useRouter();
  const authUser = useSelector((state) => state.auth.user);
  const { getAuthenticatedUser } = useAuth();
  // Shares its cache with the Schedule tab.
  const timetable = useStudentTimetable(authUser?.id);
  const refetchTimetable = timetable.refetch;
  const upcomingExam = useMemo(() => pickUpcomingExam(studentExamsResponse), []);
  const [refreshing, setRefreshing] = useState(false);
  // Pull down to reload the student's details (name, avatar, tuition owed)
  // and their timetable.
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([getAuthenticatedUser(), refetchTimetable()]);
    } finally {
      setRefreshing(false);
    }
  }, [getAuthenticatedUser, refetchTimetable]);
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
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colorPrimitives.light.colorPrimary}
              colors={[colorPrimitives.light.colorPrimary]}
            />
          }
        >
          <View
            style={[
              utilityStyles.flex1,
              utilityStyles.flexCol,
              utilityStyles.gMd,
              { paddingInline: 20, paddingTop: 10 },
            ]}
          >
            <HomeHeader user={authUser} />
            <LiveTimetable query={timetable} />
            <Announcement />
            {upcomingExam ? (
              <View style={{ gap: 12 }}>
                <SectionHeader
                  title="Upcoming exam"
                  actionLabel="See all"
                  onAction={() => router.push("/Exam")}
                />
                {/* Tapping the card opens the exam details drawer. */}
                <ExamCard {...upcomingExam} />
              </View>
            ) : null}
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
