import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowUp, History, Info, Loader2, MessageSquareText, Plus, RotateCw } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { AssistantReplyCard } from "@/components/site/AssistantReplyCard";
import { ChatHistory } from "@/components/site/ChatHistory";
import { LogoMark } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { getAssistantProvider, type ChatMessage } from "@/lib/assistant";
import { AssistantError } from "@/lib/assistant/errors";
import {
  createChatId,
  createStoredChat,
  getBrowserChatStorage,
  readChatHistory,
  sortChats,
  updateChatMessages,
  writeChatHistory,
  type StoredChat,
} from "@/lib/assistant/history";
import { useLanguage } from "@/lib/i18n/language";

const provider = getAssistantProvider();
let idCounter = 0;
const nextId = () => `m${Date.now().toString(36)}${(idCounter++).toString(36)}`;

export function AssistantChat({ chatId }: { chatId: string }) {
  const { t, lang } = useLanguage();
  const a = t.assistant;
  const navigate = useNavigate();
  const respond = useServerFn(provider.respond);
  const [chats, setChats] = useState<StoredChat[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [input, setInput] = useState("");
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const [historyOpen, setHistoryOpen] = useState(false);
  const chatsRef = useRef<StoredChat[]>([]);
  const initializedRef = useRef(false);
  const activeIdRef = useRef(chatId);
  const controllersRef = useRef(new Map<string, AbortController>());
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  activeIdRef.current = chatId;

  const activeChat = chats.find((chat) => chat.id === chatId);
  const messages = useMemo(() => activeChat?.messages ?? [], [activeChat]);
  const pending = pendingIds.has(chatId);

  const commitChats = useCallback((updater: (current: StoredChat[]) => StoredChat[]) => {
    const next = updater(chatsRef.current);
    chatsRef.current = next;
    setChats(next);
    setStorageWarning(!writeChatHistory(getBrowserChatStorage(), next));
  }, []);

  // The initial read happens once, after hydration. An empty initial render never writes over storage.
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const storage = getBrowserChatStorage();
    const result = readChatHistory(storage);
    let restored = result.chats;
    let writeFailed = false;
    if (!restored.some((chat) => chat.id === chatId)) {
      restored = sortChats([createStoredChat(chatId, a.history.untitled), ...restored]);
      writeFailed = !writeChatHistory(storage, restored);
    }
    chatsRef.current = restored;
    setChats(restored);
    setStorageWarning(result.hadError || writeFailed);
    setLoaded(true);
  }, [a.history.untitled, chatId]);

  useEffect(() => {
    if (!loaded) return;
    inputRef.current?.focus();
  }, [chatId, loaded]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  const selectChat = (nextChatId: string) => {
    if (nextChatId === chatId) return;
    setInput("");
    void navigate({ to: "/assistant/$chatId", params: { chatId: nextChatId } });
  };

  const newChat = () => {
    const chat = createStoredChat(createChatId(), a.history.untitled);
    commitChats((current) => sortChats([chat, ...current]));
    setInput("");
    setHistoryOpen(false);
    void navigate({ to: "/assistant/$chatId", params: { chatId: chat.id } });
  };

  const deleteChat = (id: string) => {
    controllersRef.current.get(id)?.abort();
    controllersRef.current.delete(id);
    setPendingIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });

    const remaining = sortChats(chatsRef.current.filter((chat) => chat.id !== id));
    let nextActiveId: string | undefined;
    let next = remaining;
    if (id === activeIdRef.current) {
      const nextActive = remaining[0] ?? createStoredChat(createChatId(), a.history.untitled);
      nextActiveId = nextActive.id;
      if (!remaining.some((chat) => chat.id === nextActive.id)) next = [nextActive];
    }
    commitChats(() => next);
    setHistoryOpen(false);
    if (nextActiveId) {
      void navigate({ to: "/assistant/$chatId", params: { chatId: nextActiveId }, replace: true });
    }
  };

  /** One request for a history that ends with the user's question; never repeated automatically. */
  const request = async (history: ChatMessage[]) => {
    setPendingIds((current) => new Set(current).add(chatId));
    const controller = new AbortController();
    controllersRef.current.set(chatId, controller);

    const appendToOrigin = (message: ChatMessage) => {
      commitChats((current) => {
        const origin = current.find((chat) => chat.id === chatId);
        // A deleted chat must not be recreated by a late response.
        if (!origin) return current;
        return updateChatMessages(
          current,
          chatId,
          [...origin.messages, message],
          a.history.untitled,
        );
      });
    };

    try {
      const reply = await respond({ messages: history, lang, signal: controller.signal });
      appendToOrigin({ id: nextId(), role: "assistant", reply });
    } catch (error) {
      const failure = error instanceof AssistantError ? error : new AssistantError("http");
      const text =
        failure.kind === "provider"
          ? failure.message
          : `${a.errors[failure.kind]}${failure.status ? ` (HTTP ${failure.status})` : ""}`;
      appendToOrigin({ id: nextId(), role: "error", text: text || a.error, kind: failure.kind });
    } finally {
      controllersRef.current.delete(chatId);
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(chatId);
        return next;
      });
      if (activeIdRef.current === chatId) inputRef.current?.focus();
    }
  };

  const send = async (text: string) => {
    const question = text.trim();
    const originChat = chatsRef.current.find((chat) => chat.id === chatId);
    if (!question || !originChat || controllersRef.current.has(chatId)) return;

    const userMessage: ChatMessage = { id: nextId(), role: "user", text: question };
    const history = [...originChat.messages, userMessage];
    commitChats((current) => updateChatMessages(current, chatId, history, a.history.untitled));
    setInput("");
    await request(history);
  };

  /** Manual retry: the failed question stays in place and is sent once more. */
  const retry = async () => {
    const originChat = chatsRef.current.find((chat) => chat.id === chatId);
    if (!originChat || controllersRef.current.has(chatId)) return;
    const history = [...originChat.messages];
    while (history.at(-1)?.role === "error") history.pop();
    if (history.at(-1)?.role !== "user") return;
    commitChats((current) => updateChatMessages(current, chatId, history, a.history.untitled));
    await request(history);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(input);
    }
  };

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 bg-muted px-4 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        {a.history.loading}
      </div>
    );
  }

  const historyProps = {
    chats,
    activeId: chatId,
    lang,
    t,
    storageWarning,
    onDelete: deleteChat,
  };

  return (
    <div className="bg-muted">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[300px_1fr] lg:px-8 lg:py-8">
        <aside className="hidden space-y-4 lg:block">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            {a.backHome}
          </Link>
          <div className="card-surface p-4">
            <ChatHistory {...historyProps} onSelect={selectChat} className="max-h-72" />
          </div>
          <div className="card-surface p-5">
            <p className="eyebrow mb-3 text-muted-foreground">{a.suggestedTitle}</p>
            <ul className="space-y-1">
              {a.suggestions.map((suggestion) => (
                <li key={suggestion}>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => void send(suggestion)}
                    disabled={pending}
                    className="h-auto w-full justify-start whitespace-normal rounded-lg px-3 py-2 text-left text-sm text-foreground/85 transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
                  >
                    {suggestion}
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
          </div>
        </aside>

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
                <h1 className="font-sans text-base font-semibold tracking-normal">{a.title}</h1>
                <p className="truncate text-xs text-muted-foreground">{a.subtitle}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="lg:hidden"
                    aria-label={a.history.open}
                    title={a.history.open}
                  >
                    <History />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="flex w-[320px] max-w-[90vw] flex-col border-r border-border bg-background p-5"
                >
                  <SheetTitle className="sr-only">{a.history.title}</SheetTitle>
                  <ChatHistory
                    {...historyProps}
                    onSelect={(id) => {
                      setHistoryOpen(false);
                      selectChat(id);
                    }}
                    className="mt-5 flex-1"
                  />
                </SheetContent>
              </Sheet>
              <Button variant="outline" size="sm" onClick={newChat}>
                <Plus />
                <span className="hidden sm:inline">{a.newChat}</span>
              </Button>
            </div>
          </header>


          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            {messages.length === 0 ? (
              <div className="mx-auto flex max-w-xl flex-col items-center py-6 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <MessageSquareText className="size-6" />
                </span>
                <h2 className="mt-5 text-xl font-medium">{a.emptyTitle}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{a.emptyDesc}</p>
                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {a.suggestions.map((suggestion) => (
                    <Button
                      variant="outline"
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      disabled={pending}
                      className="h-auto max-w-full whitespace-normal rounded-xl border border-border bg-card px-3.5 py-2 text-left text-sm text-foreground/85 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-foreground"
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="mx-auto max-w-3xl space-y-6">
                {messages.map((message, index) => (
                  <li key={message.id}>
                    {message.role === "user" && (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-3 text-sm leading-relaxed text-navy-foreground">
                          <span className="sr-only">{a.you}: </span>
                          {message.text}
                        </div>
                      </div>
                    )}
                    {message.role === "assistant" && <AssistantReplyCard reply={message.reply} />}
                    {message.role === "error" && (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-card px-4 py-3"
                      >
                        <p className="min-w-0 flex-1 basis-56 text-sm text-destructive">
                          {message.text}
                        </p>
                        {index === messages.length - 1 && !pending && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="shrink-0"
                            onClick={() => void retry()}
                          >
                            <RotateCw className="h-4 w-4" aria-hidden />
                            {a.retry}
                          </Button>
                        )}
                      </div>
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
                onChange={(event) => setInput(event.target.value)}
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
