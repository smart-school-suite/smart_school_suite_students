import Svg, { Path } from "react-native-svg";

// A filled circle with a white tick. Drawn without an SVG mask: masks need a
// unique id, and several icons on one screen shared it, so on web every
// icon after the first rendered as a filled square.
export const CheckFilled = (props) => (
  <Svg
    xmlns="http://www.w3.org/2000/svg"
    width={props.width || 24}
    height={props.height || 24}
    viewBox="0 0 48 48"
    {...props}
  >
    <Path
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinejoin="round"
      d="M24 44a19.94 19.94 0 0 0 14.142-5.858A19.94 19.94 0 0 0 44 24a19.94 19.94 0 0 0-5.858-14.142A19.94 19.94 0 0 0 24 4A19.94 19.94 0 0 0 9.858 9.858A19.94 19.94 0 0 0 4 24a19.94 19.94 0 0 0 5.858 14.142A19.94 19.94 0 0 0 24 44Z"
    />
    <Path fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" d="m16 24l6 6l12-12" />
  </Svg>
);
