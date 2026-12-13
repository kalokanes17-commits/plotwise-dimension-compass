export const WALLS = ["top", "right", "bottom", "left"] as const;
export type Wall = (typeof WALLS)[number];
export const POSITIONS = ["start", "center", "end"] as const;
export type Position = (typeof POSITIONS)[number];
export const KINDS = [
  "bed-double",
  "bed-single",
  "nightstand",
  "wardrobe",
  "desk",
  "bookshelf",
  "dresser",
  "sofa",
  "armchair",
  "tv-stand",
  "dining-table",
  "kitchen-counter",
  "custom",
] as const;
export type FurnitureKind = (typeof KINDS)[number];
export const ITEM_SOURCES = ["library", "library-depth", "assumption", "user"] as const;
/** Where a furniture size came from; none of these is a regulatory requirement. */
export type ItemSource = (typeof ITEM_SOURCES)[number];

export interface PlanSpecItem {
  kind: FurnitureKind;
  count: number;
  wall?: Wall | undefined;
  label?: string | undefined;
  widthMm?: number | undefined;
  depthMm?: number | undefined;
  sizeFromUser: boolean;
}

export interface PlanOpeningSpec {
  wall: Wall;
  position: Position;
  widthMm?: number | undefined;
  fromUser: boolean;
}

/** What the model (or a test) asks for. Geometry is never taken from here directly. */
export interface PlanSpec {
  roomLabel: string;
  buildingLabel: string;
  buildingAssumed: boolean;
  room: {
    widthMm: number;
    depthMm: number;
    widthFixed: boolean;
    depthFixed: boolean;
    fromUser: boolean;
  };
  door: PlanOpeningSpec;
  window: PlanOpeningSpec;
  items: PlanSpecItem[];
  assumptions: string[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Zone extends Rect {
  soft: boolean;
}

export interface PlacedItem {
  id: string;
  n: number;
  kind: FurnitureKind;
  label?: string | undefined;
  wall: Wall | null;
  offsetMm: number;
  widthMm: number;
  depthMm: number;
  source: ItemSource;
  rect: Rect;
  zones: Zone[];
}

export interface FloorPlan {
  version: 1;
  spec: PlanSpec;
  room: { widthMm: number; depthMm: number; grown: boolean };
  door: { wall: Wall; offsetMm: number; widthMm: number; hinge: "start" | "end"; swing: Rect };
  window: { wall: Wall; offsetMm: number; widthMm: number };
  items: PlacedItem[];
  unplaced: { kind: FurnitureKind; label?: string | undefined }[];
  checks: { bounds: boolean; overlaps: boolean; door: boolean; access: boolean };
}

const rec = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const bool = (v: unknown) => typeof v === "boolean";
const optStr = (v: unknown) => v === undefined || typeof v === "string";
const optNum = (v: unknown) => v === undefined || num(v);
const isWall = (v: unknown): v is Wall => WALLS.includes(v as Wall);
const isKind = (v: unknown) => KINDS.includes(v as FurnitureKind);
const isRect = (v: unknown) => rec(v) && num(v["x"]) && num(v["y"]) && num(v["w"]) && num(v["h"]);
const isOpening = (v: unknown) =>
  rec(v) &&
  isWall(v["wall"]) &&
  POSITIONS.includes(v["position"] as Position) &&
  optNum(v["widthMm"]) &&
  bool(v["fromUser"]);

/** Structural check used when a saved chat is read back from browser storage. */
export function isFloorPlan(value: unknown): value is FloorPlan {
  if (!rec(value) || value["version"] !== 1) return false;
  const { spec, room, door, window: win, items, unplaced, checks } = value;
  if (
    !rec(spec) ||
    !rec(room) ||
    !rec(door) ||
    !rec(win) ||
    !rec(checks) ||
    !Array.isArray(items) ||
    !Array.isArray(unplaced)
  )
    return false;
  const sr = spec["room"];
  return (
    typeof spec["roomLabel"] === "string" &&
    typeof spec["buildingLabel"] === "string" &&
    bool(spec["buildingAssumed"]) &&
    rec(sr) &&
    num(sr["widthMm"]) &&
    num(sr["depthMm"]) &&
    bool(sr["widthFixed"]) &&
    bool(sr["depthFixed"]) &&
    bool(sr["fromUser"]) &&
    isOpening(spec["door"]) &&
    isOpening(spec["window"]) &&
    Array.isArray(spec["items"]) &&
    spec["items"].every(
      (i) =>
        rec(i) &&
        isKind(i["kind"]) &&
        num(i["count"]) &&
        bool(i["sizeFromUser"]) &&
        optStr(i["label"]) &&
        optNum(i["widthMm"]) &&
        optNum(i["depthMm"]) &&
        (i["wall"] === undefined || isWall(i["wall"])),
    ) &&
    Array.isArray(spec["assumptions"]) &&
    spec["assumptions"].every((a) => typeof a === "string") &&
    num(room["widthMm"]) &&
    num(room["depthMm"]) &&
    bool(room["grown"]) &&
    isWall(door["wall"]) &&
    num(door["offsetMm"]) &&
    num(door["widthMm"]) &&
    (door["hinge"] === "start" || door["hinge"] === "end") &&
    isRect(door["swing"]) &&
    isWall(win["wall"]) &&
    num(win["offsetMm"]) &&
    num(win["widthMm"]) &&
    items.every(
      (i) =>
        rec(i) &&
        typeof i["id"] === "string" &&
        num(i["n"]) &&
        isKind(i["kind"]) &&
        optStr(i["label"]) &&
        (i["wall"] === null || isWall(i["wall"])) &&
        num(i["offsetMm"]) &&
        num(i["widthMm"]) &&
        num(i["depthMm"]) &&
        ITEM_SOURCES.includes(i["source"] as ItemSource) &&
        isRect(i["rect"]) &&
        Array.isArray(i["zones"]) &&
        i["zones"].every((z) => isRect(z) && bool((z as Record<string, unknown>)["soft"])),
    ) &&
    unplaced.every((u) => rec(u) && isKind(u["kind"]) && optStr(u["label"])) &&
    bool(checks["bounds"]) &&
    bool(checks["overlaps"]) &&
    bool(checks["door"]) &&
    bool(checks["access"])
  );
}
