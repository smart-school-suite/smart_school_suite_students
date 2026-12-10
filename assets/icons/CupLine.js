import Svg, { Path } from "react-native-svg";
export const CupLine = (props) => (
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
      d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zm3-7v3m4-3v3m4-3v3"
    />
  </Svg>
);
