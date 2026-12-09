import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Back } from "../../assets/icons/Back";
import { colorPrimitives } from "../../constants/theme";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
function NotificationScreen() {
  const router = useRouter();
  const { data: notifications, isLoading: isNotiLoading } =
    useGetAllNotifications();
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
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
              hitSlop={12}
              accessibilityLabel="Go back"
            >
              <Back
                width={24}
                height={24}
                color={colorPrimitives.light.colorTextPrimary}
              />
            </Pressable>
            <View>
              <Text
                style={[
                  utilityStyles.text4Xl,
                  utilityStyles.fontBold,
                  lightModeStyles.textLight,
                ]}
              >
                Notification
              </Text>
            </View>
            {isNotiLoading
              ? [...Array(10)].map((_items, index) => (
                  <NotificationSkeleton key={index} />
                ))
              : notifications.data.unread.map((items, index) => {
                  const lastElement =
                    notifications.data.unread.length == index + 1;
                  return (
                    <React.Fragment key={items.id}>
                      <NotificationItem
                        notification={items.data}
                        key={items.id}
                      />
                      {!lastElement && (
                        <View
                          style={{
                            width: "100%",
                            height: 0.5,
                            backgroundColor: colorPrimitives.light.colorBorder,
                          }}
                        ></View>
                      )}
                    </React.Fragment>
                  );
                })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
export default NotificationScreen;

function NotificationSkeleton() {
  return (
    <>
      <View
        style={[utilityStyles.flex1, utilityStyles.flexCol, utilityStyles.gMd]}
      >
        <View
          style={[
            utilityStyles.flexRow,
            utilityStyles.alignCenter,
            utilityStyles.justifyBetween,
          ]}
        >
          <Skeleton colorMode={"light"} width={150} height={10} />
          <Skeleton colorMode={"light"} width={70} height={10} />
        </View>
        <View style={[utilityStyles.flexCol, utilityStyles.gXs]}>
          <Skeleton colorMode={"light"} width={"100%"} height={10} />
          <Skeleton colorMode={"light"} width={"100%"} height={10} />
          <Skeleton colorMode={"light"} width={"100%"} height={10} />
          <Skeleton colorMode={"light"} width={"100%"} height={10} />
        </View>
      </View>
    </>
  );
}

function NotificationItem(props) {
  const notification = props.notification;
  return (
    <>
      <View style={[utilityStyles.flexCol, utilityStyles.gSm]}>
        <View
          style={[
            utilityStyles.flexRow,
            utilityStyles.alignCenter,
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
              {notification?.title}
            </Text>
          </View>
          <View>
            <Text
              style={[
                utilityStyles.textSm,
                utilityStyles.fontMedium,
                lightModeStyles.textLight,
              ]}
            >
              3 Mins Ago
            </Text>
          </View>
        </View>
        <View>
          <Text
            style={[
              utilityStyles.fontRegular,
              utilityStyles.textMd,
              lightModeStyles.textLight,
              { letterSpacing: 0.25, lineHeight: 24 },
            ]}
          >
            {notification?.body}
          </Text>
        </View>
      </View>
    </>
  );
}
