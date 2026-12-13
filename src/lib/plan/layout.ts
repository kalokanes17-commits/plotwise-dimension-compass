import { CATALOG } from "./catalog";
import type {
  FloorPlan,
  FurnitureKind,
  ItemSource,
  PlacedItem,
  PlanSpec,
  Position,
  Rect,
  Wall,
  Zone,
} from "./types";

const STEP = 50;
const GROW = 100;
const MIN_ROOM = 1800;
const MAX_ROOM = 12000;
const MAX_UNITS = 16;
/** Design assumption for free passages; not a regulatory value. */
export const PASSAGE_MM = 600;
export const DEFAULT_DOOR_MM = 800;
export const DEFAULT_WINDOW_MM = 1500;

const OPPOSITE: Record<Wall, Wall> = { top: "bottom", bottom: "top", left: "right", right: "left" };
const ALL: Wall[] = ["top", "right", "bottom", "left"];
const adjacent = (wall: Wall): Wall[] => ALL.filter((w) => w !== wall && w !== OPPOSITE[wall]);

interface Unit {
  kind: FurnitureKind;
  label?: string | undefined;
  w: number;
  d: number;
  front: number;
  side: number;
  tall: boolean;
  center: boolean;
  source: ItemSource;
  pref?: Wall | undefined;
  priority: number;
  order: number;
}
type Door = FloorPlan["door"];
type Win = FloorPlan["window"];
interface Attempt {
  door: Door;
  window: Win;
  items: PlacedItem[];
  unplaced: Unit[];
  access: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const snap = (v: number, step = STEP) => Math.round(v / step) * step;
export const hit = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (r: Rect, W: number, D: number) =>
  r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= D;
const wallLen = (wall: Wall, W: number, D: number) => (wall === "top" || wall === "bottom" ? W : D);
const mid = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const gap = (a: Rect, b: Rect) =>
  Math.hypot(
    Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)),
    Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h)),
  );

/** Rectangle along a wall: `offset..offset+len` along it, `from..to` measured from the wall into the room. */
export function band(
  wall: Wall,
  offset: number,
  len: number,
  from: number,
  to: number,
  W: number,
  D: number,
): Rect {
  switch (wall) {
    case "top":
      return { x: offset, y: from, w: len, h: to - from };
    case "bottom":
      return { x: offset, y: D - to, w: len, h: to - from };
    case "left":
      return { x: from, y: offset, w: to - from, h: len };
    case "right":
      return { x: W - to, y: offset, w: to - from, h: len };
  }
}

function openingOffset(position: Position, len: number, width: number, margin: number): number {
  const max = len - width - margin;
  if (max < margin) return snap(Math.max(0, (len - width) / 2));
  return position === "start" ? margin : position === "end" ? snap(max) : snap((len - width) / 2);
}

function placeDoor(spec: PlanSpec, W: number, D: number): Door {
  const wall = spec.door.wall;
  const len = wallLen(wall, W, D);
  const widthMm = clamp(snap(spec.door.widthMm ?? DEFAULT_DOOR_MM), 700, Math.min(1200, len - 200));
  const offsetMm = openingOffset(spec.door.position, len, widthMm, 100);
  return {
    wall,
    offsetMm,
    widthMm,
    hinge: offsetMm + widthMm / 2 <= len / 2 ? "start" : "end",
    swing: band(wall, offsetMm, widthMm, 0, widthMm, W, D),
  };
}

function placeWindow(spec: PlanSpec, door: Door, W: number, D: number): Win {
  const onWall = (wall: Wall): Win | undefined => {
    const len = wallLen(wall, W, D);
    const widthMm = clamp(
      snap(spec.window.widthMm ?? DEFAULT_WINDOW_MM),
      600,
      Math.max(600, len - 600),
    );
    for (const position of [spec.window.position, "center", "start", "end"] as Position[]) {
      const offsetMm = openingOffset(position, len, widthMm, 300);
      if (
        wall !== door.wall ||
        offsetMm + widthMm + 200 <= door.offsetMm ||
        door.offsetMm + door.widthMm + 200 <= offsetMm
      )
        return { wall, offsetMm, widthMm };
    }
    return undefined;
  };
  const wall = spec.window.wall;
  const fallback = OPPOSITE[door.wall];
  return (
    onWall(wall) ??
    onWall(OPPOSITE[wall]) ??
    onWall(fallback) ?? { wall: fallback, offsetMm: 300, widthMm: 600 }
  );
}

