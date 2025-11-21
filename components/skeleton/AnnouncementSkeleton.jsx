import { Skeleton } from "moti/skeleton";
import { ScrollView, View } from "react-native";
export const AnnouncementTabSkeleton = () => {
  return (
    <>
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
          {[...Array(5)].map((_items, index) => (
            <Skeleton colorMode={"light"} width={125} height={35} key={index} />
          ))}
        </ScrollView>
      </View>
    </>
  );
};
