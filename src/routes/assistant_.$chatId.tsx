import { createFileRoute } from "@tanstack/react-router";

import { AssistantChat } from "@/components/site/AssistantChat";

export const Route = createFileRoute("/assistant_/$chatId")({
  head: () => ({
    meta: [
      { title: "Сохранённый чат AI-ассистента — PlotWise AI" },
      {
        name: "description",
        content:
          "Отдельный диалог PlotWise AI с локальной историей сообщений, карточек и источников.",
      },
      { property: "og:title", content: "Сохранённый чат PlotWise AI" },
      {
        property: "og:description",
        content: "Продолжите архитектурный диалог, сохранённый в этом браузере.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StoredAssistantChatPage,
});

function StoredAssistantChatPage() {
  const { chatId } = Route.useParams();
  return <AssistantChat chatId={chatId} />;
}