function units(spec: PlanSpec): Unit[] {
  const out: Unit[] = [];
  for (const item of spec.items) {
    const base = CATALOG[item.kind];
    const own = item.sizeFromUser || item.kind === "custom";
    const w = own && item.widthMm ? clamp(snap(item.widthMm), 300, 4000) : base.w;
    const d = own && item.depthMm ? clamp(snap(item.depthMm), 300, 3000) : base.d;
    const count = clamp(Math.round(item.count) || 1, 1, 6);
    for (let i = 0; i < count && out.length < MAX_UNITS; i += 1) {
      out.push({
        kind: item.kind,
        label: item.label?.trim() || undefined,
        w,
        d,
        front: base.front,
        side: base.side,
        tall: base.tall,
        center: base.center,
        source: item.sizeFromUser && (item.widthMm || item.depthMm) ? "user" : base.source,
        pref: item.wall,
        priority: base.priority,
        order: out.length,
      });
    }
  }
  return out;
}

function wallOrder(unit: Unit, door: Door, win: Win, placed: PlacedItem[]): Wall[] {
  let pref: Wall[] = [];
  const firstOf = (...kinds: FurnitureKind[]) =>
    kinds.map((k) => placed.find((p) => p.kind === k)).find(Boolean);
  switch (unit.kind) {
    case "bed-double":
    case "bed-single":
    case "sofa":
      pref = [...ALL.filter((w) => w !== door.wall && w !== win.wall), win.wall, door.wall];
      break;
    case "desk":
      pref = [win.wall, ...adjacent(win.wall), OPPOSITE[win.wall]];
      break;
    case "wardrobe":
    case "bookshelf":
    case "dresser":
      pref = [door.wall, ...adjacent(door.wall).filter((w) => w !== win.wall)];
      break;
    case "nightstand":
      pref = placed.flatMap((p) =>
        (p.kind === "bed-double" || p.kind === "bed-single") && p.wall ? [p.wall] : [],
      );
      break;
    case "tv-stand": {
      const sofa = firstOf("sofa");
      if (sofa?.wall) pref = [OPPOSITE[sofa.wall]];
      break;
    }
    default:
      break;
  }
  return [...new Set([...(unit.pref ? [unit.pref] : []), ...pref, ...ALL])];
}

function score(
  unit: Unit,
  body: Rect,
  offset: number,
  max: number,
  door: Door,
  win: Win,
  placed: PlacedItem[],
  W: number,
  D: number,
): number {
  const corner = Math.min(offset, max - offset);
  const doorMid = mid(door.swing);
  switch (unit.kind) {
    case "bed-double":
    case "sofa":
      return Math.abs(offset - max / 2);
    case "desk":
      return dist(mid(body), mid(band(win.wall, win.offsetMm, win.widthMm, 0, 0, W, D)));
    case "bed-single":
      return corner - dist(mid(body), doorMid) * 0.001;
    case "nightstand": {
      const beds = placed.filter((p) => p.kind === "bed-double" || p.kind === "bed-single");
      // One nightstand per sleeping place: a bed that already has its share is a worse target.
      const taken = (b: PlacedItem) =>
        placed.filter((n) => n.kind === "nightstand" && gap(n.rect, b.rect) < 1).length >=
        (b.kind === "bed-double" ? 2 : 1);
      return beds.length
        ? Math.min(...beds.map((b) => gap(body, b.rect) + (taken(b) ? 5000 : 0))) + corner * 0.001
        : corner;
    }
    case "tv-stand": {
      const sofa = placed.find((p) => p.kind === "sofa");
      return sofa ? dist(mid(body), mid(sofa.rect)) : corner;
    }
    default:
      return corner + dist(mid(body), doorMid) * 0.001;
  }
}

