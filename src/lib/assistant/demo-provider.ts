import { ENTRIES, type CategoryId, type DimensionEntry } from "@/data/dimensions";
import {
  calculateArea,
  calculateVolume,
  formatNumber,
  parseMeasurement,
  toMeters,
  type LengthUnit,
} from "@/lib/calc";
import type { Lang, Localized } from "@/lib/i18n/dictionary";

import type { AssistantProvider, AssistantReply, AssistantRequest, ReplySource } from "./types";

/*
 * DEMO provider — no AI model. It answers only from the built-in reference library and
 * deterministic arithmetic, and says so. It never invents values or regulations.
 */

interface Topic {
  id: string;
  category: CategoryId;
  keywords: string[];
  title: Localized;
  considerations?: Localized[];
  clarify?: Localized[];
}

const TOPICS: Topic[] = [
  {
    id: "bedroom",
    category: "living",
    keywords: ["спальн", "жатын"],
    title: { ru: "Типичные размеры спальни", kz: "Жатын бөлменің типтік өлшемдері" },
    considerations: [
      {
        ru: "Оставьте проходы вокруг кровати 60–70 см",
        kz: "Төсек айналасында 60–70 см өткел қалдырыңыз",
      },
      {
        ru: "Предусмотрите шкаф глубиной около 60 см",
        kz: "Тереңдігі шамамен 60 см шкаф қарастырыңыз",
      },
      {
        ru: "Учтите расположение окна и двери относительно кровати",
        kz: "Терезе мен есіктің төсекке қатысты орнын ескеріңіз",
      },
    ],
    clarify: [
      {
        ru: "Спальня для одного человека или для двоих?",
        kz: "Жатын бөлме бір адамға ма, әлде екі адамға ма?",
      },
      {
        ru: "Нужны ли гардеробная или рабочее место?",
        kz: "Киім бөлмесі немесе жұмыс орны керек пе?",
      },
    ],
  },
  {
    id: "living",
    category: "living",
    keywords: ["гостин", "жилая комнат", "жилой комнат", "қонақ бөлме"],
    title: { ru: "Размеры гостиной", kz: "Қонақ бөлменің өлшемдері" },
    clarify: [
      { ru: "Сколько человек живёт в квартире?", kz: "Пәтерде неше адам тұрады?" },
      {
        ru: "Совмещена ли гостиная с кухней или столовой?",
        kz: "Қонақ бөлме ас үймен немесе асханамен біріктірілген бе?",
      },
    ],
  },
  {
    id: "ceiling",
    category: "living",
    keywords: ["потол", "төбе"],
    title: { ru: "Высота потолков", kz: "Төбе биіктігі" },
  },
  {
    id: "kitchen",
    category: "kitchen-bath",
    keywords: ["кухн", "столешниц", "ас үй", "асүй"],
    title: { ru: "Размеры кухни", kz: "Ас үйдің өлшемдері" },
    considerations: [
      {
        ru: "Проверьте рабочий треугольник: мойка — плита — холодильник",
        kz: "Жұмыс үшбұрышын тексеріңіз: жуғыш — плита — тоңазытқыш",
      },
      { ru: "Между рядами оставьте 100–120 см", kz: "Қатарлар арасында 100–120 см қалдырыңыз" },
    ],
    clarify: [
      {
        ru: "Какая планировка: линейная, угловая, П-образная или с островом?",
        kz: "Қандай жоспар: сызықтық, бұрыштық, П-тәрізді немесе аралды ма?",
      },
    ],
  },
  {
    id: "bathroom",
    category: "kitchen-bath",
    keywords: [
      "ванн",
      "санузел",
      "сан узел",
      "с/у",
      "туалет",
      "унитаз",
      "душ",
      "умывальн",
      "санитар",
      "санторап",
      "жуынатын",
      "дәретхана",
      "қолжуғыш",
    ],
    title: { ru: "Размеры санузла и сантехники", kz: "Санторап пен сантехника өлшемдері" },
    clarify: [
      {
        ru: "Санузел совмещённый или раздельный?",
        kz: "Санторап біріктірілген бе, әлде бөлек пе?",
      },
      {
        ru: "Нужна ли доступность для кресла-коляски?",
        kz: "Мүгедектер арбасы үшін қолжетімділік керек пе?",
      },
    ],
  },
  {
    id: "door",
    category: "doors-windows",
    keywords: ["двер", "есік", "есиг"],
    title: { ru: "Стандартные размеры дверей", kz: "Есіктердің стандартты өлшемдері" },
    considerations: [
      {
        ru: "Размер проёма в стене больше полотна — на коробку и монтажный зазор",
        kz: "Қабырғадағы ойық жармадан үлкен — қорап пен монтаждық саңылауға",
      },
      {
        ru: "Проверьте направление открывания и зону распашки",
        kz: "Ашылу бағыты мен ашылу аймағын тексеріңіз",
      },
    ],
    clarify: [
      {
        ru: "Какая дверь нужна: межкомнатная, входная или в санузел?",
        kz: "Қандай есік керек: бөлме аралық, кіреберіс немесе санторапқа ма?",
      },
      {
        ru: "Требуется ли доступность для маломобильных посетителей?",
        kz: "Мүмкіндігі шектеулі келушілер үшін қолжетімділік қажет пе?",
      },
    ],
  },
  {
    id: "window",
    category: "doors-windows",
    keywords: ["окн", "окон", "подокон", "терезе"],
    title: { ru: "Размеры окон", kz: "Терезе өлшемдері" },
  },
  {
    id: "stairs",
    category: "stairs-corridors",
    keywords: ["лестниц", "ступен", "марш", "поруч", "баспалдақ", "саты", "басқыш"],
    title: {
      ru: "Что учитывать при проектировании лестницы",
      kz: "Баспалдақты жобалағанда нені ескеру керек",
    },
    considerations: [
      {
        ru: "Проверьте удобство шага: 2h + b ≈ 60–64 см",
        kz: "Қадам ыңғайлылығын тексеріңіз: 2h + b ≈ 60–64 см",
      },
      {
        ru: "Все ступени марша делайте одинаковой высоты",
        kz: "Марштың барлық сатыларын бірдей биіктікте жасаңыз",
      },
      {
        ru: "Проверьте высоту прохода над лестницей и место для площадок",
        kz: "Баспалдақ үстіндегі өту биіктігін және алаңдарға орынды тексеріңіз",
      },
      {
        ru: "Для эвакуационных лестниц действуют отдельные нормы — их нужно сверить с документом",
        kz: "Эвакуациялық баспалдақтарға жеке нормалар қолданылады — оларды құжатпен салыстыру керек",
      },
    ],
    clarify: [
      {
        ru: "Лестница в жилом доме или в общественном здании?",
        kz: "Баспалдақ тұрғын үйде ме, әлде қоғамдық ғимаратта ма?",
      },
      { ru: "Какая высота этажа?", kz: "Қабат биіктігі қандай?" },
    ],
  },
  {
    id: "corridor",
    category: "stairs-corridors",
    keywords: ["коридор", "проход", "холл", "дәліз", "өткел"],
    title: { ru: "Ширина коридоров", kz: "Дәліздердің ені" },
    clarify: [
      {
        ru: "Коридор в квартире или в общественном здании?",
        kz: "Дәліз пәтерде ме, әлде қоғамдық ғимаратта ма?",
      },
    ],
  },
  {
    id: "furniture",
    category: "furniture",
    keywords: [
      "мебел",
      "кроват",
      "стол",
      "стул",
      "диван",
      "шкаф",
      "эргоном",
      "жиһаз",
      "төсек",
      "үстел",
      "орындық",
    ],
    title: { ru: "Размеры мебели и эргономика", kz: "Жиһаз өлшемдері және эргономика" },
  },
  {
    id: "public",
    category: "public",
    keywords: [
      "обществен",
      "школ",
      "класс",
      "офис",
      "зрительн",
      "қоғамдық",
      "мектеп",
      "сынып",
      "кеңсе",
    ],
    title: { ru: "Помещения общественных зданий", kz: "Қоғамдық ғимараттардың бөлмелері" },
    clarify: [
      {
        ru: "Какое назначение здания: школа, офис, зал?",
        kz: "Ғимараттың мақсаты қандай: мектеп, кеңсе, зал?",
      },
    ],
  },
  {
    id: "ramp",
    category: "public",
    keywords: [
      "пандус",
      "коляск",
      "маломобил",
      "доступн",
      "инвалид",
      "мгн",
      "арба",
      "мүгедек",
      "мүмкіндігі шектеулі",
      "қолжетім",
    ],
    title: { ru: "Доступная среда", kz: "Қолжетімді орта" },
  },
];

