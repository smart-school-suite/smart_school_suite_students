import { Skeleton } from "moti/skeleton";
import { ScrollView, View } from "react-native";
import { useColors } from "../../theme/ThemeScope";
import { utilityStyles } from "../../styles/utility";

export const ExamScreenTabSkeleton = () => {
     const mode = useColors().scheme;
     return (
        <>
                   <ScrollView
                horizontal={true}
                contentContainerStyle={{
                  columnGap: 12,
                }}
              >
                {[...Array(10)].map((_items, index) => (
                  <Skeleton colorMode={mode} width={150} height={45} key={index} />
                ))}
              </ScrollView>
        </>
     )
}
export const ExamListSkeleton = () => {
     const mode = useColors().scheme;
     return (
         <>
          {
             [...Array(3)].map((_item, index) => (
                 <View style={[utilityStyles.flexCol, utilityStyles.gSm]} key={index}>
              <Skeleton colorMode={mode} width={100} height={10} />
              <Skeleton colorMode={mode} width={"100%"} height={150} />
              <Skeleton colorMode={mode} width={"100%"} height={250} />
            </View>
             ))
          }
         </>
     )
}