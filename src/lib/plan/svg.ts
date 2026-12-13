import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { band } from "./layout";
import type { FloorPlan, PlacedItem, Rect, Wall } from "./types";

// Literal brand colours: the downloaded file must render without the app's stylesheet.
const NAVY = "#172D45",
  BLUE = "#4B83B7",
  LIGHT = "#DCEAF5",
  GRAY = "#F2F5F8",
  WHITE = "#FFFFFF";
const T = 120;
const PAD = 750;

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
  );
const rect = (r: Rect, attrs: string) =>
  `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" ${attrs}/>`;
const inWall = (wall: Wall, o: number, len: number, W: number, D: number): Rect =>
  band(wall, o, len, -T, 0, W, D);

export function itemLabel(
  item: { kind: PlacedItem["kind"]; label?: string | undefined },
  lang: Lang,
): string {
  return item.label || dictionaries[lang].plan.kinds[item.kind];
}

function furniture(item: PlacedItem, W: number, D: number): string {
  const { rect: r, wall, offsetMm: o, widthMm: w, depthMm: d } = item;
  const local = (u: number, len: number, from: number, to: number) =>
    wall ? band(wall, o + u, len, from, to, W, D) : r;
  const thin = `fill="none" stroke="${NAVY}" stroke-width="14" stroke-opacity="0.55"`;
  let extra = "";
  if (wall && item.kind === "bed-double")
    extra =
      rect(
        local(120, w / 2 - 180, 100, 480),
        `rx="50" fill="${WHITE}" stroke="${NAVY}" stroke-width="14"`,
      ) +
      rect(
        local(w / 2 + 60, w / 2 - 180, 100, 480),
        `rx="50" fill="${WHITE}" stroke="${NAVY}" stroke-width="14"`,
      );
  if (wall && item.kind === "bed-single")
    extra = rect(
      local(100, 420, 120, d - 120),
      `rx="50" fill="${WHITE}" stroke="${NAVY}" stroke-width="14"`,
    );
  if (wall && item.kind === "desk") {
    const c = local(w / 2 - 230, 460, d + 90, d + 550);
    extra = rect(c, `rx="120" fill="${WHITE}" stroke="${NAVY}" stroke-width="18"`);
  }
  if (wall && item.kind === "sofa")
    extra =
      rect(local(0, w, 0, 220), thin) +
      rect(local(0, 180, 220, d), thin) +
      rect(local(w - 180, 180, 220, d), thin);
  if (item.kind === "wardrobe" || item.kind === "bookshelf")
    extra = `<path d="M${r.x} ${r.y}L${r.x + r.w} ${r.y + r.h}M${r.x + r.w} ${r.y}L${r.x} ${r.y + r.h}" ${thin}/>`;
  if (item.kind === "dining-table")
    extra = rect({ x: r.x + 90, y: r.y + 90, w: r.w - 180, h: r.h - 180 }, thin);
  const cx = r.x + r.w / 2,
    cy = r.y + r.h / 2;
  return `<g>${rect(r, `rx="30" fill="${LIGHT}" stroke="${NAVY}" stroke-width="22"`)}${extra}<circle cx="${cx}" cy="${cy}" r="150" fill="${NAVY}"/><text x="${cx}" y="${cy + 62}" text-anchor="middle" font-size="180" font-weight="600" fill="${WHITE}">${item.n}</text></g>`;
}

function door(plan: FloorPlan): string {
  const { widthMm: W, depthMm: D } = plan.room;
  const { wall, offsetMm: o, widthMm: w, hinge } = plan.door;
  const along = hinge === "start" ? o : o + w,
    other = hinge === "start" ? o + w : o;
  const point = (a: number, into: number): [number, number] =>
    wall === "top"
      ? [a, into]
      : wall === "bottom"
        ? [a, D - into]
        : wall === "left"
          ? [into, a]
          : [W - into, a];
  const [hx, hy] = point(along, 0),
    [jx, jy] = point(other, 0),
    [lx, ly] = point(along, w);
  const sweep = (lx - hx) * (jy - hy) - (ly - hy) * (jx - hx) > 0 ? 1 : 0;
  return (
    rect(inWall(wall, o, w, W, D), `fill="${WHITE}"`) +
    `<path d="M${lx} ${ly}A${w} ${w} 0 0 ${sweep} ${jx} ${jy}" fill="none" stroke="${BLUE}" stroke-width="16" stroke-dasharray="60 50"/>` +
    `<path d="M${hx} ${hy}L${lx} ${ly}" stroke="${NAVY}" stroke-width="36" stroke-linecap="round"/>`
  );
}

