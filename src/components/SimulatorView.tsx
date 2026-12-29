import { useEffect, useRef, useState } from 'react';
import { ARENA, MAZE_WALLS, OPEN_OBSTACLES, ROBOT_SIZE, WHEEL_BASE, type SimRobot, type Gesture } from '../sim/simRobot';

interface Props {
  robot: SimRobot;
  running: boolean;
  advanced: boolean;
}

const SCALE = 4;

/** Touch the page only when something actually changed. */
const shown = new WeakMap<Element, string>();
const setText = (el: HTMLElement | null, text: string) => {
  if (!el || shown.get(el) === text) return;
  shown.set(el, text);
  el.textContent = text;
};
const setBackground = (el: HTMLElement, colour: string) => {
  if (shown.get(el) === colour) return;
  shown.set(el, colour);
  el.style.background = colour;
};

export function SimulatorView({ robot, running, advanced }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const ledStick = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);
  const [layout, setLayout] = useState<'open' | 'maze'>('open');

  useEffect(() => {
    let frame = 0;
    // The floor and boxes only change when someone edits them, so they're drawn once and reused.
    const floor = document.createElement('canvas');
    floor.width = ARENA.w * SCALE;
    floor.height = ARENA.h * SCALE;
    let floorKey = '';
    const drawFloor = () => {
      const key = robot.obstacles.map((o) => `${o.x},${o.y},${o.w},${o.h}`).join(';');
      if (key === floorKey) return;
      floorKey = key;
      const g = floor.getContext('2d')!;
      g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      g.fillStyle = '#c3c9d2';
      g.fillRect(0, 0, ARENA.w, ARENA.h);
      g.strokeStyle = '#b0b8c3';
      g.lineWidth = 0.5;
      for (let x = 20; x < ARENA.w; x += 20) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, ARENA.h);
        g.stroke();
      }
      for (let y = 20; y < ARENA.h; y += 20) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(ARENA.w, y);
        g.stroke();
      }
      g.fillStyle = '#dcc394';
      g.strokeStyle = '#4b3221';
      g.lineWidth = 1;
      for (const o of robot.obstacles) {
        g.beginPath();
        g.rect(o.x, o.y, o.w, o.h);
        g.fill();
        g.stroke();
      }
    };
    const draw = () => {
      frame = 0;
      const c = canvas.current;
      if (!c) return;
      drawFloor();
      const g = c.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(floor, 0, 0);
      g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      if (robot.trail.length > 1) {
        g.strokeStyle = 'rgba(26,95,190,0.45)';
        g.lineWidth = 1.5;
        g.beginPath();
        robot.trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
      // Distance beam.
      const d = robot.distance();
      g.save();
      g.translate(robot.x, robot.y);
      g.rotate(robot.heading);
      g.strokeStyle = d < 15 ? '#c52c2a' : '#1a5fbe';
      g.setLineDash([2, 2]);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, -ROBOT_SIZE.h / 2);
      g.lineTo(0, -ROBOT_SIZE.h / 2 - d);
      g.stroke();
      g.setLineDash([]);
      // The kit from above: tyres, yellow motors, birch base with clipped front corners, green board.
      const [w, h] = [ROBOT_SIZE.w / 2, ROBOT_SIZE.h / 2];
      g.fillStyle = '#1c1c1c';
      for (const x of [-WHEEL_BASE / 2, WHEEL_BASE / 2]) g.fillRect(x - 1.3, 0, 2.6, 7);
      g.fillStyle = '#f5cd43';
      for (const x of [-w - 0.5, w - 2.5]) g.fillRect(x, 1.5, 3, 4);
      g.fillStyle = '#ecd9b0';
      g.strokeStyle = '#4b3221';
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(-w + 1.5, h);
      g.lineTo(w - 1.5, h);
      g.lineTo(w - 1.5, -h + 2);
      g.lineTo(w - 3.5, -h);
      g.lineTo(-w + 3.5, -h);
      g.lineTo(-w + 1.5, -h + 2);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = '#08665b';
      g.fillRect(-3.6, -3.5, 7.2, 9.5);
      // The distance sensor's two round eyes show which way is forward.
      g.fillStyle = '#1a5fbe';
      g.fillRect(-4, -h - 1.2, 8, 2.2);
      g.fillStyle = '#e8edf5';
      for (const x of [-2.1, 2.1]) {
        g.beginPath();
        g.arc(x, -h - 0.1, 1, 0, Math.PI * 2);
        g.fill();
      }
      // LED stick behind it.
      g.fillStyle = '#1c1c1c';
      g.fillRect(-6, -h + 2.2, 12, 2.4);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = robot.displayLed(i);
        g.beginPath();
        g.arc(-5.1 + i * 1.46, -h + 3.4, 0.68, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      // Straight to the page: a React update per frame would redo the whole panel.
      setText(readout.current, `Distance ${Math.round(d)} cm`);
      const leds = ledStick.current?.children;
      if (leds) for (let i = 0; i < leds.length; i++) setBackground(leds[i] as HTMLElement, robot.displayLed(i));
    };
    robot.onChange = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      robot.onChange = null;
      if (frame) cancelAnimationFrame(frame);
    };
  }, [robot]);

  const update = (patch: Partial<SimRobot['inputs']>) => {
    robot.inputs = { ...robot.inputs, ...patch };
    force((n) => n + 1);
    robot.onChange?.();
  };

  const onArenaClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (running) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ARENA.w;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA.h;
    const hit = robot.obstacles.findIndex((o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h);
    if (hit >= 0) robot.obstacles.splice(hit, 1);
    else if (Math.hypot(x - robot.x, y - robot.y) > 18) robot.obstacles.push({ x: x - 10, y: y - 10, w: 20, h: 20 });
    robot.onChange?.();
  };

  const setArena = (l: 'open' | 'maze') => {
    setLayout(l);
    robot.obstacles = l === 'maze' ? MAZE_WALLS.map((w) => ({ ...w })) : OPEN_OBSTACLES.map((w) => ({ ...w }));
    robot.reset();
  };

  const swipe = (g: Gesture) => robot.swipe(g);
  const inp = robot.inputs;

  return (
    <div className="sim">
      <div className="sim-arena">
        <canvas
          ref={canvas}
          width={ARENA.w * SCALE}
          height={ARENA.h * SCALE}
          onClick={onArenaClick}
          aria-label="Simulated robot arena. Click to add or remove boxes."
        />
        <div className="sim-arena-bar">
          <span className="sim-readout" ref={readout} />
          <span className="sim-hint">{running ? 'Running…' : 'Click the floor to add a box'}</span>
          <div className="seg">
            <button className={layout === 'open' ? 'on' : ''} onClick={() => setArena('open')} disabled={running}>
              Open
            </button>
            <button className={layout === 'maze' ? 'on' : ''} onClick={() => setArena('maze')} disabled={running}>
              Maze
            </button>
            <button onClick={() => robot.reset()} disabled={running} title="Put the robot back at the start">
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="sim-leds" aria-label="LED stick" ref={ledStick}>
        {robot.leds.map((_, i) => (
          <span key={i} className="sim-led" />
        ))}
      </div>

      <details className="sim-more" open={advanced}>
        <summary>Practice sensors</summary>
      <div className="sim-controls">
        <label className="sim-row">
          <span>Dial</span>
          <input type="range" min={0} max={100} value={inp.dial} onChange={(e) => update({ dial: +e.target.value })} />
          <b>{inp.dial}</b>
        </label>
        <label className="sim-row">
          <span>Tilt L/R</span>
          <input type="range" min={-90} max={90} value={inp.tiltLR} onChange={(e) => update({ tiltLR: +e.target.value })} />
          <b>{inp.tiltLR}°</b>
        </label>
        <label className="sim-row">
          <span>Tilt F/B</span>
          <input type="range" min={-90} max={90} value={inp.tiltFB} onChange={(e) => update({ tiltFB: +e.target.value })} />
          <b>{inp.tiltFB}°</b>
        </label>
        <div className="sim-row">
          <span>Swipe</span>
          <div className="sim-buttons">
            <button onClick={() => swipe('left')} aria-label="Swipe left">Left</button>
            <button onClick={() => swipe('up')} aria-label="Swipe up">Up</button>
            <button onClick={() => swipe('down')} aria-label="Swipe down">Down</button>
            <button onClick={() => swipe('right')} aria-label="Swipe right">Right</button>
          </div>
        </div>
        <div className="sim-row">
          <span>Motion</span>
          <div className="sim-buttons">
            <button onClick={() => robot.shake()}>Shake</button>
            <button onClick={() => update({ tiltLR: 0, tiltFB: 0 })}>Level</button>
          </div>
        </div>
        <label className="sim-row">
          <span>Color</span>
          <select value={inp.color} onChange={(e) => update({ color: e.target.value })}>
            {['red', 'yellow', 'green', 'blue', 'purple', 'white', 'black'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label className="check">
            <input type="checkbox" checked={inp.objectNear} onChange={(e) => update({ objectNear: e.target.checked })} /> object near
          </label>
        </label>
        <label className="sim-row">
          <span>Light</span>
          <input type="range" min={0} max={100} value={inp.light} onChange={(e) => update({ light: +e.target.value })} />
          <b>{inp.light}</b>
        </label>
        {advanced && (
          <div className="sim-row">
            <span>More</span>
            <div className="sim-buttons">
              <label className="check">
                <input type="checkbox" checked={inp.lineLeft} onChange={(e) => update({ lineLeft: e.target.checked })} /> line L
              </label>
              <label className="check">
                <input type="checkbox" checked={inp.lineRight} onChange={(e) => update({ lineRight: e.target.checked })} /> line R
              </label>
              <button onClick={() => robot.clap()}>Clap</button>
            </div>
          </div>
        )}
      </div>
      </details>
    </div>
  );
}
