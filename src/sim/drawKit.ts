// The kit from above, for the simulator. Centimetres, front toward -y, the robot's middle at 0, 0.
// Proportions come from the V6.2 CAD (Eaglets site, src/kit3d/v62.js); the lid is trimmed to ROBOT_SIZE.
import { ROBOT_SIZE, WHEEL_BASE } from './simRobot';

/** The hatchling laser-cut into every lid. Same path as the 3D kit on the website. */
export const HATCHLING =
  'M-285 94 C-342 120 -386 89 -372 71 Q-416 41 -380 28 C-418 -9 -348 -58 -281 33 Q-255 -83 -167 -185 L-238 -161 Q0 -388 238 -161 L167 -185 Q255 -83 281 33 C348 -58 418 -9 380 28 Q416 41 372 71 C386 89 342 120 285 94 C268 415 -268 415 -285 94 Z M-167 -185 L-114 -144 -54 -195 0 -151 54 -195 114 -144 167 -185 M-285 94 L-224 46 -139 115 -74 52 0 107 74 52 139 115 224 46 285 94';
export const HATCHLING_EYES = 'M-138 -56 Q-110 -98 -82 -56 M138 -56 Q110 -98 82 -56';
export const HATCHLING_BEAK = 'M-29 -26 L0 -43 29 -26 0 -6 Z';

export const LID = { w: 15.2, h: ROBOT_SIZE.h, clip: 1.3 };
export const TYRE = { w: 2.6, h: 6.5, y: 3.8 };
export const POST = { x: 5.97, y: LID.h / 2 - 1.65, size: 0.8 };
/** Really under the lid. Drawn on top so a program's lights can be seen. */
export const LIGHTS = { x: -5.11, y: -6.2, gap: 1.46, r: 0.62, w: 12.2, h: 2 };
export const ENGRAVING = { y: 1.6, scale: 0.0155 };
/** Half the side of the square picture, big enough for the robot. */
const REACH = 12;

function paintKit(g: CanvasRenderingContext2D) {
  const [w, h] = [LID.w / 2, LID.h / 2];
  // Yellow motors, then tyres with their tread.
  g.fillStyle = '#f5cd43';
  g.fillRect(-WHEEL_BASE / 2, TYRE.y - 1.1, WHEEL_BASE, 2.2);
  for (const x of [-WHEEL_BASE / 2, WHEEL_BASE / 2]) {
    g.fillStyle = '#1c1c1c';
    g.fillRect(x - TYRE.w / 2, TYRE.y - TYRE.h / 2, TYRE.w, TYRE.h);
    g.strokeStyle = '#4a4a4a';
    g.lineWidth = 0.25;
    g.beginPath();
    for (let y = TYRE.y - TYRE.h / 2 + 0.8; y < TYRE.y + TYRE.h / 2 - 0.4; y += 1.1) {
      g.moveTo(x - TYRE.w / 2, y + 0.4);
      g.lineTo(x, y - 0.3);
      g.lineTo(x + TYRE.w / 2, y + 0.4);
    }
    g.stroke();
  }
  // The distance sensor looks out from under the front edge.
  g.fillStyle = '#1a5fbe';
  g.fillRect(-2.3, -h - 0.5, 4.6, 1);
  g.fillStyle = '#e8edf5';
  for (const x of [-1.3, 1.3]) g.fillRect(x - 0.8, -h - 1, 1.6, 1);
  // Birch lid with clipped front corners and a burnt edge.
  const lid = new Path2D();
  lid.moveTo(-w, h);
  lid.lineTo(w, h);
  lid.lineTo(w, -h + LID.clip);
  lid.lineTo(w - LID.clip, -h);
  lid.lineTo(-w + LID.clip, -h);
  lid.lineTo(-w, -h + LID.clip);
  lid.closePath();
  g.fillStyle = '#f3dfb4';
  g.fill(lid);
  g.strokeStyle = '#4b3221';
  g.lineWidth = 0.45;
  g.stroke(lid);
  g.fillStyle = '#f08d9b';
  for (const x of [-POST.x, POST.x]) for (const y of [-POST.y, POST.y]) g.fillRect(x - POST.size / 2, y - POST.size / 2, POST.size, POST.size);
  // As on the real lid, the hatchling faces someone standing in front of the robot.
  g.save();
  g.translate(0, ENGRAVING.y);
  g.rotate(Math.PI);
  g.scale(ENGRAVING.scale, ENGRAVING.scale);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#8a4d1a';
  g.lineWidth = 24;
  for (const d of [HATCHLING, HATCHLING_EYES, HATCHLING_BEAK]) g.stroke(new Path2D(d));
  g.restore();
  g.fillStyle = '#1c1c1c';
  g.fillRect(-LIGHTS.w / 2, LIGHTS.y - LIGHTS.h / 2, LIGHTS.w, LIGHTS.h);
}

/** Paints the parts that never change once. Returns a function that puts the robot at the canvas's origin. */
export function kitPainter(pixelsPerCm: number) {
  const picture = document.createElement('canvas');
  picture.width = picture.height = REACH * 2 * pixelsPerCm;
  const p = picture.getContext('2d')!;
  p.setTransform(pixelsPerCm, 0, 0, pixelsPerCm, picture.width / 2, picture.height / 2);
  paintKit(p);
  return (g: CanvasRenderingContext2D, led: (i: number) => string) => {
    g.drawImage(picture, -REACH, -REACH, REACH * 2, REACH * 2);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = led(i);
      g.beginPath();
      g.arc(LIGHTS.x + i * LIGHTS.gap, LIGHTS.y, LIGHTS.r, 0, Math.PI * 2);
      g.fill();
    }
  };
}