function fits(
  unit: Unit,
  body: Rect,
  zones: Zone[],
  door: Door,
  placed: PlacedItem[],
  W: number,
  D: number,
): boolean {
  if (!inside(body, W, D) || zones.some((z) => !inside(z, W, D)) || hit(body, door.swing))
    return false;
  for (const p of placed) {
    if (hit(body, p.rect)) return false;
    if (p.zones.some((z) => hit(body, z) && !(unit.kind === "nightstand" && z.soft))) return false;
    if (zones.some((z) => hit(z, p.rect) && !(p.kind === "nightstand" && z.soft))) return false;
  }
  return true;
}

function placeUnit(
  unit: Unit,
  door: Door,
  win: Win,
  placed: PlacedItem[],
  W: number,
  D: number,
): Omit<PlacedItem, "id" | "n"> | undefined {
  const make = (wall: Wall | null, offsetMm: number, rect: Rect, zones: Zone[]) => ({
    kind: unit.kind,
    label: unit.label,
    wall,
    offsetMm,
    widthMm: unit.w,
    depthMm: unit.d,
    source: unit.source,
    rect,
    zones,
  });
  if (unit.center) {
    let best: { s: number; rect: Rect; zones: Zone[] } | undefined;
    for (const [w, h] of [
      [unit.w, unit.d],
      [unit.d, unit.w],
    ] as const) {
      for (let x = unit.front; x + w + unit.front <= W; x += GROW)
        for (let y = unit.front; y + h + unit.front <= D; y += GROW) {
          const rect = { x, y, w, h };
          const zones = [
            {
              x: x - unit.front,
              y: y - unit.front,
              w: w + 2 * unit.front,
              h: h + 2 * unit.front,
              soft: false,
            },
          ];
          if (!fits(unit, rect, zones, door, placed, W, D)) continue;
          const s = dist(mid(rect), { x: W / 2, y: D / 2 });
          if (!best || s < best.s) best = { s, rect, zones };
        }
      if (best) break;
    }
    return best ? make(null, 0, best.rect, best.zones) : undefined;
  }
  // A nightstand looks for the best spot on any wall; other items take the first preferred wall that works.
  const anyWall = unit.kind === "nightstand" && !unit.pref;
  let best: { s: number; o: number; wall: Wall; rect: Rect; zones: Zone[] } | undefined;
  for (const wall of wallOrder(unit, door, win, placed)) {
    const max = wallLen(wall, W, D) - unit.w;
    for (let o = 0; o <= max; o += STEP) {
      if (
        unit.tall &&
        wall === win.wall &&
        o < win.offsetMm + win.widthMm &&
        win.offsetMm < o + unit.w
      )
        continue;
      const rect = band(wall, o, unit.w, 0, unit.d, W, D);
      const zones: Zone[] = [];
      if (unit.front)
        zones.push({
          ...band(wall, o, unit.w, unit.d, unit.d + unit.front, W, D),
          soft: unit.kind === "bed-single",
        });
      if (unit.side)
        zones.push(
          { ...band(wall, o - unit.side, unit.side, 0, unit.d, W, D), soft: true },
          { ...band(wall, o + unit.w, unit.side, 0, unit.d, W, D), soft: true },
        );
      if (!fits(unit, rect, zones, door, placed, W, D)) continue;
      const s = score(unit, rect, o, max, door, win, placed, W, D);
      if (!best || s < best.s) best = { s, o, wall, rect, zones };
    }
    if (best && !anyWall) break;
  }
  return best ? make(best.wall, best.o, best.rect, best.zones) : undefined;
}

