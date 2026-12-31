/** Bubbles for a list of genres, and the motion that packs them. No DOM in here. */

export type Bubble = {
  id: number;
  plays: number;
  radius: number;
  /** The name, broken so that it fits the circle, in `fontSize` pixels. */
  lines: string[];
  fontSize: number;
};

type Genre = { id: number; name: string; plays: number };
type Box = { width: number; height: number };

/** The share of the box the bubbles may cover. Above about 0.75 circles no longer pack. */
const cover = 0.6;
/** The smallest circle a genre's name can be read in. */
export const minRadius = 38;
/** This many are shown even when one genre dwarfs the rest, at the smallest size if need be. */
const atLeast = 8;
/** An average glyph's width and a line's height, in font sizes. */
const glyph = 0.54;
const lineHeight = 1.15;

const words = (name: string) => name.split(/(?<=-)|\s+/);

function wrap(name: string, room: number): string[] {
  const lines: string[] = [];
  for (const word of words(name)) {
    const line = lines.at(-1);
    const joined = line === undefined ? word : line.endsWith("-") ? line + word : `${line} ${word}`;
    if (line !== undefined && joined.length <= room) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

/** The largest text for a name with its plays under it, inside a circle. */
function label(name: string, radius: number): Pick<Bubble, "lines" | "fontSize"> {
  const longest = Math.max(...words(name).map((word) => word.length));
  for (let fontSize = Math.min(40, Math.floor(radius * 0.42)); fontSize > 7; fontSize--) {
    for (let room = longest; room <= name.length; room++) {
      const lines = wrap(name, room);
      const width = Math.max(...lines.map((line) => line.length)) * glyph * fontSize;
      const height = (lines.length + 1) * lineHeight * fontSize;
      if (Math.hypot(width, height) / 2 <= radius * 0.95) return { lines, fontSize };
    }
  }
  return { lines: wrap(name, longest), fontSize: 7 };
}

/** The most played genres, as many as stay readable in the box, with areas that follow plays. */
export function bubbles(genres: readonly Genre[], { width, height }: Box): Bubble[] {
  const sorted = genres.filter((genre) => genre.plays > 0).sort((a, b) => b.plays - a.plays);
  const largest = Math.min(width, height) * 0.27;
  let shown = 0;
  let scale = 0;
  let total = 0;
  for (const [index, genre] of sorted.entries()) {
    total += genre.plays;
    const next = Math.min(
      (width * height * cover) / (Math.PI * total),
      largest ** 2 / sorted[0]!.plays,
    );
    if (genre.plays * next < minRadius ** 2 && index >= atLeast) break;
    shown = index + 1;
    scale = next;
  }
  return sorted.slice(0, shown).map(({ id, name, plays }) => {
    const radius = Math.max(minRadius, Math.sqrt(plays * scale));
    return { id, plays, radius, ...label(name, radius) };
  });
}

type Body = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  target: number;
  /** Steps until it starts to grow, so that bubbles appear one after another. */
  wait: number;
  phase: number;
};

const gap = 3;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Circles that drift, gather in the middle and push each other away. */
export class Pack {
  bodies: Body[] = [];
  /** The bubble under the pointer: it grows and stays put, so that it can be clicked. */
  held: number | null = null;
  #box: Box = { width: 0, height: 0 };
  #time = 0;
  #ahead: Body[][] = [];

  /** Genres that were here already keep their place and change size from it. */
  set(shown: readonly Bubble[], box: Box) {
    const known = new Map(this.bodies.map((body) => [body.id, body]));
    this.#box = box;
    this.bodies = shown.map(({ id, radius }, index) => {
      const body = known.get(id);
      if (body) return Object.assign(body, { target: radius });
      // The golden angle spreads the starts evenly; the largest starts in the middle.
      const angle = index * 2.4;
      const away = 0.42 * Math.sqrt(index / shown.length);
      return {
        id,
        x: box.width * (0.5 + away * Math.cos(angle)),
        y: box.height * (0.5 + away * Math.sin(angle)),
        vx: 0,
        vy: 0,
        radius: 0,
        target: radius,
        wait: index * 2,
        phase: angle,
      };
    });
  }

  /** One sixtieth of a second. */
  step() {
    const { width, height } = this.#box;
    const { bodies } = this;
    const time = this.#time++ / 60;
    const before = bodies.map(({ x, y }) => ({ x, y }));
    // A weaker pull along the longer side fills the box instead of making a ball.
    const pullX = 0.0009 * Math.min(1, (height / width) ** 2);
    const pullY = 0.0009 * Math.min(1, (width / height) ** 2);

    for (const body of bodies) {
      if (body.wait > 0) {
        body.wait--;
        continue;
      }
      const held = body.id === this.held;
      body.radius += (body.target * (held ? 1.1 : 1) - body.radius) * 0.07;
      if (held) continue;
      const driftX = Math.sin(time * 0.5 + body.phase) * 0.07;
      const driftY = Math.cos(time * 0.4 + body.phase * 1.7) * 0.07;
      body.x += body.vx + (width / 2 - body.x) * pullX + driftX;
      body.y += body.vy + (height / 2 - body.y) * pullY + driftY;
    }

    for (let pass = 0; pass < 8; pass++) this.#separate();

    for (const [i, body] of bodies.entries()) {
      body.vx = clamp((body.x - before[i]!.x) * 0.94, -4, 4);
      body.vy = clamp((body.y - before[i]!.y) * 0.94, -4, 4);
    }
  }

  #separate() {
    const { bodies, held } = this;
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i]!;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j]!;
        const reach = a.radius + b.radius + gap;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const squared = dx * dx + dy * dy;
        if (squared >= reach * reach) continue;
        const distance = Math.sqrt(squared) || 0.01;
        // The smaller one gives way, and the held one never does.
        const massA = a.radius ** 2 + 1;
        const massB = b.radius ** 2 + 1;
        const share = a.id === held ? 0 : b.id === held ? 1 : massB / (massA + massB);
        const push = (reach - distance) / distance;
        a.x -= dx * push * share;
        a.y -= dy * push * share;
        b.x += dx * push * (1 - share);
        b.y += dy * push * (1 - share);
      }
    }
    for (const body of bodies) {
      body.x = clamp(body.x, body.radius, this.#box.width - body.radius);
      body.y = clamp(body.y, body.radius, this.#box.height - body.radius);
    }
  }

  /**
   * The bodies as they are and after each of the next `steps`, without going there. `skip` then
   * goes to one of these.
   */
  ahead(steps: number): readonly (readonly Readonly<Body>[])[] {
    const { bodies } = this;
    const time = this.#time;
    this.#ahead = [bodies];
    for (let i = 0; i < steps; i++) {
      this.bodies = this.bodies.map((body) => ({ ...body }));
      this.step();
      this.#ahead.push(this.bodies);
    }
    this.bodies = bodies;
    this.#time = time;
    return this.#ahead;
  }

  /** Takes as many steps as were looked `ahead`, or fewer. */
  skip(steps: number) {
    this.#ahead = this.#ahead.slice(steps);
    this.bodies = this.#ahead[0]!;
    this.#time += steps;
  }

  /** Straight to the end of the motion, for those who asked for less of it. */
  settle() {
    for (let i = 0; i < 600; i++) this.step();
  }
}
