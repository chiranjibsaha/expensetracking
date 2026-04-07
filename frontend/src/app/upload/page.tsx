"use client";

import { useState } from "react";
import ReceiptUploader from "@/components/ReceiptUploader";
import ManualEntryForm from "@/components/ManualEntryForm";
import TextEntryForm from "@/components/TextEntryForm";

type Mode = "idle" | "options" | "upload" | "manual" | "text";

export default function UploadPage() {
  const [mode, setMode] = useState<Mode>("idle");

  return (
    <div className="md:max-w-lg md:mx-auto">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-4">
        {(mode === "upload" || mode === "manual" || mode === "text") && (
          <button
            onClick={() => setMode("options")}
            className="text-sm font-medium flex items-center gap-1 transition-opacity active:opacity-60"
            style={{ color: "var(--ios-blue)" }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back
          </button>
        )}
        <h1 className="text-2xl font-bold">Add Expense</h1>
      </div>

      {/* Idle: single "Add Expense" button */}
      {mode === "idle" && (
        <div className="card-enter">
          <button
            onClick={() => setMode("options")}
            className="w-full py-4 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-transform active:scale-[0.98] shadow-sm"
            style={{ background: "var(--ios-blue)", color: "white" }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Expense
          </button>
        </div>
      )}

      {/* Options: three cards */}
      {mode === "options" && (
        <div className="card-enter grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Upload Receipt */}
          <button
            onClick={() => setMode("upload")}
            className="bg-white rounded-2xl shadow-sm p-5 flex flex-col items-center gap-2 transition-transform active:scale-[0.98] cursor-pointer border-2 border-transparent hover:border-[#007AFF] text-left"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--ios-blue)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
            <span className="font-semibold text-sm text-gray-900">Upload Receipt</span>
            <span className="text-xs text-center" style={{ color: "var(--ios-secondary)" }}>
              Snap or upload a photo
            </span>
          </button>

          {/* Manual Entry */}
          <button
            onClick={() => setMode("manual")}
            className="bg-white rounded-2xl shadow-sm p-5 flex flex-col items-center gap-2 transition-transform active:scale-[0.98] cursor-pointer border-2 border-transparent hover:border-[#007AFF] text-left"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1"
              style={{ background: "rgba(52,199,89,0.1)" }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--ios-green)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </div>
            <span className="font-semibold text-sm text-gray-900">Manual Entry</span>
            <span className="text-xs text-center" style={{ color: "var(--ios-secondary)" }}>
              Enter details yourself
            </span>
          </button>

          {/* Describe Expense */}
          <button
            onClick={() => setMode("text")}
            className="bg-white rounded-2xl shadow-sm p-5 flex flex-col items-center gap-2 transition-transform active:scale-[0.98] cursor-pointer border-2 border-transparent hover:border-[#007AFF] text-left"
          >
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1"
              style={{ background: "rgba(255,149,0,0.1)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="var(--ios-orange)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <span className="font-semibold text-sm text-gray-900">Describe It</span>
            <span className="text-xs text-center" style={{ color: "var(--ios-secondary)" }}>
              Tell AI what you spent
            </span>
          </button>
        </div>
      )}

      {/* Upload Receipt flow */}
      {mode === "upload" && (
        <div className="card-enter">
          <ReceiptUploader />
        </div>
      )}

      {/* Manual Entry flow */}
      {mode === "manual" && (
        <div className="card-enter">
          <ManualEntryForm onAddAnother={() => setMode("options")} />
        </div>
      )}

      {/* Describe Expense flow */}
      {mode === "text" && (
        <div className="card-enter">
          <TextEntryForm onAddAnother={() => setMode("options")} />
        </div>
      )}
    </div>
  );
}
