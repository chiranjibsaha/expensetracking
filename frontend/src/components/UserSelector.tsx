"use client";

import { ExpenseBy } from "@/lib/types";

const OPTIONS: ExpenseBy[] = ["Chiranjib", "Anurima", "Family"];

interface Props {
  value: ExpenseBy;
  onChange: (val: ExpenseBy) => void;
}

export default function UserSelector({ value, onChange }: Props) {
  return (
    <div className="flex rounded-lg p-0.5" style={{ background: "rgba(118,118,128,0.12)" }}>
      {OPTIONS.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`flex-1 py-1.5 px-3 rounded-md text-[13px] font-semibold transition-all duration-200 ${
            value === opt ? "segment-active text-black" : "text-gray-500"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
