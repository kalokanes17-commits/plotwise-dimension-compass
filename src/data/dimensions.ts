import type { Localized } from "@/lib/i18n/dictionary";

/**
 * Reference status of a value.
 * - verified: confirmed by a specific document and clause (none in this version — awaiting the verified knowledge base)
 * - normative-check: regulatory in nature, but the document/clause has NOT been verified
 * - typical: common design practice / recommendation, not a legal requirement
 * - illustrative: example to explain a concept, not for design decisions
 */
export type RefStatus = "verified" | "normative-check" | "typical" | "illustrative";
export const STATUSES: RefStatus[] = ["verified", "normative-check", "typical", "illustrative"];

export type CategoryId =
  | "bedrooms"
  | "living-rooms"
  | "kitchens"
  | "bathrooms"
  | "doors"
  | "windows"
  | "stairs"
  | "corridors"
  | "furniture"
  | "public";

/**
 * Library groups: A = regulatory (verified or still needing verification),
 * B = recommended dimensions, C = illustrative examples.
 */
export type EntryGroup = "A" | "B" | "C";
export function groupOf(status: RefStatus): EntryGroup {
  if (status === "verified" || status === "normative-check") return "A";
  return status === "typical" ? "B" : "C";
}

export type Unit = "m" | "cm" | "m2" | "ratio";

export interface Category {
  id: CategoryId;
  name: Localized;
  description: Localized;
}

export interface DimensionEntry {
  id: string;
  category: CategoryId;
  name: Localized;
  value: string;
  unit: Unit;
  note: Localized;
  status: RefStatus;
  /** Source document; for unverified items this states that the clause must be checked. */
  source?: Localized;
  /** Demo-assistant topics this entry answers. */
  topics: string[];
}

export const CATEGORIES: Category[] = [
  {
    id: "bedrooms",
    name: { ru: "Спальни", kz: "Жатын бөлмелер" },
    description: { ru: "Площади и ширина спален", kz: "Жатын бөлмелердің ауданы мен ені" },
  },
  {
    id: "living-rooms",
    name: { ru: "Гостиные", kz: "Қонақ бөлмелер" },
    description: { ru: "Гостиные и высота жилых помещений", kz: "Қонақ бөлмелер және тұрғын бөлмелер биіктігі" },
  },
  {
    id: "kitchens",
    name: { ru: "Кухни", kz: "Ас үйлер" },
    description: { ru: "Рабочие зоны, оборудование и проходы", kz: "Жұмыс аймақтары, жабдықтар және өткелдер" },
  },
  {
    id: "bathrooms",
    name: { ru: "Санузлы", kz: "Санторап бөлмелері" },
    description: { ru: "Сантехника и свободные зоны", kz: "Сантехника және бос аймақтар" },
  },
  {
    id: "doors",
    name: { ru: "Двери", kz: "Есіктер" },
    description: { ru: "Полотна и проёмы", kz: "Жармалар мен ойықтар" },
  },
  {
    id: "windows",
    name: { ru: "Окна", kz: "Терезелер" },
    description: { ru: "Подоконники и естественное освещение", kz: "Терезе алды және табиғи жарықтандыру" },
  },
  {
    id: "stairs",
    name: { ru: "Лестницы", kz: "Баспалдақтар" },
    description: { ru: "Ступени, марши и поручни", kz: "Сатылар, марштар және тұтқалар" },
  },
  {
    id: "corridors",
    name: { ru: "Коридоры", kz: "Дәліздер" },
    description: { ru: "Ширина проходов", kz: "Өткелдер ені" },
  },
  {
    id: "furniture",
    name: { ru: "Мебель и эргономика", kz: "Жиһаз және эргономика" },
    description: { ru: "Размеры мебели и зоны использования", kz: "Жиһаз өлшемдері және пайдалану аймақтары" },
  },
  {
    id: "public",
    name: { ru: "Общественные пространства", kz: "Қоғамдық кеңістіктер" },
    description: { ru: "Доступность, учебные и офисные помещения", kz: "Қолжетімділік, оқу және кеңсе бөлмелері" },
  },
];

