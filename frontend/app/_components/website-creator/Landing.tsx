"use client";
import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  SpinnerGapIcon,
  CopyIcon,
  CheckIcon,
  ArrowRightIcon,
} from "@phosphor-icons/react";
import axios from "axios";
import { BACKEND_URL } from "@/lib/utils";

export const Landing = () => {
    const [input, setInput] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        const response = await fetch(`${BACKEND_URL}/apps/website-creator`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
            body: JSON.stringify({
              prompt: input,
            }),
          });

    }

    return <div>
        <h1>
            <b>Blow your mind with the best AI website creator in town</b>
        </h1>
        <br /><br />
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div className="bg-muted/20 backdrop-blur-3xl border border-border/50 rounded-2xl p-2 flex flex-col gap-2">
            <textarea
              rows={4}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  void handleSubmit(e);
                }
              }}
              placeholder={
                "What would you like to create today?"
              }
              className="resize-none border-none shadow-none ring-0 focus-visible:ring-0 focus:outline-none focus:ring-0 no-scrollbar bg-accent/30 dark:bg-accent/10 flex w-full flex-col rounded-xl p-3 h-full
              "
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
    </div>
}