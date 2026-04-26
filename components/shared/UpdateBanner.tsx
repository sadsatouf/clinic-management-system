"use client";
import { useEffect, useState } from "react";

type UpdateState =
  | { phase: "idle" }
  | { phase: "available"; version: string }
  | { phase: "downloading"; percent: number }
  | { phase: "ready"; version: string }
  | { phase: "error"; message: string };

export default function UpdateBanner() {
  const [state, setState] = useState<UpdateState>({ phase: "idle" });

  useEffect(() => {
    const api = (window as any).electronAPI;

    if (!api) {
      console.warn("[UpdateBanner] electronAPI not found on window");
      return;
    }

    if (typeof api.onUpdateAvailable !== "function") {
      console.warn("[UpdateBanner] onUpdateAvailable missing from electronAPI");
      return;
    }

    console.log("[UpdateBanner] registering update listeners");

    api.onUpdateAvailable((info: { version: string }) => {
      console.log("[UpdateBanner] update-available received:", info.version);
      setState({ phase: "available", version: info.version });
    });

    api.onUpdateProgress((progress: { percent: number }) => {
      console.log("[UpdateBanner] progress:", progress.percent + "%");
      setState({ phase: "downloading", percent: progress.percent });
    });

    api.onUpdateDownloaded((info: { version: string }) => {
      console.log("[UpdateBanner] update ready:", info.version);
      setState({ phase: "ready", version: info.version });
    });

    api.onUpdateError?.((err: { message: string }) => {
      console.error("[UpdateBanner] update error:", err.message);
      setState({ phase: "idle" });
    });
  }, []);

  if (state.phase === "idle") return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm" dir="ltr">
      {/* Update Available */}
      {state.phase === "available" && (
        <div className="bg-blue-600 text-white rounded-xl shadow-lg p-4 flex items-center gap-3">
          <span className="text-2xl">🔄</span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Update Available</p>
            <p className="text-xs text-blue-100">
              Version {state.version} — Downloading...
            </p>
          </div>
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Downloading with progress */}
      {state.phase === "downloading" && (
        <div className="bg-blue-600 text-white rounded-xl shadow-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-2xl">⬇️</span>
            <div className="flex-1">
              <p className="font-semibold text-sm">Downloading Update</p>
              <p className="text-xs text-blue-100">{state.percent}% complete</p>
            </div>
          </div>
          <div className="w-full bg-blue-800 rounded-full h-1.5">
            <div
              className="bg-white rounded-full h-1.5 transition-all duration-300"
              style={{ width: `${state.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Ready to Install */}
      {state.phase === "ready" && (
        <div className="bg-green-600 text-white rounded-xl shadow-lg p-4 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Update Ready</p>
            <p className="text-xs text-green-100">
              Version {state.version} downloaded
            </p>
          </div>
          <button
            onClick={() => (window as any).electronAPI.installUpdate()}
            className="bg-white text-green-700 font-semibold text-xs px-3 py-1.5 rounded-lg hover:bg-green-50 transition whitespace-nowrap"
          >
            Restart &amp; Install
          </button>
        </div>
      )}
    </div>
  );
}
