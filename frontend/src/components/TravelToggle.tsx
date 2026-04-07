"use client";

interface TravelToggleProps {
  value: boolean;
  onChange: (val: boolean) => void;
}

export default function TravelToggle({ value, onChange }: TravelToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${
        value
          ? "bg-[var(--ios-blue)] border-[var(--ios-blue)] text-white"
          : "bg-white border-[var(--ios-separator)] text-[var(--ios-secondary)]"
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
      </svg>
      <span className="text-sm font-medium">Travel</span>
    </button>
  );
}
