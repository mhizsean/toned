import type { JSX } from "react";
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Rect,
} from "react-native-svg";
import { ExerciseIllustrationKey } from "../../constants/exerciseIllustrations";

const AMBER = "#F59E0B";
const AMBER_08 = "rgba(245,158,11,0.08)";
const AMBER_10 = "rgba(245,158,11,0.1)";
const AMBER_15 = "rgba(245,158,11,0.15)";

type SvgProps = { width?: number; height?: number };

function GlutesLegsIllustration({ width = 120, height = 140 }: SvgProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 140" fill="none">
      <Circle cx="60" cy="18" r="10" stroke={AMBER} strokeWidth="2" />
      <Line x1="60" y1="28" x2="60" y2="55" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="35" x2="40" y2="50" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="35" x2="80" y2="50" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="40" y1="50" x2="35" y2="65" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="80" y1="50" x2="85" y2="65" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Path d="M60 55 Q50 70 40 80 Q50 90 70 85 Q85 80 90 68 Q80 55 60 55Z" stroke={AMBER} strokeWidth="2" fill={AMBER_08} />
      <Line x1="40" y1="80" x2="30" y2="100" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="70" y1="85" x2="75" y2="108" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="30" y1="100" x2="20" y2="100" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="75" y1="108" x2="90" y2="108" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Rect x="10" y="100" width="100" height="4" rx="2" fill={AMBER_15} stroke={AMBER} strokeWidth="1" />
      <Ellipse cx="60" cy="75" rx="18" ry="12" fill={AMBER_15} stroke={AMBER} strokeWidth="1.5" strokeDasharray="3 2" />
    </Svg>
  );
}

function UpperBodyIllustration({ width = 120, height = 140 }: SvgProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 140" fill="none">
      <Circle cx="60" cy="22" r="10" stroke={AMBER} strokeWidth="2" />
      <Line x1="60" y1="32" x2="60" y2="75" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="42" x2="30" y2="30" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="42" x2="90" y2="30" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="30" y1="30" x2="20" y2="15" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="90" y1="30" x2="100" y2="15" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Rect x="15" y="10" width="90" height="6" rx="3" fill={AMBER_15} stroke={AMBER} strokeWidth="1.5" />
      <Line x1="60" y1="75" x2="45" y2="105" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="75" x2="75" y2="105" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="45" y1="105" x2="42" y2="125" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="75" y1="105" x2="78" y2="125" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Ellipse cx="60" cy="50" rx="20" ry="14" fill={AMBER_10} stroke={AMBER} strokeWidth="1.5" strokeDasharray="3 2" />
    </Svg>
  );
}

function CorePostureIllustration({ width = 120, height = 140 }: SvgProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 140" fill="none">
      <Circle cx="25" cy="55" r="9" stroke={AMBER} strokeWidth="2" />
      <Line x1="25" y1="64" x2="30" y2="80" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="30" y1="80" x2="95" y2="80" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="95" y1="80" x2="100" y2="95" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="100" y1="95" x2="110" y2="95" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="25" y1="64" x2="15" y2="80" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="15" y1="80" x2="10" y2="95" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="10" y1="95" x2="20" y2="95" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Rect x="8" y="96" width="104" height="3" rx="1.5" fill={AMBER_15} stroke={AMBER} strokeWidth="1" />
      <Ellipse cx="60" cy="80" rx="30" ry="6" fill={AMBER_10} stroke={AMBER} strokeWidth="1.5" strokeDasharray="3 2" />
    </Svg>
  );
}

function FullBodyIllustration({ width = 120, height = 140 }: SvgProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 140" fill="none">
      <Circle cx="60" cy="18" r="10" stroke={AMBER} strokeWidth="2" />
      <Line x1="60" y1="28" x2="60" y2="60" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="40" x2="35" y2="55" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="40" x2="85" y2="55" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="35" y1="55" x2="30" y2="70" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="85" y1="55" x2="90" y2="70" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="60" x2="42" y2="88" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="60" y1="60" x2="78" y2="88" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="42" y1="88" x2="35" y2="110" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="78" y1="88" x2="85" y2="110" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="35" y1="110" x2="25" y2="115" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="85" y1="110" x2="95" y2="115" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Rect x="20" y="115" width="80" height="3" rx="1.5" fill={AMBER_15} stroke={AMBER} strokeWidth="1" />
      <Ellipse cx="60" cy="75" rx="25" ry="20" fill={AMBER_08} stroke={AMBER} strokeWidth="1.5" strokeDasharray="3 2" />
    </Svg>
  );
}

function ActiveRecoveryIllustration({ width = 160, height = 96 }: SvgProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 200 120" fill="none">
      <Circle cx="100" cy="25" r="10" stroke={AMBER} strokeWidth="2" />
      <Path d="M100 35 Q90 50 75 60 Q85 70 100 65 Q115 70 125 60 Q110 50 100 35Z" stroke={AMBER} strokeWidth="2" fill={AMBER_08} />
      <Line x1="75" y1="60" x2="55" y2="55" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="125" y1="60" x2="145" y2="55" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="55" y1="55" x2="40" y2="65" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="145" y1="55" x2="160" y2="65" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Path d="M100 65 Q88 80 80 95" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Path d="M100 65 Q112 80 120 95" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="80" y1="95" x2="68" y2="100" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Line x1="120" y1="95" x2="132" y2="100" stroke={AMBER} strokeWidth="2" strokeLinecap="round" />
      <Rect x="60" y="101" width="80" height="3" rx="1.5" fill={AMBER_15} stroke={AMBER} strokeWidth="1" />
      <Ellipse cx="100" cy="65" rx="35" ry="20" fill="rgba(245,158,11,0.06)" stroke={AMBER} strokeWidth="1" strokeDasharray="3 2" />
    </Svg>
  );
}

const ILLUSTRATIONS: Record<
  ExerciseIllustrationKey,
  (props: SvgProps) => JSX.Element
> = {
  glutes_legs: GlutesLegsIllustration,
  upper_body: UpperBodyIllustration,
  core_posture: CorePostureIllustration,
  full_body: FullBodyIllustration,
  active_recovery: ActiveRecoveryIllustration,
};

export function ExerciseIllustrationArt({
  illustrationKey,
  width,
  height,
}: {
  illustrationKey: ExerciseIllustrationKey;
  width?: number;
  height?: number;
}) {
  const Comp = ILLUSTRATIONS[illustrationKey] ?? FullBodyIllustration;
  return <Comp width={width} height={height} />;
}
