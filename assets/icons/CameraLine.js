import Svg, { Circle, Path } from "react-native-svg";
export const CameraLine = (props) => (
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
      d="M3 9.5A2.5 2.5 0 0 1 5.5 7h1.38a1.5 1.5 0 0 0 1.25-.67l.74-1.11A1.5 1.5 0 0 1 10.12 4.5h3.76a1.5 1.5 0 0 1 1.25.72l.74 1.11a1.5 1.5 0 0 0 1.25.67h1.38A2.5 2.5 0 0 1 21 9.5V17a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17z"
    />
    <Circle cx={12} cy={13} r={3.5} fill="none" stroke="currentColor" strokeWidth={1.5} />
  </Svg>
);
