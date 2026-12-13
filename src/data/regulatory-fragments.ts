import { ENTRIES } from "./dimensions";
import type { NormRef } from "./dimensions";

/** Verbatim Russian text checked against the supplied official PDF, not AI extraction. */
export interface RegulatoryFragment {
  id: string;
  norm: NormRef;
  text: string;
  pdfPage: number;
  status: "verified" | "unverified" | "extracted";
  /** Confirmed official PDF and the page converted to its own numbering. */
  official?: { url: string; page: number };
  country: "KZ";
}

const exactText: Record<string, { text: string; pdfPage: number }> = {
  "6.2.4": { text: "Квартиры в зданиях жилых многоквартирных проектируются с учетом функционального зонирования помещений.", pdfPage: 29 },
  "6.2.7": { text: "Площадь общей комнаты (гостиной) определяется с учетом расстановки минимального набора мебели и устройства проходов.", pdfPage: 29 },
  "6.2.11": { text: "Каждое жилое помещение проектируется, по меньшей мере, с одним окном, обращенным непосредственно к улице или во двор.", pdfPage: 30 },
};

export const REGULATORY_FRAGMENTS: RegulatoryFragment[] = ENTRIES.flatMap((entry) => {
  const norm = entry.norm;
  const exact = norm ? exactText[norm.clause] : undefined;
  if (entry.status !== "verified" || !norm || !exact) return [];
  return [{ id: entry.id, norm, ...exact, status: "verified" as const, country: "KZ" as const }];
});

const base = REGULATORY_FRAGMENTS[0]?.norm;
if (base) {
  const scopeClauses = [
    ["1.1", "Настоящие строительные нормы устанавливают требования на проектирование и строительство вновь строящихся и реконструируемых зданий жилых многоквартирных высотой до 75 метров включительно, общежитий квартирного типа, а также жилых помещений, долговременного проживания, входящих в состав помещений зданий другого функционального назначения."],
    ["1.2", "В случае изменения функционального назначения здания или его частей в процессе эксплуатации, реконструкции, устройстве в зданиях жилых многоквартирных встроенных, встроенно-пристроенных учреждений и предприятий соблюдаются требования нормативных документов, соответствующих их назначению, не противоречащих данным строительным нормам."],
    ["1.3", "Настоящие строительные нормы не распространяются на проектирование: 1) государственного социального жилища; 2) жилых одноквартирных домов, в том числе блокированных; 3) мобильных (инвентарных) зданий для нужд строительства согласно ГОСТ 22853, ГОСТ 25957; 4) модернизации жилых домов периода индустриального домостроения, осуществляемых по специальным программам-заданиям."],
  ];
  for (const [clause, text] of scopeClauses) {
    if (!clause || !text) continue;
    REGULATORY_FRAGMENTS.push({ id: `sn-2023-${clause.replaceAll(".", "-")}`, norm: { ...base, clause, page: { ru: "PDF с. 21, печ. с. 1", kz: "PDF 21-б., баспа 1-б." } }, text, pdfPage: 21, status: "verified", country: "KZ" });
  }
}

/** Exact clause and term search over checked fragments; no semantic/vector-search claim. */
export function searchRegulatoryFragments(question: string): RegulatoryFragment[] {
  const q = question.toLowerCase();
  const clauses: string[] = q.match(/\b\d+\.\d+(?:\.\d+)?\b/g) ?? [];
  if (clauses.length) return REGULATORY_FRAGMENTS.filter((f) => f.status === "verified" && clauses.includes(f.norm.clause));
  return REGULATORY_FRAGMENTS.filter((f) => f.status === "verified" && (
    (f.norm.clause === "6.2.4" && /зонир|аймақ|функционал/.test(q)) ||
    (f.norm.clause === "6.2.7" && /гостин|қонақ|общей комнат|ортақ бөлме/.test(q)) ||
    (f.norm.clause === "6.2.11" && /окн|окон|терез/.test(q)) ||
    (/^1\./.test(f.norm.clause) && /област|примен|қолдан|исключ|тарал|75\s*(м|метр)/.test(q))
  ));
}