const AREA_WORDS = ["площад", "аудан", "квадрат"];
const VOLUME_WORDS = ["объем", "обьем", "көлем", "кубатур"];
const HOWTO_WORDS = ["рассчит", "посчит", "вычисл", "как найти", "есепте", "қалай табу"];
const REG_WORDS = [
  "норм",
  "снип",
  "сн рк",
  "сп рк",
  "закон",
  "обязат",
  "требован",
  "допуст",
  "регламент",
  "гост",
  "талап",
  "міндетті",
  "ереже",
  "қр қн",
  "қр еж",
];

const TEXT = {
  intro: {
    ru: "Справочные значения из встроенной библиотеки. Обратите внимание на статус каждого значения: рекомендации не являются обязательными требованиями.",
    kz: "Кірістірілген кітапханадағы анықтамалық мәндер. Әр мәннің мәртебесіне назар аударыңыз: ұсынымдар міндетті талаптар емес.",
  },
  normativeNotice: {
    ru: "Значения со статусом «Норма · требует проверки» не подтверждены документом в этой версии. Перед использованием сверьте их с действующей редакцией СН РК / СП РК.",
    kz: "«Норма · тексеруді қажет етеді» мәртебесіндегі мәндер бұл нұсқада құжатпен расталмаған. Қолданар алдында оларды ҚР ҚН / ҚР ЕЖ қолданыстағы редакциясымен салыстырыңыз.",
  },
  regulatoryNotice: {
    ru: "Вы спрашиваете о нормативных требованиях. Проверенная нормативная база пока не подключена, поэтому я не могу назвать документ и пункт как подтверждённые. Информация требует проверки.",
    kz: "Сіз нормативтік талаптар туралы сұрап отырсыз. Тексерілген нормативтік қор әлі қосылмаған, сондықтан құжат пен тармақты расталған деп атай алмаймын. Ақпарат тексеруді қажет етеді.",
  },
  fallbackTitle: {
    ru: "Во встроенном справочнике нет ответа на этот вопрос",
    kz: "Кірістірілген анықтамалықта бұл сұраққа жауап жоқ",
  },
  fallbackIntro: {
    ru: "AI-модель пока не подключена, а справочник не содержит данных по этому запросу. Я не буду придумывать ответ.",
    kz: "AI-модель әлі қосылмаған, ал анықтамалықта бұл сұрау бойынша деректер жоқ. Мен жауапты ойдан шығармаймын.",
  },
  fallbackClarify: [
    {
      ru: "Уточните тип помещения или элемента: спальня, кухня, санузел, дверь, окно, лестница, коридор",
      kz: "Бөлме немесе элемент түрін нақтылаңыз: жатын бөлме, ас үй, санторап, есік, терезе, баспалдақ, дәліз",
    },
    {
      ru: "Или укажите размеры для расчёта, например: «площадь 5 x 4» или «объём 5 x 4 x 2,7»",
      kz: "Немесе есептеу үшін өлшемдерді көрсетіңіз, мысалы: «аудан 5 x 4» немесе «көлем 5 x 4 x 2,7»",
    },
  ],
  howtoTitle: {
    ru: "Как рассчитать площадь и объём помещения",
    kz: "Бөлменің ауданы мен көлемін қалай есептеуге болады",
  },
  howtoSteps: [
    {
      ru: "Измерьте длину и ширину помещения в одних единицах — лучше в метрах",
      kz: "Бөлменің ұзындығы мен енін бірдей бірлікпен өлшеңіз — метрмен өлшеген дұрыс",
    },
    {
      ru: "Площадь прямоугольной комнаты: S = длина × ширина",
      kz: "Тікбұрышты бөлменің ауданы: S = ұзындық × ен",
    },
    {
      ru: "Комнату сложной формы разбейте на прямоугольники и сложите их площади",
      kz: "Күрделі пішінді бөлмені тіктөртбұрыштарға бөліп, аудандарын қосыңыз",
    },
    { ru: "Объём: V = длина × ширина × высота", kz: "Көлем: V = ұзындық × ен × биіктік" },
  ],
  howtoClarify: {
    ru: "Напишите длину и ширину (и высоту для объёма) — например, «площадь 5 x 4» — и я посчитаю.",
    kz: "Ұзындық пен енді (көлем үшін биіктікті де) жазыңыз — мысалы, «аудан 5 x 4» — мен есептеймін.",
  },
  calcTitle: { ru: "Расчёт помещения", kz: "Бөлмені есептеу" },
  calcIntro: {
    m: { ru: "Размеры приняты в метрах.", kz: "Өлшемдер метрмен алынды." },
    cm: {
      ru: "Размеры приняты в сантиметрах и переведены в метры.",
      kz: "Өлшемдер сантиметрмен алынып, метрге айналдырылды.",
    },
  },
  calcInvalid: {
    ru: "Размеры должны быть положительными числами не больше 10 000 м. Проверьте значения в вопросе.",
    kz: "Өлшемдер 10 000 м-ден аспайтын оң сандар болуы керек. Сұрақтағы мәндерді тексеріңіз.",
  },
  area: { ru: "Площадь", kz: "Аудан" },
  volume: { ru: "Объём", kz: "Көлем" },
  m: { ru: "м", kz: "м" },
};

