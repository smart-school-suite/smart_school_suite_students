import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { CheckLine } from "../../assets/icons/CheckLine";
import { Dot } from "../../assets/icons/Dot";
import { ExamLine } from "../../assets/icons/ExamLine";
import { Hash } from "../../assets/icons/Hash";
import { Level } from "../../assets/icons/Level";
import { Repeat } from "../../assets/icons/Repeat";
import { Star } from "../../assets/icons/Star";
import {
  ExamListSkeleton,
  ExamScreenTabSkeleton,
} from "../../components/skeleton/ExamScreenSkeleton";
import { colorPrimitives } from "../../constants/theme";
import { useGetAllResit } from "../../hooks/api/resit/useGetAllResit";
import { useGetResitCarryOver } from "../../hooks/api/resit/useGetCarryOver";
import { useGetResitSemesterId } from "../../hooks/api/resit/useGetResitSemesterId";
import { useGetSemesters } from "../../hooks/api/semester/useGetSemesters";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
function ResitScreen() {
  const { data: semesters, isLoading: isSemesterLoading } = useGetSemesters();
  const [tab, setTab] = useState({
    id: "all",
    title: "all",
    count: 0,
  });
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
            <Text
              style={[
                utilityStyles.text4Xl,
                utilityStyles.fontBold,
                lightModeStyles.textLight,
              ]}
            >
              Resits
            </Text>
            <ScrollView
              horizontal={true}
              contentContainerStyle={{
                columnGap: 12,
              }}
            >
              {isSemesterLoading ? (
                <ExamScreenTabSkeleton />
              ) : (
                <>
                  <Pressable
                    style={[
                      styles.tabContainer,
                      tab.id == "all"
                        ? styles.tabContainerActive
                        : styles.tabContainerInActive,
                    ]}
                    onPress={() => {
                      setTab((prev) => ({
                        ...prev,
                        count: 0,
                        id: "all",
                        title: "All",
                      }));
                    }}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        tab.id == "all"
                          ? styles.tabTextActive
                          : styles.tabTextInActive,
                      ]}
                    >
                      All
                    </Text>
                  </Pressable>
                  {semesters.data.map((items) => (
                    <Pressable
                      style={[
                        styles.tabContainer,
                        tab.id == items.id
                          ? styles.tabContainerActive
                          : styles.tabContainerInActive,
                      ]}
                      key={items.id}
                      onPress={() => {
                        setTab((prev) => ({
                          ...prev,
                          count: items.count,
                          id: items.id,
                          title: items.name,
                        }));
                      }}
                    >
                      <Text
                        style={[
                          styles.tabText,
                          tab.id == items.id
                            ? styles.tabTextActive
                            : styles.tabTextInActive,
                        ]}
                      >
                        {items.name}
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable
                    style={[
                      styles.tabContainer,
                      tab.id == "carryover"
                        ? styles.tabContainerActive
                        : styles.tabContainerInActive,
                    ]}
                    onPress={() => {
                      setTab((prev) => ({
                        ...prev,
                        count: 10,
                        id: "carryover",
                        title: "carryover",
                      }));
                    }}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        tab.id == "carryover"
                          ? styles.tabTextActive
                          : styles.tabTextInActive,
                      ]}
                    >
                      Carry Over
                    </Text>
                  </Pressable>
                </>
              )}
            </ScrollView>
            {
               tab.id == "all" ? (
                <AllResit />
               ) : tab.id == "carryover" ? (
                 <CarryOverResit />
               ) : (
                 <ResitSemesterId semesterId={tab.id}/>
               )
            }
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
export default ResitScreen;

