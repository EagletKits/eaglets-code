// The fast versions must give exactly the answers of the slow, obvious versions they replaced.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { batchText } from '../src/lib/batchText';
import { ByteQueue, bytes, text } from '../src/robot/transport';
import { ARENA, MAZE_WALLS, OPEN_OBSTACLES, ROBOT_SIZE, SimRobot, WHEEL_BASE } from '../src/sim/simRobot';
import { DEFAULT_CONFIG } from '../src/hardware/config';

/** Small seeded generator, so a failure can be repeated. */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The definition: walk along the beam in half-centimetre steps until something is hit. */
function walkBeam(r: SimRobot) {
  const fx = r.x + Math.sin(r.heading) * (ROBOT_SIZE.h / 2);
  const fy = r.y - Math.cos(r.heading) * (ROBOT_SIZE.h / 2);
  for (let d = 2; d <= 400; d += 0.5) {
    const px = fx + Math.sin(r.heading) * d;
    const py = fy - Math.cos(r.heading) * d;
    if (px < 0 || py < 0 || px > ARENA.w || py > ARENA.h || r.obstacles.some((o) => px >= o.x && px <= o.x + o.w && py >= o.y && py <= o.y + o.h)) return d;
  }
  return 400;
}

describe('distance sensor', () => {
  it('matches a step-by-step walk along the beam from 20,000 random places', () => {
    const rnd = random(1);
    const r = new SimRobot(DEFAULT_CONFIG);
    for (let i = 0; i < 20000; i++) {
      r.obstacles = i % 3 === 0 ? [...OPEN_OBSTACLES] : i % 3 === 1 ? [...MAZE_WALLS] : Array.from({ length: 6 }, () => ({ x: rnd() * 220, y: rnd() * 140, w: 20, h: 20 }));
      r.x = 8 + rnd() * (ARENA.w - 16);
      r.y = 8 + rnd() * (ARENA.h - 16);
      r.heading = (rnd() - 0.5) * 20;
      expect(r.distance(), JSON.stringify({ i, x: r.x, y: r.y, h: r.heading })).toBe(walkBeam(r));
    }
  });
  it('matches it facing exactly along the walls too', () => {
    const r = new SimRobot(DEFAULT_CONFIG);
    for (let x = 9; x < 232; x += 7.25) {
      r.x = x;
      expect(r.distance()).toBe(walkBeam(r));
    }
  });
});

describe('turning', () => {
  afterEach(() => vi.useRealTimers());
  it('spins at (left - right) / wheel gap, with the 18 cm gap in the CAD', async () => {
    expect(WHEEL_BASE).toBe((77 + 103) / 10); // tyre centre is midway between 77 and 103 mm, on both sides
    vi.useFakeTimers();
    const r = new SimRobot({ ...DEFAULT_CONFIG, maxMotorPower: 80 });
    await r.start();
    const done = r.turn_right(50, 0.5);
    await vi.advanceTimersByTimeAsync(600);
    await done;
    await r.shutdown();
    // Each wheel: 55 cm/s * 80% * 50% = 22 cm/s, in opposite directions, for half a second.
    const expected = ((22 + 22) / 18) * 0.5;
    expect(Math.abs(r.heading - expected)).toBeLessThan((44 / 18) * 0.033); // within two physics steps
  });
});

describe('a tight loop in the simulator', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('works 1.5 ms of every 16 ms robot step, and never skips a step', async () => {
    let clock = 100;
    vi.stubGlobal('performance', { now: () => clock });
    vi.stubGlobal('setTimeout', (fn: () => void, ms: number) => void Promise.resolve().then(() => ((clock += ms), fn())));
    const r = new SimRobot(DEFAULT_CONFIG);
    await r.tick(); // settle into the first step
    const start = clock;
    let working = 0;
    const steps = new Set<number>();
    while (clock - start < 1600) {
      steps.add(Math.floor((clock - start) / 16));
      clock += 0.5; // each pass through the loop takes half a millisecond
      working += 0.5;
      await r.tick();
    }
    // Passes at 0.5 and 1 ms carry on; the one at 1.5 ms is over the 1 ms limit and rests until 16 ms.
    expect(working).toBe(100 * 1.5);
    expect(steps.size).toBe(100);
  });
});

describe('ByteQueue', () => {
  it('hands back exactly the bytes pushed, however they are cut up', async () => {
    const rnd = random(2);
    for (let round = 0; round < 200; round++) {
      const q = new ByteQueue();
      const sent = Uint8Array.from({ length: 1 + Math.floor(rnd() * 5000) }, () => Math.floor(rnd() * 256));
      const got: number[] = [];
      let at = 0;
      while (got.length < sent.length) {
        const n = Math.min(sent.length - at, Math.floor(rnd() * 700));
        q.push(sent.subarray(at, at + n));
        at += n;
        const want = Math.min(q.length, Math.floor(rnd() * 900));
        if (want) got.push(...(await q.readExactly(want, 10)));
        expect(q.length).toBe(at - got.length);
      }
      expect(Uint8Array.from(got)).toEqual(sent);
    }
  });
  it('finds a marker split at every possible point', async () => {
    const message = 'noise OK raw REPL; CTRL-B to exit\r\n>rest';
    const marker = 'raw REPL; CTRL-B to exit\r\n>';
    for (let cut = 0; cut <= message.length; cut++) {
      const q = new ByteQueue();
      const found = q.readUntil(marker, 1000);
      q.push(bytes(message.slice(0, cut)));
      q.push(bytes(message.slice(cut)));
      expect(text(await found)).toBe('noise OK ' + marker);
      expect(q.length).toBe(4);
    }
  });
  it('still finds a marker when waiting bytes are cleared part-way', async () => {
    const q = new ByteQueue();
    const found = q.readUntil('END', 1000);
    q.push(bytes('x'.repeat(500)));
    q.clear();
    q.push(bytes('END' + 'y'.repeat(900)));
    expect(text(await found)).toBe('END');
  });
});

describe('printed text', () => {
  afterEach(() => vi.useRealTimers());
  it('arrives complete, in order, and at most once per frame', () => {
    vi.useFakeTimers();
    const got: string[] = [];
    const b = batchText((t) => got.push(t));
    let sent = '';
    for (let i = 0; i < 1000; i++) {
      b.push(`${i}\n`);
      sent += `${i}\n`;
      if (i % 100 === 99) vi.advanceTimersByTime(16);
    }
    expect(got.join('')).toBe(sent);
    expect(got).toHaveLength(10);
  });
  it('keeps the newest text when there is too much', () => {
    const got: string[] = [];
    const b = batchText((t) => got.push(t), 100);
    const sent = Array.from({ length: 5000 }, (_, i) => String(i)).join(' ');
    for (const c of sent) b.push(c);
    b.flush();
    expect(got).toEqual([sent.slice(-100)]);
  });
  it('clear forgets what was waiting', () => {
    vi.useFakeTimers();
    const got: string[] = [];
    const b = batchText((t) => got.push(t));
    b.push('old');
    b.clear();
    vi.advanceTimersByTime(100);
    expect(got).toEqual([]);
  });
});
