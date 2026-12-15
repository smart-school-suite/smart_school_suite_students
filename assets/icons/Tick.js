import Svg, { Path } from "react-native-svg";

// A bare tick, for the inside of a ticked checkbox. Its colour comes from the
// `color` prop.
export const Tick = (props) => (
  <Svg width={props.width || 24} height={props.height || 24} viewBox="0 0 24 24" {...props}>
    <Path fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);
