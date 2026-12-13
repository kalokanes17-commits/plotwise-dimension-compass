import type { FurnitureKind, ItemSource } from "./types";

export interface CatalogItem {
  /** Size along the wall, mm. */
  w: number;
  /** Size from the wall into the room, mm. */
  d: number;
  /** Free zone in front of the item, mm. */
  front: number;
  /** Free zone on both sides (double bed access), mm. */
  side: number;
  /** Tall items are not placed in front of the window. */
  tall: boolean;
  /** Free-standing item with a free ring around it instead of a wall position. */
  center: boolean;
  source: ItemSource;
  /** Placement order: large items first. */
  priority: number;
}

/**
 * Sizes used by the sketch. `library` values repeat `src/data/dimensions.ts` (typical, not regulatory):
 * bed-double 160×200 cm, bed-single 90×200 cm, wardrobe-depth 60 cm, desk-depth 60–80 cm,
 * bed-clearance 60–70 cm, dining-clearance 75–90 cm. Everything else is a labeled design assumption.
 */
export const CATALOG: Record<FurnitureKind, CatalogItem> = {
  "bed-double": {
    w: 1600,
    d: 2000,
    front: 600,
    side: 600,
    tall: false,
    center: false,
    source: "library",
    priority: 0,
  },
  "bed-single": {
    w: 2000,
    d: 900,
    front: 600,
    side: 0,
    tall: false,
    center: false,
    source: "library",
    priority: 1,
  },
  sofa: {
    w: 2000,
    d: 900,
    front: 700,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 2,
  },
  "kitchen-counter": {
    w: 2400,
    d: 600,
    front: 1000,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 3,
  },
  wardrobe: {
    w: 1200,
    d: 600,
    front: 800,
    side: 0,
    tall: true,
    center: false,
    source: "library-depth",
    priority: 3,
  },
  desk: {
    w: 1200,
    d: 600,
    front: 800,
    side: 0,
    tall: false,
    center: false,
    source: "library-depth",
    priority: 4,
  },
  "dining-table": {
    w: 1200,
    d: 800,
    front: 750,
    side: 0,
    tall: false,
    center: true,
    source: "assumption",
    priority: 5,
  },
  "tv-stand": {
    w: 1400,
    d: 400,
    front: 600,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 6,
  },
  bookshelf: {
    w: 800,
    d: 350,
    front: 600,
    side: 0,
    tall: true,
    center: false,
    source: "assumption",
    priority: 6,
  },
  dresser: {
    w: 1000,
    d: 450,
    front: 700,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 6,
  },
  armchair: {
    w: 800,
    d: 850,
    front: 500,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 7,
  },
  custom: {
    w: 800,
    d: 600,
    front: 600,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 7,
  },
  nightstand: {
    w: 450,
    d: 400,
    front: 0,
    side: 0,
    tall: false,
    center: false,
    source: "assumption",
    priority: 9,
  },
};
