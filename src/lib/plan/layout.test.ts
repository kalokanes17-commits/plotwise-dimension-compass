import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { buildFloorPlan, hit } from "./layout";
import { isFloorPlan, type PlanSpec } from "./types";

const bedroom = (room: Partial<PlanSpec["room"]> = {}, items?: PlanSpec["items"]): PlanSpec => ({
  roomLabel: "Спальня",
  buildingLabel: "Квартира",
  buildingAssumed: true,
  room: {
    widthMm: 3000,
    depthMm: 3000,
    widthFixed: false,
    depthFixed: false,
    fromUser: false,
    ...room,
  },
  door: { wall: "bottom", position: "start", fromUser: false },
  window: { wall: "top", position: "center", fromUser: false },
  items: items ?? [
    { kind: "bed-double", count: 1, sizeFromUser: false },
    { kind: "desk", count: 2, sizeFromUser: false },
    { kind: "wardrobe", count: 1, sizeFromUser: false },
    { kind: "nightstand", count: 2, sizeFromUser: false },
  ],
  assumptions: [],
});

describe("floor plan layout", () => {
  it("plans a bedroom for two with two workplaces without any sizes from the user", () => {
    const plan = buildFloorPlan(bedroom());
    expect(plan.unplaced).toEqual([]);
    expect(plan.items).toHaveLength(6);
    expect(plan.checks).toEqual({ bounds: true, overlaps: true, door: true, access: true });
    expect(isFloorPlan(JSON.parse(JSON.stringify(plan)))).toBe(true);
  });
  it("keeps furniture inside the room, apart from each other and out of the door swing", () => {
    const plan = buildFloorPlan(bedroom());
    for (const a of plan.items) {
      expect(a.rect.x).toBeGreaterThanOrEqual(0);
      expect(a.rect.y).toBeGreaterThanOrEqual(0);
      expect(a.rect.x + a.rect.w).toBeLessThanOrEqual(plan.room.widthMm);
      expect(a.rect.y + a.rect.h).toBeLessThanOrEqual(plan.room.depthMm);
      expect(hit(a.rect, plan.door.swing)).toBe(false);
      for (const b of plan.items) if (a !== b) expect(hit(a.rect, b.rect)).toBe(false);
    }
  });
  it("enlarges a room that was not given instead of shrinking furniture", () => {
    const plan = buildFloorPlan(bedroom());
    expect(plan.room.grown).toBe(true);
    expect(plan.room.widthMm * plan.room.depthMm).toBeGreaterThan(3000 * 3000);
    const bed = plan.items.find((i) => i.kind === "bed-double");
    expect([bed?.widthMm, bed?.depthMm]).toEqual([
      CATALOG["bed-double"].w,
      CATALOG["bed-double"].d,
    ]);
    expect(
      plan.items
        .filter((i) => i.kind === "desk")
        .every((i) => i.widthMm === 1200 && i.depthMm === 600),
    ).toBe(true);
  });
  it("never enlarges a room whose real size the user gave and reports what does not fit", () => {
    const plan = buildFloorPlan(
      bedroom({ widthMm: 2600, depthMm: 3000, widthFixed: true, depthFixed: true, fromUser: true }),
    );
    expect([plan.room.widthMm, plan.room.depthMm, plan.room.grown]).toEqual([2600, 3000, false]);
    expect(plan.unplaced.length).toBeGreaterThan(0);
    expect(
      plan.items.every((i) => i.widthMm === CATALOG[i.kind].w && i.depthMm === CATALOG[i.kind].d),
    ).toBe(true);
  });
  it("keeps a narrowed width and grows only the free dimension", () => {
    const plan = buildFloorPlan(bedroom({ widthMm: 3200, depthMm: 3000, widthFixed: true }));
    expect(plan.room.widthMm).toBe(3200);
    expect(plan.room.depthMm).toBeGreaterThan(3000);
    expect(plan.unplaced).toEqual([]);
  });
  it("replaces a double bed with two single beds and moves the window on request", () => {
    const plan = buildFloorPlan({
      ...bedroom({}, [
        { kind: "bed-single", count: 2, sizeFromUser: false },
        { kind: "desk", count: 2, sizeFromUser: false },
      ]),
      window: { wall: "left", position: "center", fromUser: true },
    });
    expect(plan.items.filter((i) => i.kind === "bed-single")).toHaveLength(2);
    expect(plan.window.wall).toBe("left");
    expect(plan.checks).toEqual({ bounds: true, overlaps: true, door: true, access: true });
  });
  it("ignores model-chosen furniture sizes unless the user gave them", () => {
    const shrunk = buildFloorPlan(
      bedroom({}, [
        { kind: "bed-double", count: 1, widthMm: 900, depthMm: 1200, sizeFromUser: false },
      ]),
    );
    expect(shrunk.items[0]?.widthMm).toBe(1600);
    const own = buildFloorPlan(
      bedroom({}, [
        { kind: "bed-double", count: 1, widthMm: 1800, depthMm: 2000, sizeFromUser: true },
      ]),
    );
    expect([own.items[0]?.widthMm, own.items[0]?.source]).toEqual([1800, "user"]);
  });
});

describe("nightstands", () => {
  it("gives each single bed its own nightstand", () => {
    const spec: PlanSpec = {
      roomLabel: "",
      buildingLabel: "",
      buildingAssumed: true,
      room: { widthMm: 3600, depthMm: 4200, widthFixed: false, depthFixed: false, fromUser: false },
      door: { wall: "bottom", position: "end", fromUser: false },
      window: { wall: "left", position: "center", fromUser: true },
      items: [
        { kind: "bed-single", count: 2, sizeFromUser: false },
        { kind: "nightstand", count: 2, sizeFromUser: false },
      ],
      assumptions: [],
    };
    const plan = buildFloorPlan(spec);
    const beds = plan.items.filter((i) => i.kind === "bed-single");
    const stands = plan.items.filter((i) => i.kind === "nightstand");
    const touching = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
      a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
    for (const bed of beds)
      expect(stands.filter((s) => touching(s.rect, bed.rect))).toHaveLength(1);
  });
});
