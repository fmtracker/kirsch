import { describe, expect, test } from "vite-plus/test";
import { bubbles, minRadius, Pack } from "./bubbles.ts";

const genres = (plays: number[]) =>
  plays.map((n, i) => ({ id: i + 1, name: `genre ${i + 1}`, plays: n }));
const long = Array.from({ length: 200 }, (_, i) => Math.round(13_000 / (1 + i * 0.4)));
const desktop = { width: 1200, height: 680 };
const phone = { width: 358, height: 680 };

describe("bubbles", () => {
  test("areas follow plays", () => {
    const [first, second] = bubbles(genres([400, 100]), desktop);
    expect(first!.radius / second!.radius).toBeCloseTo(2);
  });

  test("a genre without plays has no bubble", () => {
    expect(bubbles(genres([5, 0]), desktop).map((b) => b.id)).toEqual([1]);
    expect(bubbles([], desktop)).toEqual([]);
  });

  test("a wider box shows more of a long list, and none too small to read", () => {
    const wide = bubbles(genres(long), desktop);
    const narrow = bubbles(genres(long), phone);
    expect(wide.length).toBeGreaterThan(narrow.length);
    for (const { radius } of [...wide, ...narrow]) {
      expect(radius).toBeGreaterThanOrEqual(minRadius);
    }
  });

  test("one huge genre does not hide the others", () => {
    expect(bubbles(genres([90_000, 9, 8, 7, 6]), phone)).toHaveLength(5);
  });

  test("a long name breaks between words and after hyphens", () => {
    const [bubble] = bubbles([{ id: 1, name: "experimental post-hardcore", plays: 1 }], phone);
    expect(bubble!.lines).toEqual(["experimental", "post-", "hardcore"]);
  });
});

describe("Pack", () => {
  test.each([
    { name: "a long list on a desktop", plays: long, box: desktop },
    { name: "a long list on a phone", plays: long, box: phone },
    { name: "one huge genre", plays: [90_000, ...Array<number>(20).fill(5)], box: phone },
    { name: "equal genres", plays: Array<number>(60).fill(10), box: phone },
  ])("$name settles inside the box without overlaps", ({ plays, box }) => {
    const pack = new Pack();
    pack.set(bubbles(genres(plays), box), box);
    pack.settle();
    for (const [i, a] of pack.bodies.entries()) {
      expect(a.radius).toBeCloseTo(a.target, 0);
      expect(a.x - a.radius).toBeGreaterThanOrEqual(-0.01);
      expect(a.x + a.radius).toBeLessThanOrEqual(box.width + 0.01);
      expect(a.y - a.radius).toBeGreaterThanOrEqual(-0.01);
      expect(a.y + a.radius).toBeLessThanOrEqual(box.height + 0.01);
      for (const b of pack.bodies.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.radius + b.radius - 1);
      }
    }
  });

  test("a held bubble grows and stays where it is", () => {
    const pack = new Pack();
    pack.set(bubbles(genres(long), desktop), desktop);
    pack.settle();
    const held = pack.bodies[3]!;
    const { x, y } = held;
    pack.held = held.id;
    for (let i = 0; i < 120; i++) pack.step();
    expect(Math.hypot(held.x - x, held.y - y)).toBeLessThan(held.radius * 0.2);
    expect(held.radius).toBeGreaterThan(held.target * 1.05);
  });

  test("looking ahead finds where the bubbles will be, and moves none", () => {
    const [pack, other] = [new Pack(), new Pack()];
    for (const one of [pack, other]) one.set(bubbles(genres(long), desktop), desktop);
    const before = structuredClone(pack.bodies);
    const found = pack.ahead(90);
    expect(pack.bodies).toEqual(before);
    for (let i = 0; i < 40; i++) other.step();
    expect(found[40]).toEqual(other.bodies);

    // From there it goes on as if it had taken each step.
    pack.skip(40);
    pack.step();
    other.step();
    expect(pack.bodies).toEqual(other.bodies);
  });

  test("a genre keeps its place when the period changes", () => {
    const pack = new Pack();
    pack.set(bubbles(genres(long), desktop), desktop);
    pack.settle();
    const { x, y } = pack.bodies[0]!;
    pack.set(bubbles(genres([10, 40]), desktop), desktop);
    expect(pack.bodies.find((body) => body.id === 1)).toMatchObject({ x, y });
  });
});
