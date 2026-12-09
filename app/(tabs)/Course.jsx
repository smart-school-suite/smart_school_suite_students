import { useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Dot } from "../../assets/icons/Dot";
import { Hash } from "../../assets/icons/Hash";
import { Star } from "../../assets/icons/Star";
import {
  CourseListSkeleteon,
  CourseScreenTabsSkeleton,
} from "../../components/skeleton/CourseScreenSkeleton";
import { colorPrimitives } from "../../constants/theme";
import { useGetAllCourses } from "../../hooks/api/course/useGetAllCourses";
import { useGetCoursesBySemester } from "../../hooks/api/course/useGetCoursesBySemester";
import { useGetSemesters } from "../../hooks/api/semester/useGetSemesters";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { asArray } from "../../utils/safe";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
function CourseScreen() {
  const authUser = useSelector((state) => state.auth.user);
  const userImage = require("../../assets/images/user.jpg");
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
              Courses
            </Text>
            <ScrollView
              horizontal={true}
              contentContainerStyle={{
                columnGap: 12,
              }}
            >
              {isSemesterLoading ? (
                <CourseScreenTabsSkeleton />
              ) : (
                <>
                  <Pressable
                    style={[
                      styles.tabContainer,
                      tab.id === "all"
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
                        tab.id === "all"
                          ? styles.tabTextActive
                          : styles.tabTextInActive,
                      ]}
                    >
                      All
                    </Text>
                  </Pressable>
                  {asArray(semesters?.data).map((items) => (
                    <Pressable
                      style={[
                        styles.tabContainer,
                        tab.id === items.id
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
                          tab.id === items.id
                            ? styles.tabTextActive
                            : styles.tabTextInActive,
                        ]}
                      >
                        {items.name}
                      </Text>
                    </Pressable>
                  ))}
                </>
              )}
            </ScrollView>
<<<<<<< HEAD
            {tab.id == "all" ? (
              <AllCourses studentId={authUser.id} userImage={userImage} />
            ) : (
              <DynamicCourses
                tab={tab}
                studentId={authUser.id}
                userImage={userImage}
              />
            )}
=======
            {
               tab.id === "all" ? 
               <AllCourses  studentId={authUser?.id} userImage={userImage}/> 
               : 
               <DynamicCourses tab={tab} studentId={authUser?.id} userImage={userImage} />
            }
>>>>>>> 979b166da9cc8eefaf648eea27609f5c11f4de82
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
export default CourseScreen;

<<<<<<< HEAD
function AllCourses({ studentId, userImage }) {
  const { data: allCourses, isLoading: isAllCoursesLoading } =
    useGetAllCourses(studentId);
  return (
    <>
      {isAllCoursesLoading ? (
        <CourseListSkeleteon />
      ) : (
        <>
          {allCourses.data.map((items) => (
            <View
              style={[utilityStyles.flexCol, utilityStyles.gSm]}
              key={items.semesterId}
            >
              <View>
                <Text
                  style={[
                    lightModeStyles.textLight,
                    utilityStyles.textLg,
                    utilityStyles.fontSemiBold,
                    utilityStyles.textCapitalize,
                  ]}
                >
                  {items?.semester}
                </Text>
              </View>
              {items?.courses?.map((course) => (
                <CourseCard
                  data={course}
                  userImage={userImage}
                  key={course.id}
                />
              ))}
            </View>
          ))}
        </>
      )}
    </>
  );
=======
function AllCourses({ studentId, userImage }){
  const {
    data: allCourses,
    isLoading: isAllCoursesLoading,
    isError,
    error,
    refetch,
  } = useGetAllCourses(studentId);
  const semesters = asArray(allCourses?.data);
   return (
     <>
      {isAllCoursesLoading ? (
              <CourseListSkeleteon />
            ) : isError ? (
              <QueryError error={error} onRetry={refetch} />
            ) : semesters.length === 0 ? (
              <EmptyState message="No courses found." />
            ) : (
              <>
                {semesters.map((items, index) => (
                  <View
                    style={[utilityStyles.flexCol, utilityStyles.gSm]}
                    key={items?.semesterId ?? index}
                  >
                    <View>
                      <Text
                        style={[
                          lightModeStyles.textLight,
                          utilityStyles.textMd,
                          utilityStyles.fontSemiBold,
                        ]}
                      >
                        {items?.semester}
                      </Text>
                    </View>
                    {asArray(items?.courses).map((course, courseIndex) => (
                      <CourseCard
                        data={course}
                        userImage={userImage}
                        key={course?.id ?? courseIndex}
                      />
                    ))}
                  </View>
                ))}
              </>
            )}
     </>
   )
>>>>>>> 979b166da9cc8eefaf648eea27609f5c11f4de82
}
function DynamicCourses({ tab, studentId, userImage }) {
  const {
    data: courses,
    isLoading: isCoursesLoading,
    isError,
    error,
    refetch,
  } = useGetCoursesBySemester(studentId, tab?.id);
  const courseList = asArray(courses?.data);
  return (
    <>
      <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
        {isCoursesLoading ? (
          <CourseListSkeleteon />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : courseList.length === 0 ? (
          <EmptyState message="No courses for this semester." />
        ) : (
          <>
<<<<<<< HEAD
            {courses?.data.map((course) => (
              <CourseCard data={course} userImage={userImage} key={course.id} />
=======
            {courseList.map((course, index) => (
              <CourseCard data={course} userImage={userImage} key={course?.id ?? index}/>
>>>>>>> 979b166da9cc8eefaf648eea27609f5c11f4de82
            ))}
          </>
        )}
      </View>
    </>
  );
}
function CourseCard({ data, userImage }) {
  return (
    <>
      <Pressable
        onPress={() => {
          SheetManager.show("course-sheet", {
            payload: { ...data },
          });
        }}
        style={[
          utilityStyles.roundedXl,
          utilityStyles.pMd,
          lightModeStyles.borderColor,
          utilityStyles.flexCol,
          utilityStyles.gMd,
          { backgroundColor: "#fff", borderWidth: 0.5 },
        ]}
      >
        <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
          <View style={[utilityStyles.flexRow, utilityStyles.alignCenter, utilityStyles.justifyBetween]}>
            <View
            style={[
              utilityStyles.flexRow,
              utilityStyles.alignCenter,
              utilityStyles.justifyBetween,
            ]}
          >
            <View style={[utilityStyles.w80]}>
              <Text
                style={[
                  utilityStyles.textMd,
                  utilityStyles.fontSemiBold,
                  lightModeStyles.textLight,
                ]}
              >
                {data?.course_title}
              </Text>
            </View>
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
                  utilityStyles.textXs,
                  lightModeStyles.textLight,
                ]}
              >
                {data?.credit} Credit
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
                {data?.course_code}
              </Text>
            </View>
          </View>
        </View>
        <View>
          <Text
            style={[
              lightModeStyles.textLight,
              utilityStyles.textMd,
              utilityStyles.fontRegular,
              {
                letterSpacing: 0.2,
                lineHeight: 24,
              },
            ]}
          >
            {data?.description}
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
              style={{ width: 35, height: 35, borderRadius: 5 }}
            />
            <View style={[utilityStyles.flexCol]}>
              <Text
                style={[
                  lightModeStyles.textLight,
                  utilityStyles.textSm,
                  utilityStyles.fontMedium,
                ]}
              >
                Dr. Alex Johnson
              </Text>
              <Text
                style={[
                  lightModeStyles.textLight,
                  utilityStyles.textSm,
                  utilityStyles.fontMedium,
                ]}
              >
                Bachelor&apos;s Degree
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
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
