import Svg, { Path } from "react-native-svg";
export const Trophy = (props) => (
  <Svg xmlns="http://www.w3.org/2000/svg" width={props.width || 24} height={props.height || 24} viewBox="0 0 24 24" {...props}>
    <Path
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M8 21h8M12 16.5V21M7 3.5h10V9a5 5 0 0 1-10 0V3.5ZM17 5h2.5a1 1 0 0 1 1 1v1a4 4 0 0 1-3.6 4M7 5H4.5a1 1 0 0 0-1 1v1a4 4 0 0 0 3.6 4"
    />
  </Svg>
);
