import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AlertFilled } from "../../assets/icons/AlertFilled";
import { AlertLine } from "../../assets/icons/AlertLine";
import { ImportantFilled } from "../../assets/icons/ImportantFilled";
import { ImportantLine } from "../../assets/icons/ImportantLine";
import { InfoFilled } from "../../assets/icons/InfoFilled";
import { InfoLine } from "../../assets/icons/InfoLine";
import { MenuFilled } from "../../assets/icons/MenuFilled";
import { MenuLine } from "../../assets/icons/MenuLine";
import { colorPrimitives } from "../../constants/theme";
import { useGetAnnouncementLabels } from "../../hooks/api/announcement/useGetAnnouncementLabel";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
import { AnnouncementTabSkeleton } from "../skeleton/AnnouncementSkeleton";
function Announcement() {
  const [tab, setTab] = useState({});
  const { data: labels, isLoading: isLabelLoading, error } =
    useGetAnnouncementLabels();
  useEffect(() => {
    if (labels?.data) {
      setTab((prev) => ({
        ...prev,
        id: labels?.data?.find((items) => items.name == "all").id,
        label: labels?.data?.find((items) => items.name == "all").name,
      }));
    }
  }, [isLabelLoading]);
  const icons = {
    all: {
      filled: (
        <MenuFilled
          width={16}
          height={16}
          color={colorPrimitives.light.colorOnPrimary}
        />
      ),
      line: (
        <MenuLine width={16} height={16} color={colorPrimitives.primary[400]} />
      ),
    },
    important: {
      filled: (
        <ImportantFilled
          width={16}
          height={16}
          color={colorPrimitives.light.colorOnPrimary}
        />
      ),
      line: (
        <ImportantLine
          width={16}
          height={16}
          color={colorPrimitives.primary[400]}
        />
      ),
    },
    urgent: {
      line: (
        <AlertLine
          width={16}
          height={16}
          color={colorPrimitives.primary[400]}
        />
      ),
      filled: (
        <AlertFilled
          width={16}
          height={16}
          color={colorPrimitives.light.colorOnPrimary}
        />
      ),
    },
    info: {
      line: (
        <InfoLine width={16} height={16} color={colorPrimitives.primary[400]} />
      ),
      filled: (
        <InfoFilled
          width={16}
          height={16}
          color={colorPrimitives.light.colorOnPrimary}
        />
      ),
    },
  };
  return (
    <>
      <View style={[utilityStyles.flexCol, utilityStyles.gXs]}>
        <Text
          style={[
            utilityStyles.fontBold,
            utilityStyles.textSm,
            lightModeStyles.textLight,
          ]}
        >
          Announcement
        </Text>
        <View style={{ maxHeight: 200, height: "auto" }}>
          <ScrollView
            horizontal={true}
            contentContainerStyle={{
              columnGap: 8,
              maxHeight: 200,
              height: "auto",
              paddingVertical: 8,
              paddingEnd: 12,
            }}
          >
            {isLabelLoading ? (
              <AnnouncementTabSkeleton />
            ) : error ? (
              <Text>Opps Something Wenth Wrong</Text>
            ) : (
              labels?.data?.map((items) => (
                <Pressable
                  style={[
                    styles.tabContainer,
                    tab == items.id
                      ? styles.tabContainerActive
                      : styles.tabContainerInActive,
                  ]}
                  onPress={() => {
                    setTab((prev) => ({...prev, 
                      id:items.id,
                      label:items.name
                    }));
                  }}
                  key={items.id}
                >
                  <View>
                    {tab == items.id
                      ? icons[items.name]["filled"]
                      : icons[items.name]["line"]}
                  </View>
                  <View>
                    <Text
                      style={[
                        tab == items.id
                          ? styles.tabTextActive
                          : styles.tabTextInActive,
                      ]}
                    >
                      {tab == "all" ? "General" : items.name}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
        <View style={{ maxHeight: 200, height: "auto" }}>
          <ScrollView
            horizontal={true}
            contentContainerStyle={{
              columnGap: 12,
              maxHeight: 200,
              height: "auto",
            }}
          >
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gMd,
                utilityStyles.pSm,
                utilityStyles.roundedXl,
                lightModeStyles.borderColor,
                utilityStyles.bgPrimary50,
                {
                  borderWidth: 0.5,
                  width: 365,
                  maxHeight: 200,
                  height: "auto",
                  backgroundColor: "#fff",
                },
              ]}
            >
              <View>
                <Text
                  style={[
                    utilityStyles.fontSemiBold,
                    utilityStyles.textSm,
                    lightModeStyles.textLight,
                  ]}
                >
                  Science Fair Scheduled for Next Week
                </Text>
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    utilityStyles.textXs,
                    lightModeStyles.textLight,
                  ]}
                >
                  23 Jan 2026, 8:00 AM
                </Text>
              </View>
              <View>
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
                  The annual school science fair will be held on March 15th in
                  the auditorium. Students are encouraged to showcase their
                  projects and innovations. Judges from local universities will
                  be present
                </Text>
              </View>
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gMd,
                utilityStyles.pSm,
                utilityStyles.roundedXl,
                lightModeStyles.borderColor,
                utilityStyles.bgPrimary50,
                {
                  borderWidth: 0.5,
                  width: 365,
                  maxHeight: 200,
                  height: "auto",
                  backgroundColor: "#fff",
                },
              ]}
            >
              <View>
                <Text
                  style={[
                    utilityStyles.fontBold,
                    utilityStyles.textSm,
                    lightModeStyles.textLight,
                  ]}
                >
                  Science Fair Scheduled for Next Week
                </Text>
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    utilityStyles.textXs,
                    lightModeStyles.textLight,
                  ]}
                >
                  {" "}
                  23 Jan 2026, 8:00 AM
                </Text>
              </View>
              <View>
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    utilityStyles.textXs,
                    lightModeStyles.textLight,
                    {
                      letterSpacing: 0.2,
                      lineHeight: 20,
                    },
                  ]}
                >
                  The annual school science fair will be held on March 15th in
                  the auditorium. Students are encouraged to showcase their
                  projects and innovations. Judges from local universities will
                  be present
                </Text>
              </View>
            </View>
            <View
              style={[
                utilityStyles.flexCol,
                utilityStyles.gMd,
                utilityStyles.pSm,
                utilityStyles.roundedXl,
                lightModeStyles.borderColor,
                utilityStyles.bgPrimary50,
                {
                  borderWidth: 0.5,
                  width: 365,
                  maxHeight: 200,
                  height: "auto",
                  backgroundColor: "#fff",
                },
              ]}
            >
              <View>
                <Text
                  style={[
                    utilityStyles.fontBold,
                    utilityStyles.textSm,
                    lightModeStyles.textLight,
                  ]}
                >
                  Science Fair Scheduled for Next Week
                </Text>
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    utilityStyles.textXs,
                    lightModeStyles.textLight,
                  ]}
                >
                  23 Jan 2026, 8:00 AM
                </Text>
              </View>
              <View>
                <Text
                  style={[
                    utilityStyles.fontMedium,
                    utilityStyles.textXs,
                    lightModeStyles.textLight,
                    {
                      letterSpacing: 0.2,
                      lineHeight: 20,
                    },
                  ]}
                >
                  The annual school science fair will be held on March 15th in
                  the auditorium. Students are encouraged to showcase their
                  projects and innovations. Judges from local universities will
                  be present
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </>
  );
}
export default Announcement;

const styles = StyleSheet.create({
  tabContainer: {
    ...utilityStyles.flexRow,
    ...utilityStyles.gMd,
    ...utilityStyles.alignCenter,
    ...utilityStyles.justifyCenter,
    ...utilityStyles.pSm,
    ...lightModeStyles.bgPrimary,
    ...utilityStyles.roundedCircle,
    width: "auto",
    maxWidth: 120,
  },
  tabText: {
    ...utilityStyles.textMd,
    ...utilityStyles.fontMedium,
  },
  tabContainerActive: {
    ...lightModeStyles.bgPrimary,
  },
  tabContainerInActive: {
    ...utilityStyles.bgPrimary50,
    borderWidth: 1,
    borderColor: colorPrimitives.primary[100],
  },
  tabTextActive: {
    ...lightModeStyles.colorOnPrimary,
  },
  tabTextInActive: {
    ...utilityStyles.colorPrimary400,
  },
});