export function normalize(text: string) {
  return text.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
}

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

export function matchTopics(text: string): Topic[] {
  const t = normalize(text);
  return TOPICS.map((topic) => ({
    topic,
    score: topic.keywords.filter((k) => t.includes(k)).length,
  }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((s) => s.topic);
}

function pick(lang: Lang, items?: Localized[]) {
  return items?.map((i) => i[lang]);
}

function sourcesFor(entries: DimensionEntry[], lang: Lang): ReplySource[] {
  const seen = new Set<string>();
  const out: ReplySource[] = [];
  for (const e of entries) {
    if (e.status !== "normative-check" || !e.source) continue;
    const doc = e.source[lang];
    if (seen.has(doc)) continue;
    seen.add(doc);
    out.push({ document: doc, verified: false });
  }
  return out;
}

function calculationReply(text: string, lang: Lang): AssistantReply | null {
  const t = normalize(text);
  const nums = t.match(/\d+(?:[.,]\d+)?/g) ?? [];
  const dimensionPattern = /\d\s*(?:м|m|см|cm)?\s*(?:x|×|х|\*|на|-?ке|-?ге)\s*\d/.test(t);
  const wantsArea = has(t, AREA_WORDS);
  const wantsVolume = has(t, VOLUME_WORDS);
  if (nums.length < 2 || !(wantsArea || wantsVolume || dimensionPattern)) return null;

  const unit: LengthUnit = /\d\s*(?:см|cm)\b/.test(t) ? "cm" : "m";
  const parsed = nums.slice(0, 3).map((n) => parseMeasurement(n, unit));
  const base: AssistantReply = {
    mode: "demo",
    lang,
    title: TEXT.calcTitle[lang],
    links: ["calculator"],
  };
  if (parsed.some((p) => !p.ok)) {
    return { ...base, notices: [{ tone: "caution", text: TEXT.calcInvalid[lang] }] };
  }
  const [l = 0, w = 0, h = 0] = parsed.map((p) => (p.ok ? p.value : 0));
  const fmtM = (v: number) => `${formatNumber(toMeters(v, unit))} м`;
  const area = calculateArea(l, w, unit);
  const results: NonNullable<AssistantReply["results"]> = [
    {
      label: TEXT.area[lang],
      value: `${formatNumber(area)} м²`,
      formula: `S = ${fmtM(l)} × ${fmtM(w)} = ${formatNumber(area)} м²`,
    },
  ];
  if (parsed.length >= 3 && (wantsVolume || !wantsArea)) {
    const volume = calculateVolume(l, w, h, unit);
    results.push({
      label: TEXT.volume[lang],
      value: `${formatNumber(volume)} м³`,
      formula: `V = ${fmtM(l)} × ${fmtM(w)} × ${fmtM(h)} = ${formatNumber(volume)} м³`,
    });
  }
  return { ...base, intro: TEXT.calcIntro[unit][lang], results };
}

/** Pure, synchronous core of the demo assistant (exported for tests). */
export function buildDemoReply(question: string, lang: Lang): AssistantReply {
  const calc = calculationReply(question, lang);
  if (calc) return calc;

  const t = normalize(question);
  const regulatory = has(t, REG_WORDS);
  const topics = matchTopics(question);

  if (topics.length === 0 && (has(t, AREA_WORDS) || has(t, VOLUME_WORDS) || has(t, HOWTO_WORDS))) {
    return {
      mode: "demo",
      lang,
      title: TEXT.howtoTitle[lang],
      steps: pick(lang, TEXT.howtoSteps),
      clarify: [TEXT.howtoClarify[lang]],
      links: ["calculator"],
    };
  }

  if (topics.length === 0) {
    return {
      mode: "demo",
      lang,
      title: TEXT.fallbackTitle[lang],
      intro: TEXT.fallbackIntro[lang],
      clarify: pick(lang, TEXT.fallbackClarify),
      notices: regulatory ? [{ tone: "caution", text: TEXT.regulatoryNotice[lang] }] : undefined,
      links: ["library"],
    };
  }

  const ids = new Set(topics.map((tp) => tp.id));
  const entries = ENTRIES.filter((e) => e.topics.some((tp) => ids.has(tp))).slice(0, 8);
  const notices: NonNullable<AssistantReply["notices"]> = [];
  if (regulatory) notices.push({ tone: "caution", text: TEXT.regulatoryNotice[lang] });
  if (entries.some((e) => e.status === "normative-check")) {
    notices.push({ tone: "caution", text: TEXT.normativeNotice[lang] });
  }
  const primary = topics[0]!;

  return {
    mode: "demo",
    lang,
    title: primary.title[lang],
    intro: TEXT.intro[lang],
    entries,
    considerations: topics.flatMap((tp) => pick(lang, tp.considerations) ?? []),
    clarify: topics.flatMap((tp) => pick(lang, tp.clarify) ?? []).slice(0, 3),
    sources: sourcesFor(entries, lang),
    notices,
    links: ["library"],
    libraryCategory: primary.category,
  };
}

export const demoProvider: AssistantProvider = {
  id: "plotwise-demo",
  mode: "demo",
  async respond({ messages, lang }: AssistantRequest) {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const question = lastUser && lastUser.role === "user" ? lastUser.text : "";
    // Short pause so the "searching the library" state is visible; no model is called.
    await new Promise((r) => setTimeout(r, 450));
    return buildDemoReply(question, lang);
  },
};
