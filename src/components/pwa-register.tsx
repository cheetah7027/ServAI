"use client";

import { useEffect, useState } from "react";
import { Icon } from "./ui/icon";
import { Button } from "./ui/primitives";

const DISMISS_KEY = "serv-ai-pwa-dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Docked inside the left sidebar just above the profile switcher.
 * Never floats over main page content on desktop or mobile.
 */
export function SidebarInstallCard() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DISMISS_KEY);
      if (saved !== "1") setDismissed(false);
    } catch {
      setDismissed(false);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => {
          // Ignore SW errors on non-HTTPS origins
        });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) {
      handleDismiss();
      return;
    }
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    handleDismiss();
  };

  return (
    <div className="mx-3 mb-2 rounded-[14px] bg-surface border border-hairline p-3 space-y-2 elevation-1">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-ink leading-snug">
            Install Serv AI
          </p>
          <p className="text-[11px] text-ink-muted leading-snug mt-0.5">
            Offline chiller access on Android &amp; desktop.
          </p>
        </div>
        <button
          onClick={handleDismiss}
          className="h-6 w-6 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-tonal cursor-pointer shrink-0"
          aria-label="Dismiss install card"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="tonal"
          className="flex-1 h-7 text-[12px]"
          onClick={handleInstall}
        >
          <Icon name="download" size={14} />
          {deferredPrompt ? "Install App" : "Got it"}
        </Button>
      </div>
    </div>
  );
}
