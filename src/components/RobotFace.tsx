import type { RobotState } from '../robot/connection';

const WING = 'M452 925Q375 735 250 715 165 715 178 800 188 842 222 850 152 870 170 940 185 990 240 985 215 1085 305 1088 385 1080 440 1000z';

/** The Eaglets mascot, traced from the logo. It sleeps until a robot connects, and the light shows the state. */
export function RobotFace({ state }: { state: RobotState }) {
  const asleep = state === 'disconnected';
  return (
    <svg className={`robot-face robot-face-${state}`} viewBox="125 215 1710 1550" width="76" height="69" aria-hidden="true">
      <path d={WING} className="rf-dark" />
      <path d={WING} transform="matrix(-1 0 0 1 1956 0)" className="rf-dark" />
      <path d="M640 500Q465 760 440 1250H1516Q1490 760 1330 500z" className="rf-white" />
      <path d="M462 1068q70 60 140 0 75 60 150 0 75 60 150 0 75 60 150 0 75 60 150 0 75 60 150 0 66 60 134 0l14 180H450z" fill="#4b4446" />
      <path d="M520 540Q680 245 975 245 1280 245 1450 555L1300 530 1275 590 1135 490 1018 610 905 490 768 575 700 475z" className="rf-shell" />
      <path d="M372 1180L425 1205 488 1175 622 1260 765 1130 982 1295 1192 1130 1338 1285 1475 1175 1530 1205 1585 1185Q1530 1730 975 1730 440 1730 372 1180z" className="rf-shell" />
      <g className="rf-gear">
        <circle cx="850" cy="1480" r="95" />
        <circle cx="850" cy="1480" r="145" className="rf-teeth" />
        <circle cx="1215" cy="1450" r="75" />
        <circle cx="1215" cy="1450" r="120" className="rf-teeth" />
      </g>
      <ellipse cx="620" cy="855" rx="66" ry="36" className="rf-cheek" />
      <ellipse cx="1336" cy="855" rx="66" ry="36" className="rf-cheek" />
      <path d="M905 905L978 845 1051 905 978 965z" className="rf-beak" />
      <path d={asleep ? 'M625 735Q712 835 800 735M1156 735Q1244 835 1331 735' : 'M625 790Q712 640 800 790M1156 790Q1244 640 1331 790'} className="rf-eyes" />
      <circle cx="1690" cy="1600" r="115" className="rf-bulb" />
    </svg>
  );
}
