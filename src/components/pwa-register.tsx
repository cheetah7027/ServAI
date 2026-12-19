"use client";

import { useEffect, useState } from "react";
import { Icon } from "./ui/icon";
import { Button } from "./ui/primitives";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore SW errors on non-HTTPS LAN origins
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

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="fixed bottom-[76px] md:bottom-5 left-3 right-3 md:left-auto md:right-5 md:w-[320px] z-40 rounded-[16px] bg-surface border border-hairline p-3 elevation-3 flex items-center justify-between gap-3 animate-in">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-ink">Install Serv AI</p>
        <p className="text-[11px] text-ink-muted">
          Add to home screen for offline chiller access.
        </p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Button size="sm" variant="accent" onClick={handleInstall}>
          Install
        </Button>
        <button
          onClick={() => setDismissed(true)}
          className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-surface-tonal cursor-pointer"
          aria-label="Dismiss install prompt"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  );
}
