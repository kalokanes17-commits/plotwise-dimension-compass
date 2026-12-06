import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowUp, Info, Loader2, MessageSquareText, Plus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { AssistantReplyCard } from "@/components/site/AssistantReplyCard";
import { LogoMark } from "@/components/site/Logo";
import { StatusLegend } from "@/components/site/StatusBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getAssistantProvider, type ChatMessage } from "@/lib/assistant";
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
  component: AssistantPage,
});

const provider = getAssistantProvider();
let idCounter = 0;
const nextId = () => `m${Date.now().toString(36)}${(idCounter++).toString(36)}`;

function AssistantPage() {
  const { t, lang } = useLanguage();
  const a = t.assistant;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [connectionVerified, setConnectionVerified] = useState(false);
  const respond = useServerFn(provider.respond);
  const conversationRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || pending) return;
    const conversation = conversationRef.current;
    const userMsg: ChatMessage = { id: nextId(), role: "user", text: question };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setPending(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const reply = await respond({ messages: history, lang, signal: controller.signal });
      if (conversation !== conversationRef.current) return;
      if (reply.mode === "live") setConnectionVerified(true);
      setMessages((m) => [...m, { id: nextId(), role: "assistant", reply }]);
    } catch (error) {
      if (conversation !== conversationRef.current) return;
      setMessages((m) => [...m, { id: nextId(), role: "error", text: error instanceof Error ? error.message : a.error }]);
    } finally {
      if (conversation === conversationRef.current) setPending(false);
    }
  };

  const newChat = () => {
    conversationRef.current += 1;
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    setPending(false);
    inputRef.current?.focus();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  };

  return (
    <div className="bg-muted">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[300px_1fr] lg:px-8 lg:py-8">
        {/* Sidebar */}
        <aside className="hidden space-y-4 lg:block">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            {a.backHome}
          </Link>
          <div className="card-surface p-5">
            <p className="eyebrow mb-3 text-muted-foreground">{a.suggestedTitle}</p>
            <ul className="space-y-1">
              {a.suggestions.map((s) => (
                <li key={s}>
                   <Button variant="ghost"
                    type="button"
                    onClick={() => void send(s)}
                    disabled={pending}
                    className="h-auto w-full justify-start whitespace-normal rounded-lg px-3 py-2 text-left text-sm text-foreground/85 transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
                  >
                    {s}
                   </Button>
                </li>
              ))}
            </ul>
          </div>
          <div className="card-surface p-5">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Info className="size-4 text-primary" /> {a.liveTitle}
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {a.liveItems.map((item) => (
                <li key={item} className="flex gap-2">
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
              {a.liveNotice}
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="eyebrow mb-3 text-muted-foreground">{a.statusLegend}</p>
            <StatusLegend className="sm:grid-cols-1" />
          </div>
        </aside>

        {/* Chat panel */}
        <section className="card-surface flex h-[calc(100dvh-7rem)] min-h-[540px] flex-col overflow-hidden lg:h-[calc(100dvh-8rem)]">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Button asChild variant="ghost" size="icon" className="shrink-0">
                <Link to="/" aria-label={a.backHome} title={a.backHome}>
                  <ArrowLeft />
                </Link>
              </Button>
              <LogoMark className="hidden size-9 shrink-0 sm:block" />
              <div className="min-w-0">
                <h1 className="flex flex-wrap items-center gap-2 font-sans text-base font-semibold tracking-normal">
                  {a.title}
                  {connectionVerified && (
                    <span className="rounded-md border border-primary/20 bg-secondary px-1.5 py-0.5 font-mono text-[0.62rem] uppercase tracking-wider text-primary">
                      {a.liveBadge}
                    </span>
                  )}
                </h1>
                <p className="truncate text-xs text-muted-foreground">{a.subtitle}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={newChat}
              disabled={messages.length === 0 && !input}
            >
              <Plus />
              <span className="hidden sm:inline">{a.newChat}</span>
            </Button>
          </header>

          <div className="flex items-start gap-2 border-b border-caution-foreground/15 bg-caution px-4 py-2.5 text-xs leading-relaxed text-caution-foreground sm:px-6">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {connectionVerified ? a.liveNotice : a.connectionPending}
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            {messages.length === 0 ? (
              <div className="mx-auto flex max-w-xl flex-col items-center py-6 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <MessageSquareText className="size-6" />
                </span>
                <h2 className="mt-5 text-xl font-medium">{a.emptyTitle}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{a.emptyDesc}</p>
                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {a.suggestions.map((s) => (
                     <Button variant="outline"
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="h-auto max-w-full whitespace-normal rounded-xl border border-border bg-card px-3.5 py-2 text-left text-sm text-foreground/85 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-foreground"
                    >
                      {s}
                     </Button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="mx-auto max-w-3xl space-y-6">
                {messages.map((m) => (
                  <li key={m.id}>
                    {m.role === "user" && (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-3 text-sm leading-relaxed text-navy-foreground">
                          <span className="sr-only">{a.you}: </span>
                          {m.text}
                        </div>
                      </div>
                    )}
                    {m.role === "assistant" && <AssistantReplyCard reply={m.reply} />}
                    {m.role === "error" && (
                      <p className="rounded-xl border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive">
                        {m.text}
                      </p>
                    )}
                  </li>
                ))}
                {pending && (
                  <li
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                    aria-live="polite"
                  >
                    <Loader2 className="size-4 animate-spin text-primary" />
                    {a.liveSearching}
                  </li>
                )}
              </ol>
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-border bg-card p-3 sm:p-4">
            <div className="mx-auto max-w-3xl rounded-2xl border border-input bg-background shadow-soft transition-colors focus-within:border-primary">
              <Textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={a.placeholder}
                aria-label={a.placeholder}
                rows={3}
                maxLength={2000}
                className="min-h-[88px] resize-none border-0 bg-transparent px-4 pt-3 text-base shadow-none focus-visible:ring-0 md:text-sm"
              />
              <div className="flex items-center justify-between gap-3 px-3 pb-3">
                <span className="hidden text-xs text-muted-foreground sm:block">{a.hint}</span>
                <Button
                  type="submit"
                  variant="navy"
                  disabled={!input.trim() || pending}
                  className="ml-auto"
                >
                  {pending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
                  {a.send}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
