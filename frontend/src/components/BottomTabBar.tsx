"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  {
    name: "Upload",
    href: "/upload",
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={active ? "var(--ios-blue)" : "var(--ios-secondary)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    name: "Transactions",
    href: "/transactions",
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={active ? "var(--ios-blue)" : "var(--ios-secondary)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="18" y2="12" />
        <line x1="8" y1="18" x2="14" y2="18" />
        <circle cx="4" cy="6" r="1.5" fill={active ? "var(--ios-blue)" : "var(--ios-secondary)"} stroke="none" />
        <circle cx="4" cy="12" r="1.5" fill={active ? "var(--ios-blue)" : "var(--ios-secondary)"} stroke="none" />
        <circle cx="4" cy="18" r="1.5" fill={active ? "var(--ios-blue)" : "var(--ios-secondary)"} stroke="none" />
      </svg>
    ),
  },
  {
    name: "Analytics",
    href: "/analytics",
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={active ? "var(--ios-blue)" : "var(--ios-secondary)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

export default function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom" style={{ background: "rgba(249,249,249,0.94)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderTop: "0.5px solid var(--ios-separator)" }}>
      <div className="flex justify-around items-center h-12 max-w-4xl mx-auto px-4 sm:px-6 md:px-8">
        {tabs.map((tab) => {
          const active = pathname.startsWith(tab.href);
          return (
            <Link key={tab.href} href={tab.href} className="flex flex-col items-center gap-0.5 py-1 px-6 transition-opacity" style={{ opacity: active ? 1 : 0.6 }}>
              {tab.icon(active)}
              <span className="text-[10px] font-medium" style={{ color: active ? "var(--ios-blue)" : "var(--ios-secondary)" }}>
                {tab.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
