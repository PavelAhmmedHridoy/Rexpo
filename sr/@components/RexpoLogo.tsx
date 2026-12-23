/**
 * The rexpo mark, drawn with `react-native-svg` primitives.
 *
 * Authored the native way — `Svg` / `Rect` / `Path` / `Circle` rather than the
 * DOM `<svg>` element — so one file serves both targets. The native template
 * ships `react-native-svg`; on web the converter maps the components back to
 * their SVG elements (`Svg` → `svg`, …), which is why a web deployment of this
 * file needs `react-native-svg` in the web bundle too if it is ever imported.
 * Nothing currently imports it (`@app.tsx` uses the packaged logo asset).
 */

import Svg, { Circle, Path, Rect } from "react-native-svg";

export default function RexpoLogo() {
  return (
    <Svg
      width={96}
      height={96}
      viewBox="0 0 96 96"
      fill="none"
      accessibilityLabel="Rexpo logo"
    >
      <Rect x={4} y={4} width={88} height={88} rx={24} fill="white" />

      <Path
        d="M28 30H47C57.493 30 66 38.507 66 49C66 59.493 57.493 68 47 68H28V30Z"
        fill="#111827"
      />

      <Path
        d="M28 40H46C50.971 40 55 44.029 55 49C55 53.971 50.971 58 46 58H28V40Z"
        fill="white"
      />

      <Path
        d="M52 55L67 70"
        stroke="#111827"
        strokeWidth={8}
        strokeLinecap="round"
      />

      <Circle cx={69} cy={27} r={7} fill="#111827" />
    </Svg>
  );
}