const SRC_RESIDENTIAL: Localized = {
  ru: "Нормы на жилые здания (СН РК / СП РК) — документ и пункт требуют проверки",
  kz: "Тұрғын ғимараттарға арналған нормалар (ҚР ҚН / ҚР ЕЖ) — құжат пен тармақ тексеруді қажет етеді",
};
const SRC_ACCESS: Localized = {
  ru: "Нормы доступности для маломобильных групп населения — документ и пункт требуют проверки",
  kz: "Халықтың мүмкіндігі шектеулі топтарына арналған қолжетімділік нормалары — құжат пен тармақ тексеруді қажет етеді",
};
const SRC_FIRE: Localized = {
  ru: "Нормы пожарной безопасности (эвакуационные пути) — документ и пункт требуют проверки",
  kz: "Өрт қауіпсіздігі нормалары (эвакуациялық жолдар) — құжат пен тармақ тексеруді қажет етеді",
};
const SRC_STAIRS: Localized = {
  ru: "Нормы на лестницы и ограждения — документ и пункт требуют проверки",
  kz: "Баспалдақтар мен қоршауларға арналған нормалар — құжат пен тармақ тексеруді қажет етеді",
};
const SRC_SCHOOL: Localized = {
  ru: "Нормы на здания общеобразовательных организаций — документ и пункт требуют проверки",
  kz: "Жалпы білім беру ұйымдарының ғимараттарына арналған нормалар — құжат пен тармақ тексеруді қажет етеді",
};
const SRC_LIGHT: Localized = {
  ru: "Нормы естественного освещения — документ и пункт требуют проверки",
  kz: "Табиғи жарықтандыру нормалары — құжат пен тармақ тексеруді қажет етеді",
};
const SRC_PRACTICE: Localized = {
  ru: "Типовая практика проектирования (справочные пособия)",
  kz: "Типтік жобалау тәжірибесі (анықтамалық құралдар)",
};
const SRC_EXAMPLE: Localized = {
  ru: "Учебный пример PlotWise",
  kz: "PlotWise оқу мысалы",
};

