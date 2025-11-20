import { colorPrimitives } from "@/constants/theme";
import { lightModeStyles } from "@/styles/theme/light";
import { utilityStyles } from "@/styles/utility";
import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { Image, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { Dot } from "../../assets/icons/Dot";
import { Hash } from "../../assets/icons/Hash";
import { Star } from "../../assets/icons/Star";
export default function CourseSheet(props) {
  const router = useRouter();
  const userImage = require("../../assets/images/user.jpg");
  const courseData = props?.payload;
  return (
    <>
      <ActionSheet
        gestureEnabled
        containerStyle={{
          height: "auto",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
        }}
        id={props.sheetId}
      >
        <View style={[{ paddingHorizontal: 20, paddingTop: 10 }]}>
            <View style={[utilityStyles.flexCol, utilityStyles.gLg]}>
              <View style={[utilityStyles.flexCol, utilityStyles.gMd]}>
                <View
                  style={[
                    utilityStyles.flexRow,
                    utilityStyles.justifyBetween,
                    utilityStyles.alignCenter,
                  ]}
                >
                  <View style={[utilityStyles.w80]}>
                    <Text
                      style={[
                        utilityStyles.textLg,
                        utilityStyles.fontSemiBold,
                        lightModeStyles.textLight,
                        utilityStyles.textCapitalize,
                      ]}
                    >
                      {courseData?.course_title}
                    </Text>
                  </View>
                  <View
                    style={[
                      utilityStyles.bgPrimary100,
                      utilityStyles.roundedCircle,
                      utilityStyles.justifyCenter,
                      utilityStyles.alignCenter,
                      utilityStyles.flexCol,
                      { minWidth: 75, width: 50, height: 25 },
                    ]}
                  >
                    <Text
                      style={[
                        utilityStyles.textXs,
                        utilityStyles.fontMedium,
                        utilityStyles.colorPrimary400,
                      ]}
                    >
                      Theoritical
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    utilityStyles.flexRow,
                    utilityStyles.alignCenter,
                    utilityStyles.gXs,
                  ]}
                >
                  <View
                    style={[
                      utilityStyles.flexRow,
                      utilityStyles.alignCenter,
                      utilityStyles.g2Xs,
                    ]}
                  >
                    <View>
                      <Star
                        height={20}
                        width={20}
                        color={colorPrimitives.light.colorTextPrimary}
                      />
                    </View>
                    <Text
                      style={[
                        utilityStyles.fontMedium,
                        utilityStyles.textMd,
                        lightModeStyles.textLight,
                      ]}
                    >
                      {courseData?.credit} Credit
                    </Text>
                  </View>
                  <View>
                    <Dot color={colorPrimitives.light.colorTextPrimary} />
                  </View>
                  <View
                    style={[
                      utilityStyles.flexRow,
                      utilityStyles.alignCenter,
                      utilityStyles.g2Xs,
                    ]}
                  >
                    <View>
                      <Hash
                        height={20}
                        width={20}
                        color={colorPrimitives.light.colorTextPrimary}
                      />
                    </View>
                    <Text
                      style={[
                        utilityStyles.fontMedium,
                        utilityStyles.textMd,
                        lightModeStyles.textLight,
                      ]}
                    >
                      {courseData?.course_code}
                    </Text>
                  </View>
                </View>
              </View>
              <View>
                <Text
                  style={[
                    utilityStyles.textMd,
                    utilityStyles.fontRegular,
                    lightModeStyles.textLight,
                    { letterSpacing: 0.4, lineHeight: 24 },
                  ]}
                >
                  {courseData?.description}
                </Text>
              </View>
              <View>
                <View
                  style={[
                    utilityStyles.flexRow,
                    utilityStyles.alignCenter,
                    utilityStyles.gXs,
                  ]}
                >
                  <Image
                    source={userImage}
                    style={{ width: 45, height: 45, borderRadius: 5 }}
                  />
                  <View style={[utilityStyles.flexCol]}>
                    <Text
                      style={[
                        lightModeStyles.textLight,
                        utilityStyles.textMd,
                        utilityStyles.fontMedium,
                      ]}
                    >
                      Dr. Alex Johnson
                    </Text>
                    <Text
                      style={[
                        lightModeStyles.textLight,
                        utilityStyles.textMd,
                        utilityStyles.fontMedium,
                      ]}
                    >
                      Bachelor's Degree
                    </Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={[
                  utilityStyles.flexCol,
                  utilityStyles.alignCenter,
                  utilityStyles.justifyCenter,
                  lightModeStyles.bgPrimary,
                  utilityStyles.roundedCircle,
                  utilityStyles.w100,
                  { height: 58 },
                ]}
                onPress={() => {
                  SheetManager.hide("course-sheet");
                  //router.push(`/exam/exam-timetable/${props?.payload?.examId}`);
                }}
              >
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    utilityStyles.textSm,
                    lightModeStyles.colorOnPrimary,
                  ]}
                >
                  Course Resources
                </Text>
              </TouchableOpacity>
            </View>
        </View>
      </ActionSheet>
    </>
  );
}

function CourseDetailSkeleton(){
     return (
        <>
        <View style={[utilityStyles.flexCol, utilityStyles.gLg]}>
        <View style={[utilityStyles.flexCol, utilityStyles.gMd]}>
                <View style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.gMd, utilityStyles.justifyBetween]}>
                <Skeleton colorMode={"light"} width={165} height={10} />
                <Skeleton colorMode={"light"} width={100} height={25} />
            </View>
            <View style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.gSm]}>
                <Skeleton colorMode={"light"} width={100} height={10} />
                <Skeleton colorMode={"light"} width={100} height={10} />
            </View>
            </View>
             <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
                <Skeleton colorMode={"light"} width={"100%"} height={10} />
                <Skeleton colorMode={"light"} width={"100%"} height={10} />
                <Skeleton colorMode={"light"} width={"100%"} height={10} />
                <Skeleton colorMode={"light"} width={"100%"} height={10} />
            </View>
            <View style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.gXs]}>
                 <View>
                    <Skeleton colorMode={"light"} width={45} height={45} />
                 </View>
                 <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
                    <Skeleton colorMode={"light"} width={150} height={10} />
                <Skeleton colorMode={"light"} width={100} height={10} />
                 </View>
            </View>
            </View>
        </> 
     )
}