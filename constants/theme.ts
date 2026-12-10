export const colorPrimitives = {
  light: {
    colorPrimary: '#0ea7e9',
    colorTextPrimary: '#075a85',
    // Supporting text: metadata, descriptions, captions.
    colorTextSecondary: '#4f6f85',
    colorTextMuted: '#8197a6',
    colorSurface: '#fafafa',
    colorBackground: '#f9f9f9',
    colorBorder: '#e0e0e0',
    colorOnPrimary: "#fbfbfb",
    tabBarInactiveColor:"#666666",
    tabBarActiveColor:"#0ea7e9"
  },

  primary: {
    50: '#f0f9ff',
    100: '#e0f2fe',
    200: '#bae7fd',
    300: '#7dd4fc',
    400: '#38bff8',
    600: '#0286c7',
    700: '#036aa1',
    800: '#075a85',
    900: '#0c4b6e',
  },

  success: {
    50: '#f1fcf1',
    100: '#e0f9df',
    200: '#c2f1c1',
    300: '#92e491',
    400: '#5acf59',
    500: '#34b433',
  },

  // Fern green: calm progress (e.g. how far a live lecture has run), not a status.
  // Same scale as the desktop app (src/styles/utility.css).
  fern: {
    50: '#f3faf3',
    100: '#e3f5e3',
    200: '#c9eac8',
    300: '#9dd89d',
    400: '#5cb85c',
    500: '#45a245',
    600: '#348534',
    700: '#2c692d',
    800: '#275428',
    900: '#224523',
    950: '#0e250f',
  },

  danger: {
    50: '#fff0f0',
    100: '#ffdddd',
    200: '#ffc0c0',
    300: '#ff9494',
    400: '#ff5757',
    500: '#ff2323',
    // Same red scale as the desktop app (--red-*).
    600: '#ff0000',
    700: '#d70000',
    800: '#b10303',
    900: '#920a0a',
    950: '#500000',
  },

  warning: {
    50: '#ffffea',
    100: '#fffbc5',
    200: '#fff885',
    300: '#ffee46',
    400: '#ffdf1b',
    500: '#ffc107',
  },

  info: {
    50: '#eefcfd',
    100: '#d3f7fa',
    200: '#adeef4',
    300: '#74dfec',
    400: '#34c8dc',
    500: '#17a2b8',
  },

  dark: {
    colorPrimary: '#0ea7e9',
    colorTextPrimary: '#f5f5f5',
    colorSurface: '#3d3d3d',
    colorBackground: '#1e1e1e',
    colorBorder: '#2c2c2c',
  },
} 
// Colors used by the Expo template helpers (useThemeColor, ThemedText, ThemedView).
export const Colors = {
  light: {
    text: colorPrimitives.light.colorTextPrimary,
    background: colorPrimitives.light.colorBackground,
    tint: colorPrimitives.light.colorPrimary,
    icon: colorPrimitives.light.tabBarInactiveColor,
    tabIconDefault: colorPrimitives.light.tabBarInactiveColor,
    tabIconSelected: colorPrimitives.light.tabBarActiveColor,
  },
  dark: {
    text: colorPrimitives.dark.colorTextPrimary,
    background: colorPrimitives.dark.colorBackground,
    tint: colorPrimitives.dark.colorPrimary,
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: colorPrimitives.dark.colorPrimary,
  },
};
