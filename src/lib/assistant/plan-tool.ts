import { z } from "zod";
import { KINDS, POSITIONS, WALLS, type FloorPlan, type PlanSpec } from "@/lib/plan/types";
import type { AssistantReply } from "./types";

export const PLAN_TOOL_NAME = "draw_floor_plan";

const opening = z.object({
  wall: z.enum(WALLS),
  position: z.enum(POSITIONS).default("center"),
  widthMm: z.number().positive().optional(),
  fromUser: z.boolean().default(false),
});
const schema = z.object({
  roomLabel: z.string().max(140).default(""),
  buildingLabel: z.string().max(200).default(""),
  buildingAssumed: z.boolean().default(true),
  room: z.object({
    widthMm: z.number().positive(),
    depthMm: z.number().positive(),
    widthFixed: z.boolean().default(false),
    depthFixed: z.boolean().default(false),
    fromUser: z.boolean().default(false),
  }),
  door: opening,
  window: opening,
  items: z
    .array(
      z.object({
        kind: z.enum(KINDS),
        count: z.number().int().min(1).max(6).default(1),
        wall: z.enum(WALLS).optional(),
        label: z.string().max(60).optional(),
        widthMm: z.number().positive().optional(),
        depthMm: z.number().positive().optional(),
        sizeFromUser: z.boolean().default(false),
      }),
    )
    .min(1)
    .max(16),
  assumptions: z.array(z.string().max(300)).max(8).default([]),
});

/** The model's tool input is untrusted: anything that does not match the schema yields no sketch. */
export function parsePlanToolInput(json: string): PlanSpec | undefined {
  try {
    const parsed = schema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

const wallSchema = { type: "string", enum: [...WALLS] };
const openingSchema = {
  type: "object",
  additionalProperties: false,
  required: ["wall", "position", "fromUser"],
  properties: {
    wall: wallSchema,
    position: {
      type: "string",
      enum: [...POSITIONS],
      description: "Place along the wall: start = left/top end, end = right/bottom end.",
    },
    widthMm: { type: "number", description: "Only when the user gave it." },
    fromUser: {
      type: "boolean",
      description: "true only when the user asked for this wall or position.",
    },
  },
};

export const PLAN_TOOL = {
  name: PLAN_TOOL_NAME,
  description:
    "Builds a preliminary 2D room layout sketch. The application owns furniture sizes, placement, collision and door-swing checks and may enlarge a room that is not fixed. Always send the complete specification.",
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "roomLabel",
      "buildingLabel",
      "buildingAssumed",
      "room",
      "door",
      "window",
      "items",
      "assumptions",
    ],
    properties: {
      roomLabel: {
        type: "string",
        description: "Short room name in the reply language, e.g. 'Спальня для двух человек'.",
      },
      buildingLabel: { type: "string", description: "Building type in the reply language." },
      buildingAssumed: {
        type: "boolean",
        description: "true when the user did not name the building type.",
      },
      room: {
        type: "object",
        additionalProperties: false,
        required: ["widthMm", "depthMm", "widthFixed", "depthFixed", "fromUser"],
        properties: {
          widthMm: { type: "number", description: "Horizontal size, mm." },
          depthMm: { type: "number", description: "Vertical size, mm." },
          widthFixed: { type: "boolean" },
          depthFixed: { type: "boolean" },
          fromUser: {
            type: "boolean",
            description: "true only for real sizes stated by the user.",
          },
        },
      },
      door: openingSchema,
      window: openingSchema,
      items: {
        type: "array",
        minItems: 1,
        maxItems: 16,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["kind", "count"],
          properties: {
            kind: { type: "string", enum: [...KINDS] },
            count: { type: "integer", minimum: 1, maximum: 6 },
            wall: wallSchema,
            label: { type: "string", description: "Only for kind=custom, reply language." },
            widthMm: { type: "number" },
            depthMm: { type: "number" },
            sizeFromUser: { type: "boolean" },
          },
        },
      },
      assumptions: {
        type: "array",
        maxItems: 8,
        items: { type: "string" },
        description: "Design assumptions you made, reply language. Never call them regulatory.",
      },
    },
  },
};

export const PLAN_PROMPT = `
2D-эскиз. Если пользователь просит спланировать помещение, расставить мебель, показать план или схему либо изменить ранее показанную схему, сначала дай короткий текст (решение и нормативные основания с native citations, если они есть в найденных страницах), затем последним действием ОДИН раз вызови инструмент ${PLAN_TOOL_NAME}. Не требуй размеры комнаты, мебели, двери и окна и не задавай анкету перед схемой: недостающее подбери сам как проектное допущение. Извлеки из запроса назначение помещения, число пользователей и пожелания.
Если тип здания не указан, передай buildingAssumed=true и buildingLabel с учебным примером: квартира в многоквартирном жилом доме. Нормативные положения подбирай с учётом типа здания и только из найденных страниц.
Размеры мебели подставляет приложение из справочника. widthMm и depthMm предмета передавай только если размер назвал пользователь (sizeFromUser=true) или для kind=custom. Не уменьшай мебель, чтобы она поместилась.
Комната: top и bottom — горизонтальные стены (ширина widthMm), left и right — вертикальные (глубина depthMm). Если пользователь сообщил реальные размеры, передай их с fromUser=true, widthFixed=true, depthFixed=true и не увеличивай без его согласия. Если просит сделать комнату уже или короче без чисел, уменьши этот размер на 10–20 % от текущего и зафиксируй только его. Иначе предложи стартовые габариты с Fixed=false: приложение само увеличит комнату, если мебель и проходы не помещаются.
При изменении схемы возьми plan.currentSpec последнего ответа из истории, внеси только запрошенные изменения и передай полную спецификацию заново; сохрани fromUser и Fixed прежних значений. Если в plan.unplaced есть предметы и комната фиксирована, предложи убрать предмет или спроси согласие увеличить комнату.
В тексте не называй итоговые габариты комнаты и координаты: их вычисляет и показывает приложение. Точные места предметов выбирает приложение и они могут отличаться от твоего замысла, поэтому расстановку описывай как замысел в общих чертах; стену называй только для предмета, которому ты передал wall. Называй результат предварительным планировочным эскизом. Выбранные тобой значения — проектные допущения, а не нормы; не утверждай, что эскиз соответствует всем нормативам. roomLabel, buildingLabel, label и assumptions пиши на языке ответа.`;

/** What the model sees of an earlier sketch: the specification with the room size the app actually used. */
export function planForModel(plan: FloorPlan) {
  return {
    currentSpec: {
      ...plan.spec,
      room: { ...plan.spec.room, widthMm: plan.room.widthMm, depthMm: plan.room.depthMm },
    },
    unplaced: plan.unplaced,
    checks: plan.checks,
  };
}

export function replyForModel(reply: AssistantReply): string {
  return JSON.stringify(reply.plan ? { ...reply, plan: planForModel(reply.plan) } : reply);
}
