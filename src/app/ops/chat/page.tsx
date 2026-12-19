"use client";

import React, { useState, useRef, useEffect } from "react";
import { useServAI } from "@/lib/store";
import { ActionCard } from "@/components/action-card";
import { ServLogo } from "@/components/serv-logo";
import { Icon, Spinner } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "Can Indiranagar survive lunch?",
  "Why did Indiranagar food cost jump 2.4%?",
  "Check Blue Peak bean stock",
  "Any pending vendor invoices?",
];

export default function OpsChatPage() {
  const { state, currentOutlet, sendOpsChatMessage } = useServAI();
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.opsMessages.length, thinking]);

  const handleSend = (text?: string) => {
    const payload = (text ?? input).trim();
    if (!payload || thinking) return;
    setInput("");
    setThinking(true);
    setTimeout(() => {
      sendOpsChatMessage(payload);
      setThinking(false);
    }, 480);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 md:py-8 flex flex-col min-h-[calc(100vh-56px)]">
      {/* Clean header with zero filler badges */}
      <div className="pb-5 border-b border-hairline-soft">
        <h1 className="font-serif text-[30px] md:text-[34px] font-medium leading-tight text-ink">
          @ServAI Ops Chat
        </h1>
        <p className="text-[14px] text-ink-muted mt-1">
          Shared team thread for {currentOutlet.name} and sister outlets. Every
          PO, transfer, and invoice hold waits for human approval.
        </p>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 py-6 space-y-6 overflow-y-auto">
        {state.opsMessages.map((msg) => (
          <div key={msg.id} className="flex gap-3 items-start animate-in">
            {msg.isAi ? (
              <div className="mt-0.5 shrink-0">
                <ServLogo size={28} />
              </div>
            ) : (
              <div className="mt-0.5 h-7 w-7 rounded-full bg-surface-tonal border border-hairline text-[11px] font-medium text-ink flex items-center justify-center shrink-0">
                {msg.senderName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-2 mb-1">
                <span className="text-[13px] font-medium text-ink">
                  {msg.senderName}
                </span>
                <span className="text-[12px] text-ink-muted">
                  {msg.senderRole}
                </span>
                <span className="text-[12px] text-ink-subtle tabular-nums">
                  {msg.timestamp}
                </span>
              </div>

              <div
                className={cn(
                  "text-[14px] leading-[1.6] text-ink",
                  msg.isAi
                    ? "max-w-[680px]"
                    : "inline-block bg-surface border border-hairline rounded-[14px] px-4 py-2.5"
                )}
              >
                {msg.content}
              </div>

              {msg.actionCardType && (
                <div className="max-w-[660px]">
                  <ActionCard message={msg} />
                </div>
              )}
            </div>
          </div>
        ))}

        {thinking && (
          <div className="flex gap-3 items-start animate-in">
            <ServLogo size={28} />
            <div className="space-y-2 pt-1 flex-1 max-w-[420px]">
              <div className="flex items-center gap-2 text-[12px] font-medium text-ink-muted">
                <Spinner size={13} className="text-brand-primary-dark" />
                Checking live stock, POS sales &amp; bills…
              </div>
              <div className="h-3.5 w-3/4 rounded-full skeleton" />
              <div className="h-3.5 w-1/2 rounded-full skeleton" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Bottom Sticky Composer — concentric 24px / p-2 -> inner 36px circle */}
      <div className="sticky bottom-16 md:bottom-0 pt-3 pb-3 bg-gradient-to-t from-canvas via-canvas to-transparent space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => handleSend(q)}
              disabled={thinking}
              className="h-8 px-3 rounded-full bg-surface border border-hairline hover:border-brand-primary text-[12px] font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            >
              <Icon
                name="auto_awesome"
                size={14}
                className="text-brand-primary-dark"
              />
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="rounded-[24px] bg-surface border border-hairline p-2 pl-4 flex items-center gap-2 elevation-2 focus-within:border-brand-primary-dark transition-colors"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask @ServAI about stock, transfers, vendor bills, or margins…"
            className="flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-subtle outline-none min-h-[36px]"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="h-9 w-9 rounded-full bg-brand-accent text-white hover:bg-brand-accent-hover disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95"
            aria-label="Send message to Serv AI"
          >
            {thinking ? <Spinner size={15} /> : <Icon name="arrow_upward" size={18} />}
          </button>
        </form>
      </div>
    </div>
  );
}
