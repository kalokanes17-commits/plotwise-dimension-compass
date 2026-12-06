import { Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StoredChat } from "@/lib/assistant/history";
import { sortChats } from "@/lib/assistant/history";
import type { Dictionary, Lang } from "@/lib/i18n/dictionary";
import { cn } from "@/lib/utils";

interface ChatHistoryProps {
  chats: StoredChat[];
  activeId: string;
  lang: Lang;
  t: Dictionary;
  storageWarning: boolean;
  onSelect: (chatId: string) => void;
  onDelete: (chatId: string) => void;
  className?: string;
}

function searchableText(chat: StoredChat): string {
  return [
    chat.title,
    ...chat.messages.map((message) => {
      if (message.role === "assistant")
        return `${message.reply.title} ${message.reply.intro ?? ""}`;
      return message.text;
    }),
  ]
    .join(" ")
    .toLocaleLowerCase();
}

export function ChatHistory({
  chats,
  activeId,
  lang,
  t,
  storageWarning,
  onSelect,
  onDelete,
  className,
}: ChatHistoryProps) {
  const [query, setQuery] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const a = t.assistant;
  const h = a.history;
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return sortChats(chats).filter((chat) => !needle || searchableText(chat).includes(needle));
  }, [chats, query]);
  const deleteChat = chats.find((chat) => chat.id === deleteId);
  const dateFormatter = new Intl.DateTimeFormat(lang === "kz" ? "kk-KZ" : "ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <p className="eyebrow mb-3 text-muted-foreground">{h.title}</p>
      <label className="relative block">
        <span className="sr-only">{h.search}</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={h.search}
          className="bg-background pl-9"
        />
      </label>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="rounded-lg bg-muted px-3 py-4 text-center text-xs text-muted-foreground">
            {chats.length === 0 ? h.empty : h.searchEmpty}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((chat) => (
              <li
                key={chat.id}
                className={cn(
                  "group flex items-stretch rounded-lg border transition-colors",
                  chat.id === activeId
                    ? "border-primary/25 bg-secondary"
                    : "border-transparent hover:border-border hover:bg-muted",
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(chat.id)}
                  aria-current={chat.id === activeId ? "page" : undefined}
                  className="min-w-0 flex-1 rounded-lg px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span className="block truncate text-sm font-medium text-foreground">
                    {chat.title}
                  </span>
                  <time
                    dateTime={chat.updatedAt}
                    className="mt-1 block text-[0.7rem] text-muted-foreground"
                  >
                    {dateFormatter.format(new Date(chat.updatedAt))}
                  </time>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteId(chat.id)}
                  className="m-1 size-8 shrink-0 self-center text-muted-foreground hover:bg-background hover:text-destructive"
                  aria-label={`${h.delete}: ${chat.title}`}
                  title={h.delete}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        {h.localOnly}
      </p>
      {storageWarning && (
        <p role="status" className="mt-2 text-xs leading-relaxed text-caution-foreground">
          {h.storageError}
        </p>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{h.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteChat && (
                <span className="mb-2 block font-medium text-foreground">«{deleteChat.title}»</span>
              )}
              {h.deleteDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{h.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteId) onDelete(deleteId);
                setDeleteId(null);
              }}
            >
              {h.confirmDelete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
