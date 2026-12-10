import Svg, { Circle, Path } from "react-native-svg";
export const ImageLine = (props) => (
  <Svg
    xmlns="http://www.w3.org/2000/svg"
    width={props.width || 24}
    height={props.height || 24}
    viewBox="0 0 24 24"
    {...props}
  >
    <Path
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M6 3.5h12A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5m-2.5 13 4.3-4.3a1.5 1.5 0 0 1 2.1 0l5.6 5.6m-1.5-1.5 1.8-1.8a1.5 1.5 0 0 1 2.1 0l2.6 2.6"
    />
    <Circle cx={15.5} cy={8.5} r={1.5} fill="none" stroke="currentColor" strokeWidth={1.5} />
  </Svg>
);
