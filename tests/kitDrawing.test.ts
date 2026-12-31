// A Bezier curve never leaves the hull of its control points, so bounding the control points of the
// hatchling bounds the whole engraving. Each check below is that box against another box.
import { describe, expect, it } from 'vitest';
import { ENGRAVING, HATCHLING, HATCHLING_BEAK, HATCHLING_EYES, LID, LIGHTS, POST, TYRE } from '../src/sim/drawKit';
import { ROBOT_SIZE, WHEEL_BASE } from '../src/sim/simRobot';

const points = (d: string) => {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
};
const all = [HATCHLING, HATCHLING_EYES, HATCHLING_BEAK].flatMap(points);
const line = 12 * ENGRAVING.scale; // half the engraved line
// Turned half a turn on the lid: (x, y) -> (-x, -y).
const xs = all.map(([x]) => -x * ENGRAVING.scale);
const ys = all.map(([, y]) => ENGRAVING.y - y * ENGRAVING.scale);
const box = { left: Math.min(...xs) - line, right: Math.max(...xs) + line, front: Math.min(...ys) - line, back: Math.max(...ys) + line };

describe('the kit drawing', () => {
  it('keeps the hatchling symmetric: mirroring it gives the same points', () => {
    for (const d of [HATCHLING, HATCHLING_EYES, HATCHLING_BEAK]) {
      const set = new Set(points(d).map(String));
      for (const [x, y] of points(d)) expect(set.has(String([-x || 0, y]))).toBe(true);
    }
  });
  it('keeps the whole engraving on the lid, clear of the lights and the posts', () => {
    expect(box.left).toBeGreaterThan(-LID.w / 2);
    expect(box.right).toBeLessThan(LID.w / 2);
    expect(box.front).toBeGreaterThan(LIGHTS.y + LIGHTS.h / 2);
    expect(box.back).toBeLessThan(POST.y - POST.size / 2);
  });
  it('centres eight lights that fit their strip without touching', () => {
    const last = LIGHTS.x + 7 * LIGHTS.gap;
    expect(LIGHTS.x + last).toBeCloseTo(0, 10);
    expect(last + LIGHTS.r).toBeLessThan(LIGHTS.w / 2);
    expect(2 * LIGHTS.r).toBeLessThan(LIGHTS.gap);
    expect(LIGHTS.y - LIGHTS.h / 2).toBeGreaterThan(-POST.y + POST.size / 2);
  });
  it('is the size the simulator says it is, with the tyres outside the lid', () => {
    expect(LID.h).toBe(ROBOT_SIZE.h);
    expect(LID.w).toBeLessThanOrEqual(ROBOT_SIZE.w);
    expect(WHEEL_BASE / 2 - TYRE.w / 2).toBeGreaterThan(LID.w / 2);
    // Nothing is cut off at the edge of the 24 cm picture.
    expect(Math.max(WHEEL_BASE / 2 + TYRE.w / 2, LID.h / 2 + 1)).toBeLessThan(12);
  });
});