function AllResit() {
  const authUser = useSelector((state) => state.auth.user);
  const { data: resits, isLoading: isResitLoading } = useGetAllResit(
    authUser.id
  );
  return (
    <>
      <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
        {isResitLoading ? (
          <ExamListSkeleton />
        ) : (
          resits.data.map((items) => (
            <React.Fragment key={items.typeId}>
              <Text
                style={[
                  lightModeStyles.textLight,
                  utilityStyles.textMd,
                  utilityStyles.fontSemiBold,
                  utilityStyles.textCapitalize
                ]}
              >
                {items.type}
              </Text>
              {items.resits.map((resit) => (
                <ResitCard resitData={resit} key={resit.id} />
              ))}
            </React.Fragment>
          ))
        )}
      </View>
    </>
  );
}
function ResitSemesterId({ semesterId }){
  const authUser = useSelector((state) => state.auth.user);
  const { data:resitsData, isLoading:isResitLoading } = useGetResitSemesterId(authUser.id, semesterId);
    return (
       <>
        <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
        {isResitLoading ? (
          <ExamListSkeleton />
        ) : (
             <>
              <Text
                style={[
                  lightModeStyles.textLight,
                  utilityStyles.textMd,
                  utilityStyles.fontSemiBold,
                  utilityStyles.textCapitalize
                ]}
              >
                {resitsData?.data?.type}
              </Text>
              <React.Fragment>
               {resitsData?.data?.resits.map((resit) => (
                <ResitCard resitData={resit} key={resit.id} />
              ))}
              </React.Fragment>
             </>
        )}
      </View>
       </>
    )
} 
function CarryOverResit(){
  const authUser = useSelector((state) => state.auth.user);
  const {data: carryOverResits, isLoading: isCarryOverLoading} = useGetResitCarryOver(authUser.id);
  return (
    <>
          <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
        {isCarryOverLoading ? (
          <ExamListSkeleton />
        ) : (
          carryOverResits.data.map((items) => (
            <React.Fragment key={items.typeId}>
              <Text
                style={[
                  lightModeStyles.textLight,
                  utilityStyles.textMd,
                  utilityStyles.fontSemiBold,
                  utilityStyles.textCapitalize
                ]}
              >
                {items.type}
              </Text>
              {items.resits.map((resit) => (
                <ResitCard resitData={resit} key={resit.id} />
              ))}
            </React.Fragment>
          ))
        )}
      </View>
    </>
  )
}
function ResitCard(props) {
  const resit = props.resitData;
  return (
    <>
      <View
        style={[
          utilityStyles.roundedXl,
          utilityStyles.pMd,
          lightModeStyles.borderColor,
          utilityStyles.flexCol,
          utilityStyles.gXl,
          { backgroundColor: "#fff", borderWidth: 0.5 },
        ]}
      >
        <View
          style={[
            utilityStyles.flexRow,
            utilityStyles.alignCenter,
            utilityStyles.w100,
            utilityStyles.justifyBetween,
          ]}
        >
          <View>
            <Text
              style={[
                utilityStyles.textMd,
                utilityStyles.fontSemiBold,
                lightModeStyles.textLight,
              ]}
            >
              {resit?.course_title}
            </Text>
          </View>
          {
             resit?.payment_status == "Paid" ? (
               <View
            style={[
              utilityStyles.flexRow,
              utilityStyles.g2Xs,
              utilityStyles.alignCenter,
            ]}
          >
            <Text
              style={[
                utilityStyles.textSm,
                utilityStyles.fontMedium,
                utilityStyles.colorSuccess400,
              ]}
            >
              Paid
            </Text>
            <View>
              <CheckFilled
                width={18}
                height={18}
                color={colorPrimitives.success[400]}
              />
            </View>
          </View>
             ) : (
              <View
            style={[
              utilityStyles.flexRow,
              utilityStyles.g2Xs,
              utilityStyles.alignCenter,
            ]}
          >
            <Text
              style={[
                utilityStyles.textSm,
                utilityStyles.fontMedium,
                {color:"#888"}
              ]}
            >
              UnPaid
            </Text>
            <View>
              <CheckLine
                width={18}
                height={18}
                color={"#888"}
              />
            </View>
          </View>
             )
          }
        </View>
        <View style={[utilityStyles.flexCol, utilityStyles.g2Xs]}>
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
                  utilityStyles.textXs,
                  lightModeStyles.textLight,
                ]}
              >
                {resit?.course_credit} Credit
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
                  utilityStyles.textXs,
                  lightModeStyles.textLight,
                ]}
              >
                {resit?.course_code}
              </Text>
            </View>
          </View>
          <View
            style={[
              utilityStyles.flexRow,
              utilityStyles.alignCenter,
              utilityStyles.g2Xs,
            ]}
          >
            <View>
              <Level
                height={18}
                width={18}
                color={colorPrimitives.light.colorTextPrimary}
              />
            </View>
            <View>
              <Text
                style={[
                  utilityStyles.textSm,
                  utilityStyles.fontMedium,
                  lightModeStyles.textLight,
                ]}
              >
                {resit?.specialty_name}, {resit?.level_name}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            utilityStyles.flexRow,
            utilityStyles.justifyBetween,
            utilityStyles.alignEnd,
          ]}
        >
          <View style={[utilityStyles.flexCol, utilityStyles.gXs]}>
            <View
              style={[
                utilityStyles.flexRow,
                utilityStyles.alignCenter,
                utilityStyles.gXs,
              ]}
            >
              <Repeat
                width={20}
                height={20}
                color={colorPrimitives.light.colorTextPrimary}
              />
              <Text
                style={[
                  utilityStyles.textSm,
                  utilityStyles.fontMedium,
                  lightModeStyles.textLight,
                ]}
              >
                {resit?.attempts} Attempts
              </Text>
            </View>
            <View
              style={[
                utilityStyles.flexRow,
                utilityStyles.alignCenter,
                utilityStyles.gXs,
              ]}
            >
              <ExamLine
                width={20}
                height={20}
                color={colorPrimitives.light.colorTextPrimary}
              />
              <Text
                style={[
                  utilityStyles.textSm,
                  utilityStyles.fontMedium,
                  lightModeStyles.textLight,
                ]}
              >
                {resit?.exam_name}
              </Text>
            </View>
          </View>
          <View>
            <Text
              style={[
                utilityStyles.text2Xl,
                utilityStyles.fontBold,
                lightModeStyles.textLight,
              ]}
            >
              {resit?.amount} ₣
            </Text>
          </View>
        </View>
      </View>
    </>
  );
}
const styles = StyleSheet.create({
  tabContainer: {
    ...utilityStyles.roundedCircle,
    ...utilityStyles.flexCol,
    ...utilityStyles.alignCenter,
    ...utilityStyles.justifyCenter,
    paddingHorizontal: 18,
    minWidth: 55,
    width: "auto",
    maxWidth: 400,
    height: 48,
  },
  tabText: {
    ...utilityStyles.textMd,
    ...utilityStyles.textCenter,
    ...utilityStyles.fontRegular,
    ...utilityStyles.textCapitalize
  },
  tabContainerActive: {
    ...lightModeStyles.bgPrimary,
  },
  tabContainerInActive: {
    ...utilityStyles.bgPrimary100,
  },
  tabTextActive: {
    ...lightModeStyles.colorOnPrimary,
  },
  tabTextInActive: {
    ...lightModeStyles.colorPrimary,
  },
});