export const ENTRIES: DimensionEntry[] = [
  // Bedrooms & living rooms
  {
    id: "bedroom-double",
    category: "bedrooms",
    name: { ru: "Спальня на двоих — площадь", kz: "Екі адамдық жатын бөлме — аудан" },
    value: "12–16",
    unit: "m2",
    note: {
      ru: "Комфортно размещаются двуспальная кровать, шкаф и проходы.",
      kz: "Екі адамдық төсек, шкаф және өткелдер ыңғайлы орналасады.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["bedroom"],
  },
  {
    id: "bedroom-single",
    category: "bedrooms",
    name: { ru: "Спальня на одного — площадь", kz: "Бір адамдық жатын бөлме — аудан" },
    value: "8–10",
    unit: "m2",
    note: {
      ru: "Достаточно для односпальной кровати, шкафа и рабочего стола.",
      kz: "Бір адамдық төсекке, шкафқа және жұмыс үстеліне жеткілікті.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["bedroom"],
  },
  {
    id: "bedroom-width",
    category: "bedrooms",
    name: { ru: "Ширина спальни", kz: "Жатын бөлменің ені" },
    value: "2,8–3,6",
    unit: "m",
    note: {
      ru: "Позволяет поставить кровать и оставить проходы с обеих сторон.",
      kz: "Төсекті қойып, екі жағынан өткел қалдыруға мүмкіндік береді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["bedroom"],
  },
  {
    id: "living-area",
    category: "living-rooms",
    name: { ru: "Гостиная — площадь", kz: "Қонақ бөлме — аудан" },
    value: "16–25",
    unit: "m2",
    note: {
      ru: "Типовой диапазон для квартир; зависит от числа жильцов и функций комнаты.",
      kz: "Пәтерлер үшін типтік ауқым; тұрғындар саны мен бөлме функцияларына байланысты.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["living"],
  },
  {
    id: "ceiling-height",
    category: "living-rooms",
    name: { ru: "Высота потолка жилых комнат", kz: "Тұрғын бөлмелердің төбе биіктігі" },
    value: "2,5–2,7",
    unit: "m",
    note: {
      ru: "Минимум зависит от климатического района и документа — сверьте с действующими нормами.",
      kz: "Ең төменгі мән климаттық аудан мен құжатқа байланысты — қолданыстағы нормалармен салыстырыңыз.",
    },
    status: "normative-check",
    source: SRC_RESIDENTIAL,
    topics: ["ceiling", "bedroom", "living"],
  },
  {
    id: "tv-distance",
    category: "living-rooms",
    name: { ru: "Расстояние от дивана до ТВ", kz: "Диваннан теледидарға дейінгі қашықтық" },
    value: "2,0–3,0",
    unit: "m",
    note: {
      ru: "Пример для экрана 50–65″; на практике зависит от диагонали.",
      kz: "50–65″ экранға арналған мысал; іс жүзінде диагональға байланысты.",
    },
    status: "illustrative",
    source: SRC_EXAMPLE,
    topics: ["living"],
  },
  // Kitchens & bathrooms
  {
    id: "counter-height",
    category: "kitchens",
    name: { ru: "Высота рабочей столешницы", kz: "Жұмыс үстелі бетінің биіктігі" },
    value: "85–90",
    unit: "cm",
    note: {
      ru: "Подбирается под рост пользователя; 90 см удобнее при росте выше 170 см.",
      kz: "Пайдаланушының бойына қарай таңдалады; бойы 170 см-ден жоғары болса, 90 см ыңғайлы.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["kitchen"],
  },
  {
    id: "counter-depth",
    category: "kitchens",
    name: { ru: "Глубина столешницы", kz: "Үстел бетінің тереңдігі" },
    value: "60",
    unit: "cm",
    note: {
      ru: "Стандарт под встраиваемую технику и мойку.",
      kz: "Кірістірілген техника мен жуғышқа арналған стандарт.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["kitchen"],
  },
  {
    id: "kitchen-aisle",
    category: "kitchens",
    name: { ru: "Проход между рядами кухни", kz: "Ас үй қатарлары арасындағы өткел" },
    value: "100–120",
    unit: "cm",
    note: {
      ru: "Позволяет открыть дверцы и разойтись двум людям.",
      kz: "Есікшелерді ашуға және екі адамның сыйысуына мүмкіндік береді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["kitchen"],
  },
  {
    id: "work-triangle",
    category: "kitchens",
    name: {
      ru: "Сумма сторон рабочего треугольника",
      kz: "Жұмыс үшбұрышы қабырғаларының қосындысы",
    },
    value: "4–7",
    unit: "m",
    note: {
      ru: "Мойка — плита — холодильник. Слишком большой треугольник утомляет при готовке.",
      kz: "Жуғыш — плита — тоңазытқыш. Тым үлкен үшбұрыш ас әзірлегенде шаршатады.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["kitchen"],
  },
  {
    id: "kitchen-area",
    category: "kitchens",
    name: { ru: "Площадь кухни в квартире", kz: "Пәтердегі ас үй ауданы" },
    value: "8–12",
    unit: "m2",
    note: {
      ru: "Типовой диапазон. Минимальную площадь по нормам проверяйте в документе.",
      kz: "Типтік ауқым. Нормалар бойынша ең аз ауданды құжаттан тексеріңіз.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["kitchen"],
  },
  {
    id: "wc-front",
    category: "bathrooms",
    name: { ru: "Свободная зона перед унитазом", kz: "Унитаз алдындағы бос аймақ" },
    value: "≥ 60",
    unit: "cm",
    note: {
      ru: "Обеспечивает удобный подход и использование.",
      kz: "Ыңғайлы жақындауды және пайдалануды қамтамасыз етеді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["bathroom"],
  },
  {
    id: "basin-height",
    category: "bathrooms",
    name: { ru: "Высота умывальника", kz: "Қолжуғыштың биіктігі" },
    value: "80–85",
    unit: "cm",
    note: {
      ru: "Измеряется от пола до верхнего края чаши.",
      kz: "Еденнен ыдыстың жоғарғы шетіне дейін өлшенеді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["bathroom"],
  },
  {
    id: "shower-tray",
    category: "bathrooms",
    name: { ru: "Душевой поддон", kz: "Душ табаны" },
    value: "80×80 – 90×90",
    unit: "cm",
    note: {
      ru: "Размер 90×90 см заметно удобнее в использовании.",
      kz: "90×90 см өлшемі пайдалануға едәуір ыңғайлы.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["bathroom"],
  },
  {
    id: "bath-combined",
    category: "bathrooms",
    name: { ru: "Совмещённый санузел — площадь", kz: "Біріктірілген санторап — аудан" },
    value: "3,5–5",
    unit: "m2",
    note: {
      ru: "Пример для ванны 170 см, умывальника и унитаза.",
      kz: "170 см ванна, қолжуғыш және унитаз үшін мысал.",
    },
    status: "illustrative",
    source: SRC_EXAMPLE,
    topics: ["bathroom"],
  },
  // Doors & windows
  {
    id: "door-interior",
    category: "doors",
    name: { ru: "Межкомнатная дверь — ширина полотна", kz: "Бөлме аралық есік — жарма ені" },
    value: "70–80",
    unit: "cm",
    note: {
      ru: "80 см — удобный стандарт для жилых комнат.",
      kz: "80 см — тұрғын бөлмелер үшін ыңғайлы стандарт.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["door"],
  },
  {
    id: "door-bath",
    category: "doors",
    name: { ru: "Дверь в санузел — ширина полотна", kz: "Санторап есігі — жарма ені" },
    value: "60–70",
    unit: "cm",
    note: {
      ru: "Часто применяемая ширина для санитарных помещений квартир.",
      kz: "Пәтерлердің санитарлық бөлмелері үшін жиі қолданылатын ен.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["door", "bathroom"],
  },
  {
    id: "door-entrance",
    category: "doors",
    name: {
      ru: "Входная дверь в квартиру — ширина полотна",
      kz: "Пәтердің кіреберіс есігі — жарма ені",
    },
    value: "90",
    unit: "cm",
    note: {
      ru: "Облегчает пронос мебели и проезд с коляской.",
      kz: "Жиһазды кіргізуді және арбамен өтуді жеңілдетеді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["door"],
  },
  {
    id: "door-height",
    category: "doors",
    name: { ru: "Высота дверного полотна", kz: "Есік жармасының биіктігі" },
    value: "200–210",
    unit: "cm",
    note: {
      ru: "Наиболее распространённые высоты стандартных полотен.",
      kz: "Стандартты жармалардың ең көп таралған биіктіктері.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["door"],
  },
  {
    id: "door-accessible",
    category: "doors",
    name: {
      ru: "Ширина проёма для маломобильных посетителей",
      kz: "Мүмкіндігі шектеулі адамдарға арналған ойық ені",
    },
    value: "≥ 90",
    unit: "cm",
    note: {
      ru: "Значение для доступной среды; редакцию и пункт документа нужно проверить.",
      kz: "Қолжетімді орта үшін мән; құжаттың редакциясы мен тармағын тексеру керек.",
    },
    status: "normative-check",
    source: SRC_ACCESS,
    topics: ["door", "public"],
  },
  {
    id: "sill-height",
    category: "windows",
    name: { ru: "Высота подоконника", kz: "Терезе алдының биіктігі" },
    value: "80–90",
    unit: "cm",
    note: {
      ru: "Типовая высота в жилых комнатах; при низком подоконнике предусматривают ограждение.",
      kz: "Тұрғын бөлмелердегі типтік биіктік; терезе алды төмен болса, қоршау қарастырылады.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["window"],
  },
  {
    id: "window-ratio",
    category: "windows",
    name: { ru: "Площадь окон к площади пола", kz: "Терезе ауданының еден ауданына қатынасы" },
    value: "≈ 1:8",
    unit: "ratio",
    note: {
      ru: "Распространённый ориентир для естественного освещения; требования зависят от документа.",
      kz: "Табиғи жарықтандыру үшін кең таралған бағдар; талаптар құжатқа байланысты.",
    },
    status: "normative-check",
    source: SRC_LIGHT,
    topics: ["window"],
  },
  {
    id: "window-head",
    category: "windows",
    name: { ru: "Верх окна от уровня пола", kz: "Терезенің жоғарғы шеті еденнен" },
    value: "2,1–2,3",
    unit: "m",
    note: {
      ru: "Пример для комнаты высотой 2,7 м; чем выше окно, тем глубже проникает свет.",
      kz: "Биіктігі 2,7 м бөлмеге арналған мысал; терезе неғұрлым биік болса, жарық соғұрлым терең түседі.",
    },
    status: "illustrative",
    source: SRC_EXAMPLE,
    topics: ["window"],
  },
  // Stairs & corridors
  {
    id: "riser",
    category: "stairs",
    name: { ru: "Высота ступени (подступенок)", kz: "Саты биіктігі" },
    value: "15–18",
    unit: "cm",
    note: {
      ru: "Для общественных зданий обычно принимают меньшие значения — проверьте нормы.",
      kz: "Қоғамдық ғимараттар үшін әдетте кішірек мәндер қабылданады — нормаларды тексеріңіз.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["stairs"],
  },
  {
    id: "tread",
    category: "stairs",
    name: { ru: "Глубина проступи", kz: "Басқыш тереңдігі" },
    value: "28–30",
    unit: "cm",
    note: {
      ru: "Глубина, на которую ставится стопа.",
      kz: "Табан қойылатын тереңдік.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["stairs"],
  },
  {
    id: "step-formula",
    category: "stairs",
    name: { ru: "Формула удобного шага 2h + b", kz: "Ыңғайлы қадам формуласы 2h + b" },
    value: "60–64",
    unit: "cm",
    note: {
      ru: "h — высота ступени, b — проступь. Пример: 2 × 17 + 28 = 62 см.",
      kz: "h — саты биіктігі, b — басқыш. Мысал: 2 × 17 + 28 = 62 см.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["stairs"],
  },
  {
    id: "stair-width",
    category: "stairs",
    name: {
      ru: "Ширина марша внутриквартирной лестницы",
      kz: "Пәтерішілік баспалдақ маршының ені",
    },
    value: "90–100",
    unit: "cm",
    note: {
      ru: "Для эвакуационных лестниц действуют отдельные требования.",
      kz: "Эвакуациялық баспалдақтарға жеке талаптар қолданылады.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["stairs"],
  },
  {
    id: "handrail",
    category: "stairs",
    name: { ru: "Высота поручня лестницы", kz: "Баспалдақ тұтқасының биіктігі" },
    value: "90",
    unit: "cm",
    note: {
      ru: "Часто встречающееся нормативное значение; конкретный пункт нужно подтвердить.",
      kz: "Жиі кездесетін нормативтік мән; нақты тармақты растау керек.",
    },
    status: "normative-check",
    source: SRC_STAIRS,
    topics: ["stairs"],
  },
  {
    id: "headroom",
    category: "stairs",
    name: { ru: "Высота прохода над лестницей", kz: "Баспалдақ үстіндегі өту биіктігі" },
    value: "≥ 2,0",
    unit: "m",
    note: {
      ru: "Измеряется от ребра ступени до низа выступающих конструкций.",
      kz: "Саты қырынан шығыңқы конструкциялардың астына дейін өлшенеді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["stairs"],
  },
  {
    id: "corridor-apartment",
    category: "corridors",
    name: { ru: "Ширина коридора в квартире", kz: "Пәтердегі дәліздің ені" },
    value: "1,0–1,2",
    unit: "m",
    note: {
      ru: "Удобно для прохода с мебелью и размещения шкафа вдоль стены.",
      kz: "Жиһазбен өтуге және қабырға бойына шкаф қоюға ыңғайлы.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["corridor"],
  },
  {
    id: "corridor-public",
    category: "corridors",
    name: { ru: "Ширина коридора общественного здания", kz: "Қоғамдық ғимарат дәлізінің ені" },
    value: "1,2–1,8",
    unit: "m",
    note: {
      ru: "Минимум зависит от назначения здания и числа людей на эвакуационном пути.",
      kz: "Ең аз мән ғимараттың мақсатына және эвакуациялық жолдағы адамдар санына байланысты.",
    },
    status: "normative-check",
    source: SRC_FIRE,
    topics: ["corridor", "public"],
  },
  // Furniture & ergonomics
  {
    id: "bed-double",
    category: "furniture",
    name: { ru: "Двуспальная кровать", kz: "Екі адамдық төсек" },
    value: "160×200",
    unit: "cm",
    note: {
      ru: "Также распространены размеры 140×200 и 180×200 см.",
      kz: "140×200 және 180×200 см өлшемдері де кең таралған.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture", "bedroom"],
  },
  {
    id: "bed-single",
    category: "furniture",
    name: { ru: "Односпальная кровать", kz: "Бір адамдық төсек" },
    value: "90×200",
    unit: "cm",
    note: {
      ru: "Для подростков и гостевых комнат подходит и 80×190 см.",
      kz: "Жасөспірімдер мен қонақ бөлмелері үшін 80×190 см да жарайды.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture", "bedroom"],
  },
  {
    id: "bed-clearance",
    category: "furniture",
    name: { ru: "Проход вокруг кровати", kz: "Төсек айналасындағы өткел" },
    value: "60–70",
    unit: "cm",
    note: {
      ru: "Позволяет свободно подойти к кровати и заправить её.",
      kz: "Төсекке еркін жақындауға және оны жинауға мүмкіндік береді.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture", "bedroom"],
  },
  {
    id: "table-height",
    category: "furniture",
    name: { ru: "Высота обеденного стола", kz: "Ас үстелінің биіктігі" },
    value: "72–76",
    unit: "cm",
    note: {
      ru: "Сочетается со стульями высотой сиденья 43–47 см.",
      kz: "Отырғышының биіктігі 43–47 см орындықтармен үйлеседі.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture", "kitchen"],
  },
  {
    id: "chair-seat",
    category: "furniture",
    name: { ru: "Высота сиденья стула", kz: "Орындық отырғышының биіктігі" },
    value: "43–47",
    unit: "cm",
    note: {
      ru: "Разница со столешницей около 28–30 см считается удобной.",
      kz: "Үстел бетімен шамамен 28–30 см айырма ыңғайлы саналады.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture"],
  },
  {
    id: "dining-clearance",
    category: "furniture",
    name: { ru: "Зона за обеденным столом", kz: "Ас үстелінің артындағы аймақ" },
    value: "75–90",
    unit: "cm",
    note: {
      ru: "От края стола до стены — чтобы отодвинуть стул и пройти.",
      kz: "Үстел шетінен қабырғаға дейін — орындықты шегеріп, өту үшін.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture", "kitchen"],
  },
  {
    id: "wardrobe-depth",
    category: "furniture",
    name: { ru: "Глубина шкафа для одежды", kz: "Киім шкафының тереңдігі" },
    value: "60",
    unit: "cm",
    note: {
      ru: "Вмещает плечики поперёк; для штанги вдоль подходит 35–45 см.",
      kz: "Ілгіштер көлденең сыяды; бойлық штанга үшін 35–45 см жарайды.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture", "bedroom"],
  },
  {
    id: "desk-depth",
    category: "furniture",
    name: { ru: "Глубина рабочего стола", kz: "Жұмыс үстелінің тереңдігі" },
    value: "60–80",
    unit: "cm",
    note: {
      ru: "Для работы с монитором удобнее 70–80 см.",
      kz: "Монитормен жұмыс істеу үшін 70–80 см ыңғайлырақ.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["furniture"],
  },
  // Public buildings
  {
    id: "ramp-slope",
    category: "public",
    name: { ru: "Максимальный уклон пандуса", kz: "Пандустың ең үлкен еңісі" },
    value: "1:12 (≈ 8 %)",
    unit: "ratio",
    note: {
      ru: "Широко используемое значение для доступной среды; пункт и исключения нужно проверить.",
      kz: "Қолжетімді орта үшін кең қолданылатын мән; тармақ пен ерекшеліктерді тексеру керек.",
    },
    status: "normative-check",
    source: SRC_ACCESS,
    topics: ["public", "ramp"],
  },
  {
    id: "turning-circle",
    category: "public",
    name: { ru: "Зона разворота кресла-коляски", kz: "Мүгедектер арбасының бұрылу аймағы" },
    value: "Ø 150",
    unit: "cm",
    note: {
      ru: "Свободный круг для разворота на 360°; применение уточните по нормам доступности.",
      kz: "360° бұрылуға арналған бос шеңбер; қолданылуын қолжетімділік нормалары бойынша нақтылаңыз.",
    },
    status: "normative-check",
    source: SRC_ACCESS,
    topics: ["public", "ramp"],
  },
  {
    id: "accessible-wc",
    category: "public",
    name: { ru: "Доступная санитарная кабина", kz: "Қолжетімді санитарлық кабина" },
    value: "≥ 165×180",
    unit: "cm",
    note: {
      ru: "Ориентир для кабины с доступом на кресле-коляске; точные требования проверьте в документе.",
      kz: "Арбамен кіруге болатын кабина үшін бағдар; нақты талаптарды құжаттан тексеріңіз.",
    },
    status: "normative-check",
    source: SRC_ACCESS,
    topics: ["public", "bathroom"],
  },
  {
    id: "classroom-area",
    category: "public",
    name: { ru: "Площадь класса на одного ученика", kz: "Бір оқушыға шаққандағы сынып ауданы" },
    value: "2,0–2,5",
    unit: "m2",
    note: {
      ru: "Зависит от типа учреждения и документа — значение требует проверки.",
      kz: "Мекеме түрі мен құжатқа байланысты — мән тексеруді қажет етеді.",
    },
    status: "normative-check",
    source: SRC_SCHOOL,
    topics: ["public"],
  },
  {
    id: "office-workplace",
    category: "public",
    name: { ru: "Рабочее место в офисе", kz: "Кеңседегі жұмыс орны" },
    value: "4–6",
    unit: "m2",
    note: {
      ru: "Типовая площадь на сотрудника в открытом офисе с учётом проходов.",
      kz: "Өткелдерді ескергенде ашық кеңседегі бір қызметкерге шаққандағы типтік аудан.",
    },
    status: "typical",
    source: SRC_PRACTICE,
    topics: ["public"],
  },
  {
    id: "auditorium-rows",
    category: "public",
    name: { ru: "Шаг рядов в зрительном зале", kz: "Көрермендер залындағы қатарлар қадамы" },
    value: "90–100",
    unit: "cm",
    note: {
      ru: "Пример для стандартных кресел; число мест в ряду ограничивается нормами эвакуации.",
      kz: "Стандартты орындықтарға арналған мысал; қатардағы орын саны эвакуация нормаларымен шектеледі.",
    },
    status: "illustrative",
    source: SRC_EXAMPLE,
    topics: ["public"],
  },
];

export function getCategory(id: CategoryId) {
  return CATEGORIES.find((c) => c.id === id)!;
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && CATEGORIES.some((c) => c.id === value);
}

const UNIT_SEARCH_TEXT: Record<Unit, string> = {
  m: "м m",
  cm: "см cm",
  m2: "м² м2 m2 кв",
  ratio: "соотношение қатынас",
};

/** Case-insensitive search across both languages, value and unit-free text. */
export function filterEntries(
  entries: DimensionEntry[],
  opts: { query?: string; category?: CategoryId | "all"; status?: RefStatus | "all" },
) {
  const q = (opts.query ?? "").trim().toLowerCase().replace(/ё/g, "е");
  return entries.filter((e) => {
    if (opts.category && opts.category !== "all" && e.category !== opts.category) return false;
    if (opts.status && opts.status !== "all" && e.status !== opts.status) return false;
    if (!q) return true;
    const haystack = [
      e.name.ru,
      e.name.kz,
      e.note.ru,
      e.note.kz,
      e.value,
      e.value.replace(/,/g, "."),
      UNIT_SEARCH_TEXT[e.unit],
    ]
      .join(" ")
      .toLowerCase()
      .replace(/ё/g, "е");
    return q.split(/\s+/).every((word) => haystack.includes(word));
  });
}