function windowMark(plan: FloorPlan): string {
  const { widthMm: W, depthMm: D } = plan.room;
  const r = inWall(plan.window.wall, plan.window.offsetMm, plan.window.widthMm, W, D);
  const horizontal = plan.window.wall === "top" || plan.window.wall === "bottom";
  const line = horizontal
    ? `M${r.x} ${r.y + T / 2}H${r.x + r.w}`
    : `M${r.x + T / 2} ${r.y}V${r.y + r.h}`;
  return (
    rect(r, `fill="${LIGHT}" stroke="${BLUE}" stroke-width="16"`) +
    `<path d="${line}" stroke="${BLUE}" stroke-width="16"/>`
  );
}

/** One SVG for the chat, the zoom dialog and the download; 1 unit = 1 mm, so proportions are exact. */
export function floorPlanSvg(
  plan: FloorPlan,
  lang: Lang,
  options: { legend?: boolean; standalone?: boolean } = {},
): string {
  const t = dictionaries[lang];
  const { widthMm: W, depthMm: D } = plan.room;
  const mm = t.units.mm;
  const lines = options.legend
    ? [
        t.plan.title,
        `${plan.spec.roomLabel ? `${plan.spec.roomLabel.slice(0, 48)} · ` : `${t.plan.room}: `}${W} × ${D} ${mm}`,
        ...plan.items.map(
          (i) => `${i.n} — ${itemLabel(i, lang)}, ${i.widthMm} × ${i.depthMm} ${mm}`,
        ),
        t.plan.disclaimerShort,
      ]
    : [];
  const vbW = Math.max(W + 2 * PAD, options.legend ? 6400 : 0);
  const legendH = lines.length ? lines.length * 300 + 250 : 0;
  const vbH = D + 2 * PAD + legendH;
  const x0 = -(vbW - W) / 2;
  const dim = `stroke="${BLUE}" stroke-width="12"`;
  const text = `font-size="190" fill="${NAVY}"`;
  const size = options.standalone
    ? ` width="${Math.round(vbW / 6)}" height="${Math.round(vbH / 6)}"`
    : ` width="100%"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${-PAD} ${vbW} ${vbH}"${size} role="img" aria-label="${esc(t.plan.title)}" font-family="Inter, Arial, sans-serif">` +
    rect({ x: x0, y: -PAD, w: vbW, h: vbH }, `fill="${WHITE}"`) +
    rect({ x: -T, y: -T, w: W + 2 * T, h: D + 2 * T }, `fill="${NAVY}"`) +
    rect({ x: 0, y: 0, w: W, h: D }, `fill="${GRAY}"`) +
    windowMark(plan) +
    door(plan) +
    plan.items.map((i) => furniture(i, W, D)).join("") +
    `<path d="M0 ${-430}H${W}M0 ${-500}V${-360}M${W} ${-500}V${-360}" ${dim}/><text x="${W / 2}" y="${-490}" text-anchor="middle" ${text}>${W} ${mm}</text>` +
    `<path d="M${-430} 0V${D}M${-500} 0H${-360}M${-500} ${D}H${-360}" ${dim}/><text transform="translate(${-490} ${D / 2}) rotate(-90)" text-anchor="middle" ${text}>${D} ${mm}</text>` +
    lines
      .map(
        (line, i) =>
          `<text x="${x0 + 300}" y="${D + PAD + 200 + i * 300}" font-size="${i === 0 ? 210 : 180}" font-weight="${i === 0 ? 600 : 400}" fill="${NAVY}">${esc(line)}</text>`,
      )
      .join("") +
    `</svg>`
  );
}
