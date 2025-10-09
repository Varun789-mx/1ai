/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";
import { v4 } from "uuid";
import React, { useState, useRef, useEffect, useCallback, memo } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  CopyIcon,
  CheckIcon,
  PaperPlaneRightIcon,
  StopIcon,
} from "@phosphor-icons/react";
import { Response } from "@/components/ai-elements/response";
import { Geist_Mono } from "next/font/google";
import { BACKEND_URL, cn } from "@/lib/utils";
import TabsSuggestion from "./tabs-suggestion";
import { ModelSelector } from "@/components/ui/model-selector";
import { DEFAULT_MODEL_ID } from "@/models/constants";
import { useModel } from "@/hooks/use-model";
import { useTheme } from "next-themes";
import { ArrowDownIcon } from "lucide-react";
import { useUser } from "@/hooks/useUser";
import { useRouter } from "next/navigation";
import { useConversationById } from "@/hooks/useConversation";
import { useCredits } from "@/hooks/useCredits";
import { UpgradeCTA } from "@/components/ui/upgrade-cta";
import { useGlobalKeyPress } from "@/hooks/useGlobalKeyPress";
import { useExecutionContext } from "@/contexts/execution-context";
import { QUERY_KEYS } from "@/constants/query-keys";
import { useQueryClient } from "@tanstack/react-query";
import { useMarkdown } from "@/hooks/useMarkdown";

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  preload: true,
  display: "swap",
});

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface UIInputProps {
  conversationId?: string;
}

// Memoized Message Component to prevent unnecessary re-renders
const MessageComponent = memo(
  ({
    message,
    onCopy,
    copied,
    isWrapped,
    toggleWrap,
    resolvedTheme,
    geistMono,
  }: {
    message: Message;
    onCopy: (content: string) => void;
    copied: boolean;
    isWrapped: boolean;
    toggleWrap: () => void;
    resolvedTheme: string | undefined;
    geistMono: any;
  }) => {
    const {
      preprocessMarkdown,
      markdownComponents,
      remarkPlugins,
      rehypePlugins,
    } = useMarkdown({
      onCopy,
      copied,
      isWrapped,
      toggleWrap,
      resolvedTheme,
      geistMono,
    });

    return (
      <div
        key={message.id}
        className={`group mb-8 flex w-full flex-col ${message.role === "assistant" ? "items-start" : "items-end"} gap-2`}
      >
        <div
          className={cn(
            "prose cursor-pointer dark:prose-invert max-w-none rounded-xl px-4 py-2",
            message.role === "user"
              ? "bg-secondary w-fit max-w-full"
              : "w-full p-0"
          )}
        >
          <Response>
            {preprocessMarkdown(message.content)}
          </Response>
        </div>
        <div className="font-medium">
          {message.role === "assistant" && (
            <div className="invisible flex w-fit items-center gap-2 text-base font-semibold group-hover:visible">
              <Button
                size="icon"
                variant="secondary"
                onClick={() => onCopy(message.content)}
              >
                {!copied ? (
                  <CopyIcon weight="duotone" />
                ) : (
                  <CheckIcon weight="duotone" />
                )}
              </Button>
            </div>
          )}
          {message.role === "user" && (
            <Button
              size="icon"
              variant="secondary"
              onClick={() => onCopy(message.content)}
            >
              {!copied ? (
                <CopyIcon weight="duotone" />
              ) : (
                <CheckIcon weight="duotone" />
              )}
            </Button>
          )}
        </div>
      </div>
    );
  }
);

MessageComponent.displayName = "MessageComponent";

const MessagesList = memo(
  ({
    messages,
    onCopy,
    copied,
    isWrapped,
    toggleWrap,
    resolvedTheme,
    geistMono,
  }: {
    messages: Array<Message>;
    onCopy: (content: string) => void;
    copied: boolean;
    isWrapped: boolean;
    toggleWrap: () => void;
    resolvedTheme: string | undefined;
    geistMono: any;
  }) => {
    return (
      <>
        {messages.map((message) => (
          <MessageComponent
            key={message.id}
            message={message}
            onCopy={onCopy}
            copied={copied}
            isWrapped={isWrapped}
            toggleWrap={toggleWrap}
            resolvedTheme={resolvedTheme}
            geistMono={geistMono}
          />
        ))}
      </>
    );
  }
);

MessagesList.displayName = "MessagesList";

