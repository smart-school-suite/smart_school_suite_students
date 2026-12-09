import { CalendarLine } from "@/assets/icons/CalendarLine";
import { colorPrimitives } from "@/constants/theme";
import { lightModeStyles } from "@/styles/theme/light";
import { utilityStyles } from "@/styles/utility";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { Download } from "../../assets/icons/Download";
import { Scale } from "../../assets/icons/Scale";
function ExamActionSheet(props) {
  const router = useRouter();
  const examId = props?.payload?.examId;
  // Close the sheet first so it does not stay on top of the next screen.
  const openExamPage = async (section) => {
    if (!examId) return;
    try {
      await SheetManager.hide(props.sheetId);
    } catch {
      // The sheet may already be closed.
    }
    router.push(`/exam/${section}/${encodeURIComponent(examId)}`);
  };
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
        <View style={[{ paddingHorizontal: 20, paddingTop: 20 }]}>
          <Pressable
            style={[
              utilityStyles.flexRow,
              utilityStyles.alignStart,
              utilityStyles.gSm,
              { height: 50 },
            ]}
          >
            <View>
              <Download color={colorPrimitives.light.colorTextPrimary} />
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gSm,
                { width: "90%" },
              ]}
            >
              <Text
                style={[
                  utilityStyles.fontMedium,
                  utilityStyles.textMd,
                  lightModeStyles.textLight,
                ]}
              >
                Download Timetable PDF
              </Text>
              <View
                style={{
                  width: "100%",
                  height: 0.5,
                  backgroundColor: colorPrimitives.light.colorBorder,
                }}
              ></View>
            </View>
          </Pressable>
          <Pressable
            style={[
              utilityStyles.flexRow,
              utilityStyles.alignStart,
              utilityStyles.gSm,
              { height: 50 },
            ]}
          >
            <View>
              <Download color={colorPrimitives.light.colorTextPrimary} />
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gSm,
                { width: "90%" },
              ]}
            >
              <Text
                style={[
                  utilityStyles.fontMedium,
                  utilityStyles.textMd,
                  lightModeStyles.textLight,
                ]}
              >
                Download Form B
              </Text>
              <View
                style={{
                  width: "100%",
                  height: 0.5,
                  backgroundColor: colorPrimitives.light.colorBorder,
                }}
              ></View>
            </View>
          </Pressable>
          <Pressable
            style={[
              utilityStyles.flexRow,
              utilityStyles.alignStart,
              utilityStyles.gSm,
              { height: 50 },
            ]}
            onPress={() => {
              openExamPage("exam-timetable");
            }}
          >
            <View>
              <CalendarLine color={colorPrimitives.light.colorTextPrimary} />
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gSm,
                { width: "90%" },
              ]}
            >
              <Text
                style={[
                  utilityStyles.fontMedium,
                  utilityStyles.textMd,
                  lightModeStyles.textLight,
                ]}
              >
                Exam Timetable
              </Text>
              <View
                style={{
                  width: "100%",
                  height: 0.5,
                  backgroundColor: colorPrimitives.light.colorBorder,
                }}
              ></View>
            </View>
          </Pressable>
          <Pressable
            style={[
              utilityStyles.flexRow,
              utilityStyles.alignStart,
              utilityStyles.gSm,
              { height: 50 },
            ]}
            onPress={() => {
              openExamPage("exam-grading");
            }}
          >
            <View>
              <Scale color={colorPrimitives.light.colorTextPrimary} />
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gSm,
                { width: "90%" },
              ]}
            >
              <Text
                style={[
                  utilityStyles.fontMedium,
                  utilityStyles.textMd,
                  lightModeStyles.textLight,
                ]}
              >
                Exam Grade Scale
              </Text>
            </View>
          </Pressable>
        </View>
      </ActionSheet>
    </>
  );
}
export default ExamActionSheet;