/** Every free zone must be reachable from the door through passages at least PASSAGE_MM wide. */
function accessible(W: number, D: number, door: Door, items: PlacedItem[]): boolean {
  const nx = Math.floor(W / STEP) + 1,
    ny = Math.floor(D / STEP) + 1,
    half = PASSAGE_MM / 2;
  const free = new Uint8Array(nx * ny),
    seen = new Uint8Array(nx * ny);
  for (let iy = 0; iy < ny; iy += 1)
    for (let ix = 0; ix < nx; ix += 1) {
      const x = ix * STEP,
        y = iy * STEP;
      if (x < half || y < half || x > W - half || y > D - half) continue;
      const sq = { x: x - half, y: y - half, w: PASSAGE_MM, h: PASSAGE_MM };
      if (!items.some((i) => hit(sq, i.rect))) free[iy * nx + ix] = 1;
    }
  const c = mid(door.swing);
  let start = -1,
    bestD = Infinity;
  for (let i = 0; i < free.length; i += 1)
    if (free[i]) {
      const d = dist({ x: (i % nx) * STEP, y: Math.floor(i / nx) * STEP }, c);
      if (d < bestD) {
        bestD = d;
        start = i;
      }
    }
  if (start < 0 || bestD > door.widthMm) return false;
  const queue = [start];
  seen[start] = 1;
  for (let q = 0; q < queue.length; q += 1) {
    const i = queue[q] ?? 0,
      ix = i % nx;
    for (const j of [ix > 0 ? i - 1 : -1, ix < nx - 1 ? i + 1 : -1, i - nx, i + nx]) {
      if (j >= 0 && j < free.length && free[j] && !seen[j]) {
        seen[j] = 1;
        queue.push(j);
      }
    }
  }
  return items.every((item) =>
    item.zones.every((z) => {
      for (let iy = Math.ceil(z.y / STEP); iy <= Math.floor((z.y + z.h) / STEP); iy += 1)
        for (let ix = Math.ceil(z.x / STEP); ix <= Math.floor((z.x + z.w) / STEP); ix += 1) {
          if (ix >= 0 && iy >= 0 && ix < nx && iy < ny && seen[iy * nx + ix]) return true;
        }
      return false;
    }),
  );
}

function attempt(spec: PlanSpec, list: Unit[], W: number, D: number): Attempt {
  const door = placeDoor(spec, W, D);
  const window = placeWindow(spec, door, W, D);
  const items: PlacedItem[] = [];
  const unplaced: Unit[] = [];
  for (const unit of [...list].sort((a, b) => a.priority - b.priority || a.order - b.order)) {
    const placed = placeUnit(unit, door, window, items, W, D);
    if (placed) items.push({ ...placed, id: `${unit.kind}-${unit.order}`, n: 0 });
    else unplaced.push(unit);
  }
  return {
    door,
    window,
    items,
    unplaced,
    access: unplaced.length === 0 && accessible(W, D, door, items),
  };
}

/** Re-checks a finished plan independently of how it was produced. */
export function verifyPlan(plan: Pick<FloorPlan, "room" | "door" | "items">): FloorPlan["checks"] {
  const { widthMm: W, depthMm: D } = plan.room;
  return {
    bounds: plan.items.every((i) => inside(i.rect, W, D)),
    overlaps: plan.items.every((a, ai) =>
      plan.items.every((b, bi) => ai >= bi || !hit(a.rect, b.rect)),
    ),
    door: plan.items.every((i) => !hit(i.rect, plan.door.swing)),
    access: accessible(W, D, plan.door, plan.items),
  };
}

/**
 * Deterministic layout. Furniture keeps its catalog or user size; when it does not fit, only room
 * dimensions that are not fixed grow. A fixed room is never enlarged: items that do not fit are reported.
 */
export function buildFloorPlan(input: PlanSpec): FloorPlan {
  const spec: PlanSpec = {
    ...input,
    room: {
      ...input.room,
      widthMm: clamp(snap(input.room.widthMm, GROW), MIN_ROOM, MAX_ROOM),
      depthMm: clamp(snap(input.room.depthMm, GROW), MIN_ROOM, MAX_ROOM),
    },
  };
  const list = units(spec);
  let W = spec.room.widthMm,
    D = spec.room.depthMm,
    grown = false;
  let result = attempt(spec, list, W, D);
  while (!result.access) {
    const canW = !spec.room.widthFixed && W < MAX_ROOM,
      canD = !spec.room.depthFixed && D < MAX_ROOM;
    if (!canW && !canD) break;
    if (canW && (!canD || W <= D)) W += GROW;
    else D += GROW;
    grown = true;
    result = attempt(spec, list, W, D);
  }
  const items = [...result.items]
    .sort((a, b) => Number(a.id.split("-").at(-1)) - Number(b.id.split("-").at(-1)))
    .map((item, i) => ({ ...item, n: i + 1 }));
  const room = { widthMm: W, depthMm: D, grown };
  return {
    version: 1,
    spec,
    room,
    door: result.door,
    window: result.window,
    items,
    unplaced: result.unplaced.map((u) => ({ kind: u.kind, label: u.label })),
    checks: verifyPlan({ room, door: result.door, items }),
  };
}
