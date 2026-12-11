import { Skeleton } from "moti/skeleton";
import { ScrollView, View } from "react-native";
import { utilityStyles } from "../../styles/utility";
import { useColors } from "../../theme/ThemeScope";
export const CourseScreenTabsSkeleton = () => {
   const mode = useColors().scheme;
   return  (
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

export const CourseListSkeleteon = () => {
   const mode = useColors().scheme;
   return (
     <>
           <ScrollView>
        <View style={[utilityStyles.flexCol, utilityStyles.gMd]}>
          {[...Array(10)].map((_items, index) => (
            <View
              style={[utilityStyles.flexCol, utilityStyles.gMd]}
              key={index}
            >
              <Skeleton colorMode={mode} width={100} height={10} />
              <Skeleton colorMode={mode} width={"100%"} height={175} />
            </View>
          ))}
        </View>
      </ScrollView>
     </>
   )
}
