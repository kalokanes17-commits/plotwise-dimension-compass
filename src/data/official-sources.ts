/** Official catalogues: entry points for searching documents, never a direct link to a cited document. */
export const OFFICIAL_RESOURCES = [
  { id: "kazstandard", url: "https://new-shop.ksm.kz/egfntd/ntdgo/kds/" },
  { id: "adilet", url: "https://adilet.zan.kz/kaz" },
  { id: "orders", url: "https://www.gov.kz/org/kds/documents/1?type=_2" },
] as const;

interface OfficialDocument {
  code: string;
  url: string;
  /** Page count of the standalone official PDF. */
  pages: number;
  /** First page of every copy of this document inside the uploaded collection. */
  copies: number[];
}

/**
 * Official PDFs whose page text was compared page by page with the uploaded collection:
 * official page = collection page − first page of the copy + 1.
 */
export const OFFICIAL_DOCUMENTS: OfficialDocument[] = [
  {
    code: "СН РК 3.02-01-2023",
    url: "https://new-shop.ksm.kz/media/egfntd/ntdgo/%D0%A1%D0%9D_%D0%A0%D0%9A_3.02-01-2023_2.pdf",
    pages: 37,
    copies: [452, 5939],
  },
  {
    code: "СП РК 3.02-102-2014",
    url: "https://new-shop.ksm.kz/media/egfntd/ntdgo/SP_RK_3.02-102-2014.pdf",
    pages: 134,
    copies: [2357, 5099],
  },
];

/** Direct official link for a collection page, or undefined when no official PDF is confirmed. */
export function officialLink(code: string, collectionPage: number): { url: string; page: number } | undefined {
  const doc = OFFICIAL_DOCUMENTS.find((d) => d.code === code);
  const start = doc?.copies.find((first) => collectionPage >= first && collectionPage < first + doc.pages);
  if (!doc || start === undefined) return undefined;
  const page = collectionPage - start + 1;
  return { url: `${doc.url}#page=${page}`, page };
}

export function isOfficialUrl(url: string): boolean {
  const base = url.split("#")[0];
  return OFFICIAL_DOCUMENTS.some((d) => d.url === base);
}
