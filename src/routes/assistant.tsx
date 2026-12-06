import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

import {
  createChatId,
  createStoredChat,
  getBrowserChatStorage,
  readChatHistory,
  writeChatHistory,
} from "@/lib/assistant/history";
import { useLanguage } from "@/lib/i18n/language";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI-ассистент по архитектурным размерам — PlotWise AI" },
      {
        name: "description",
        content:
          "Задайте вопрос о размерах спален, дверей, лестниц и коридоров на русском или казахском языке.",
      },
      { property: "og:title", content: "AI-ассистент PlotWise" },
      {
        property: "og:description",
        content: "Структурированные ответы о размерах и планировке с указанием статуса источника.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantIndexPage,
});

function AssistantIndexPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const startedRef = useRef(false);

  // One idempotent bootstrap path: restore the latest chat, or create the first only when none exists.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const storage = getBrowserChatStorage();
    const result = readChatHistory(storage);
    const existing = result.chats[0];
    const target = existing ?? createStoredChat(createChatId(), t.assistant.history.untitled);
    if (!existing) writeChatHistory(storage, [target]);
    void navigate({
      to: "/assistant/$chatId",
      params: { chatId: target.id },
      replace: true,
    });
  }, [navigate, t.assistant.history.untitled]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center gap-2 bg-muted px-4 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin text-primary" />
      {t.assistant.history.loading}
    </div>
  );
}
