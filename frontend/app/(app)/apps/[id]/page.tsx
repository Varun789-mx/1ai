"use client";
import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  SpinnerGapIcon,
  CopyIcon,
  CheckIcon,
  ArrowRightIcon,
} from "@phosphor-icons/react";
import ReactMarkdown from "react-markdown";
import { BACKEND_URL } from "@/lib/utils";
import { useUser } from "@/hooks/useUser";
import { useRouter } from "next/navigation";
import { useMarkdown } from "@/hooks/useMarkdown";

interface AppPageProps {
  params: Promise<{ id: string }>;
}

export default function AppPage({ params }: AppPageProps) {
  const [appId, setAppId] = React.useState<string>("");
  const [input, setInput] = useState<string>("");
  const [response, setResponse] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { user } = useUser();
  const router = useRouter();

  React.useEffect(() => {
    params.then(({ id }) => setAppId(id));
  }, [params]);

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  };

  const processStream = async (response: Response) => {
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error from API:", response.statusText, errorText);
      setError(`Error ${response.status}: ${response.statusText}`);
      setIsLoading(false);
      return;
    }

    try {
      const reader = response.body?.getReader();
      if (!reader) {
        console.error("No reader available");
        setIsLoading(false);
        return;
      }

      setResponse(""); // Clear previous response
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        const chunk = new TextDecoder().decode(value);
        buffer += chunk;

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.trim() === "") continue;

          if (line.startsWith("data: ")) {
            const data = line.substring(6);

            if (data === "[DONE]") {
              continue;
            }

            try {
              // The backend sends raw text chunks directly, but we need to handle potential JSON error responses
              if (data.startsWith("{") && data.endsWith("}")) {
                try {
                  const parsedData = JSON.parse(data);
                  if (parsedData.error) {
                    setResponse(
                      (prev) => prev + `Error: ${parsedData.error}\n`
                    );
                    continue;
                  }
                } catch {
                  // If parsing fails, treat as plain text
                }
              }

              // For normal streaming, the data is raw text content
              if (data && data !== "[DONE]") {
                setResponse((prev) => prev + data);
              }
            } catch (e) {
              console.error("Error processing data:", e);
            }
          }
        }
      }
    } catch (error) {
      console.error("Error processing stream:", error);
      setResponse("Error: Failed to process response");
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/auth");
      return;
    }

    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    setResponse("");
    setError(null);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    try {
      console.log(input);
      console.log(appId);
      console.log(BACKEND_URL);
      console.log(`${BACKEND_URL}/apps/${appId}`);
      const response = await fetch(`${BACKEND_URL}/apps/${appId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          article: input,
        }),
        signal: abortControllerRef.current?.signal,
      });

      await processStream(response);
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        console.error("Error sending request:", error);
        setResponse("Error: Failed to send request");
      }
      setIsLoading(false);
    }
  };

  const {
    preprocessMarkdown,
    markdownComponents,
    remarkPlugins,
    rehypePlugins,
  } = useMarkdown({
    onCopy: handleCopy,
    copied,
  });

  return (
    <div className="flex h-full w-full flex-col items-center justify-start gap-6 sm:pb-6">
      <div className="w-full max-w-4xl flex flex-col gap-6">
        <h1 className="text-2xl font-bold px-4 sm:px-0">
          {appId
            ? appId.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
            : "App"}
        </h1>
        <p className="text-muted-foreground">
          {appId === "article-summarizer"
            ? "Enter article text to get a summary"
            : `Use the ${appId} app`}
        </p>

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div className="bg-muted/20 backdrop-blur-3xl border border-border/50 rounded-2xl p-2 flex flex-col gap-2">
            <textarea
              rows={10}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();

                  void handleSubmit(e);
                }
              }}
              placeholder={
                appId === "article-summarizer"
                  ? "Paste article text here..."
                  : "Enter your input..."
              }
              className="resize-none border-none shadow-none ring-0 focus-visible:ring-0 focus:outline-none focus:ring-0 no-scrollbar bg-accent/30 dark:bg-accent/10 flex w-full flex-col rounded-xl p-3 h-full
              "
              disabled={isLoading}
            />

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isLoading || !input.trim()}
                size="icon"
              >
                {isLoading ? (
                  <SpinnerGapIcon className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRightIcon className="h-4 w-4" />
                )}
                {/* {isLoading ? "Processing..." : "Submit"} */}
              </Button>
            </div>
          </div>
        </form>

        {(response || isLoading || error) && (
          <div className="w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Response:</h2>
              {response && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(response)}
                  className="flex items-center gap-2"
                >
                  {copied ? (
                    <CheckIcon className="h-4 w-4" />
                  ) : (
                    <CopyIcon className="h-4 w-4" />
                  )}
                  {copied ? "Copied!" : "Copy"}
                </Button>
              )}
            </div>

            <div className="bg-muted/10 border border-border/50 rounded-lg p-6 min-h-[200px]">
              {error && (
                <div className="flex items-center space-x-2 text-destructive">
                  <div className="h-2 w-2 rounded-full bg-destructive"></div>
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

              {isLoading && !response && !error && (
                <div className="flex items-center space-x-2">
                  <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0s]"></div>
                  <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0.2s] [animation-direction:reverse]"></div>
                  <div className="bg-accent h-2.5 w-2.5 animate-bounce rounded-full [animation-delay:0.4s]"></div>
                  <span className="text-muted-foreground text-sm ml-2">
                    Processing...
                  </span>
                </div>
              )}

              {response && (
                <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                  <ReactMarkdown
                    remarkPlugins={remarkPlugins}
                    rehypePlugins={rehypePlugins}
                    components={markdownComponents}
                  >
                    {preprocessMarkdown(response)}
                  </ReactMarkdown>
                </div>
              )}

              {isLoading && response && (
                <div className="mt-4 flex items-center space-x-2">
                  <div className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:0s]"></div>
                  <div className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:0.2s] [animation-direction:reverse]"></div>
                  <div className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:0.4s]"></div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