const UIInput = ({
  conversationId: initialConversationId,
}: UIInputProps = {}) => {
  // Use persistent model selection instead of defaulting to DEFAULT_MODEL_ID
  const { modelId: persistedModelId, setModelId } = useModel({
    storageKey: "preferredModel",
    persistToLocalStorage: true,
  });
  
  const [model, setModel] = useState<string>(persistedModelId);
  const [query, setQuery] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [showWelcome, setShowWelcome] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [isWrapped, setIsWrapped] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversationId || v4()
  );
  const { resolvedTheme } = useTheme();
  const { user } = useUser();
  const { conversation, loading: converstionLoading } = useConversationById(
    initialConversationId
  );
  const { userCredits } = useCredits();
  const queryClient = useQueryClient();
  const { refreshExecutions } = useExecutionContext();
  const router = useRouter();

  // Sync local model state with persistent model selection
  useEffect(() => {
    if (persistedModelId !== model) {
      setModel(persistedModelId);
    }
  }, [persistedModelId]);

  // Update persistent storage when model changes
  const handleModelChange = useCallback((newModel: string) => {
    setModel(newModel);
    setModelId(newModel);
  }, [setModelId]);

  const toggleWrap = useCallback(() => {
    setIsWrapped((prev) => !prev);
  }, []);

  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const scrollToBottom = useCallback(
    (force = false) => {
      if (force || isAtBottom) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        setShowScrollToBottom(false);
      }
    },
    [isAtBottom]
  );

  const handleScroll = useCallback(() => {
    const { scrollY, innerHeight } = window;
    const { scrollHeight } = document.documentElement;
    const scrolledToBottom = scrollHeight - scrollY - innerHeight < 50; // 50px threshold

    setIsAtBottom(scrolledToBottom);
    setShowScrollToBottom(!scrolledToBottom && messages.length > 0);
  }, [messages.length]);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    const timeoutId = setTimeout(() => scrollToBottom(), 50);
    return () => clearTimeout(timeoutId);
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (conversation?.messages && initialConversationId) {
      setMessages(conversation.messages);
      setShowWelcome(false);
    }
  }, [conversation, initialConversationId]);

  useGlobalKeyPress({
    inputRef: textareaRef,
    onKeyPress: (key: string) => {
      setQuery((prev) => prev + key);
    },
    disabled: !!(
      userCredits &&
      userCredits.credits <= 0 &&
      !userCredits.isPremium
    ),
    loading: isLoading,
  });

  const processStream = async (response: Response, userMessage: string) => {
    if (!response.ok) {
      // Handle credit-related errors
      if (response.status === 403) {
        try {
          const errorData = await response.json();
          if (errorData.message?.includes("Insufficient credits")) {
            // Refetch credits to update UI
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CREDITS] });
          }
        } catch (e) {
          console.error("Error parsing error response:", e);
        }
      }
      console.error("Error from API:", response.statusText);
      setIsLoading(false);
      return;
    }

    const tempMessageId = `ai-${Date.now()}`;

    try {
      const reader = response.body?.getReader();
      if (!reader) {
        console.error("No reader available");
        setIsLoading(false);
        return;
      }

      setMessages((prev) => [
        ...prev,
        { id: tempMessageId, role: "assistant", content: "" },
      ]);

      let accumulatedContent = "";
      let buffer = "";
      let updateTimeout: NodeJS.Timeout | null = null;

      const updateMessage = (content: string) => {
        if (updateTimeout) {
          clearTimeout(updateTimeout);
        }

        updateTimeout = setTimeout(() => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempMessageId ? { ...msg, content } : msg
            )
          );
        }, 50);
      };

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempMessageId
                ? { ...msg, content: accumulatedContent }
                : msg
            )
          );

          if (updateTimeout) {
            clearTimeout(updateTimeout);
          }

          break;
        }

        const chunk = new TextDecoder().decode(value);
        console.log(chunk);

        buffer += chunk;

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        let hasNewContent = false;

        for (const line of lines) {
          if (line.trim() === "") continue;

          if (line.startsWith("data: ")) {
            const data = line.substring(6);

            if (data === "[DONE]") {
              continue;
            }

            try {
              const parsedData = JSON.parse(data) as {
                content?: string;
              };
              const content = parsedData.content;
              if (content) {
                accumulatedContent += content;
                hasNewContent = true;
              }
            } catch (e) {
              console.error("Error parsing JSON:", e);
            }
          }
        }

        if (hasNewContent) {
          updateMessage(accumulatedContent);
        }
      }
    } catch (error) {
      console.error("Error processing stream:", error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempMessageId
            ? { ...msg, content: "Error: Failed to process response" }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
      refreshExecutions();
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CREDITS] });
    }
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      router.push("/auth");
      return;
    }

    // Check if user has credits
    if (userCredits && userCredits.credits <= 0 && !userCredits.isPremium) {
      // Don't allow chat if no credits
      return;
    }

    if (!query.trim() || isLoading) return;

    setShowWelcome(false);

    const currentQuery = query.trim();

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: currentQuery,
    };

    setQuery("");
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    try {
      setTimeout(() => {
        void (async () => {
          try {
            const response = await fetch(`${BACKEND_URL}/ai/chat`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
              },
              body: JSON.stringify({
                message: currentQuery,
                model: model,
                conversationId: conversationId,
              }),
              signal: abortControllerRef.current?.signal,
            });

            await processStream(response, currentQuery);
          } catch (error) {
            if ((error as Error).name !== "AbortError") {
              console.error("Error sending message:", error);
            }
            setIsLoading(false);
          }
        })();
      }, 0);
    } catch (error) {
      console.error("Error preparing request:", error);
      setIsLoading(false);
    } finally {
      refreshExecutions();
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CREDITS] });
      setIsLoading(false);
    }
  };

  const handleCopy = useCallback(async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  }, []);

  if (initialConversationId && converstionLoading) {
    return (
      <div className="flex w-full overflow-hidden h-[96dvh]">
        <div className="relative flex h-full w-full flex-col">
          <div className="flex h-full w-full flex-col items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center space-x-2">
                <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0s]"></div>
                <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0.2s] [animation-direction:reverse]"></div>
                <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0.4s]"></div>
              </div>
              <p className="text-muted-foreground text-sm">
                Loading conversation...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh max-w-3xl mx-auto w-full relative">
      {!query && showWelcome && messages.length === 0 ? (
        <div className="flex h-[calc(100vh-200px)] w-full flex-col">
          <div className="flex h-full w-full flex-col items-center justify-center">
            {/* <TabsSuggestion
              suggestedInput={query}
              setSuggestedInput={setQuery}
            /> */}
          </div>
        </div>
      ) : (
        <div className="flex-1 pt-12">
          <div className="mx-auto w-full max-w-4xl px-4 md:px-8">
            <MessagesList
              messages={messages}
              onCopy={handleCopy}
              copied={copied}
              isWrapped={isWrapped}
              toggleWrap={toggleWrap}
              resolvedTheme={resolvedTheme}
              geistMono={geistMono}
            />
            {isLoading && (
              <div className="flex h-5 items-start justify-start space-x-2">
                <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0s]"></div>
                <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0.2s] [animation-direction:reverse]"></div>
                <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0.4s]"></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}

      {showScrollToBottom ? (
        <div
          className={cn("bottom-44 right-4 z-50 justify-end flex px-5 sticky")}
        >
          <Button
            onClick={() => scrollToBottom(true)}
            size="icon"
            className="h-10 w-10 rounded-full shadow-lg bg-neutral-700 dark:bg-neutral-100 hover:bg-neutral-600 dark:hover:bg-neutral-300 transition-all duration-200 text-neutral-100 dark:text-neutral-700"
          >
            <ArrowDownIcon className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="h-10 w-10" />
      )}

      <div className="sticky bottom-4 bg-muted/40 backdrop-blur-3xl border border-border/50 mb-4 w-full rounded-2xl p-1">
        {/* Show upgrade prompt when user has no credits */}
        {userCredits && userCredits.credits <= 0 && !userCredits.isPremium && (
          <div className="mx-auto w-full max-w-4xl">
            <UpgradeCTA variant="banner" />
          </div>
        )}
        <div className="mx-auto w-full max-w-4xl">
          <form
            onSubmit={handleCreateChat}
            className="bg-accent/80 dark:bg-accent/20 flex w-full flex-col rounded-xl p-3"
          >
            <Textarea
              ref={textareaRef}
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleCreateChat(e);
                }
              }}
              placeholder={
                userCredits &&
                userCredits.credits <= 0 &&
                !userCredits.isPremium
                  ? "You need credits to start a chat. Please upgrade to continue."
                  : "Ask anything"
              }
              className="h-[2rem] resize-none rounded-none border-none bg-transparent px-0 py-1 shadow-none ring-0 focus-visible:ring-0 dark:bg-transparent"
              disabled={
                isLoading ||
                !!(
                  userCredits &&
                  userCredits.credits <= 0 &&
                  !userCredits.isPremium
                )
              }
            />
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ModelSelector
                  value={model}
                  onValueChange={handleModelChange}
                  disabled={
                    isLoading ||
                    !!(
                      userCredits &&
                      userCredits.credits <= 0 &&
                      !userCredits.isPremium
                    )
                  }
                />
              </div>
              {isLoading ? (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => {
                    if (abortControllerRef.current) {
                      abortControllerRef.current.abort();
                      abortControllerRef.current = null;
                      setIsLoading(false);
                    }
                  }}
                >
                  <StopIcon weight="duotone" className="size-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="icon"
                  disabled={
                    !query.trim() ||
                    !!(
                      userCredits &&
                      userCredits.credits <= 0 &&
                      !userCredits.isPremium
                    )
                  }
                >
                  <PaperPlaneRightIcon weight="duotone" className="size-4" />
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UIInput;
