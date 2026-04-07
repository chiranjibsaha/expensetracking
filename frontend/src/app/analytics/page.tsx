"use client";

import { useEffect, useState } from "react";
import { getAnalytics } from "@/lib/api";
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import TagAnalyticsView from "@/components/TagAnalyticsView";

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS = ["#007AFF","#34C759","#FF9500","#FF3B30","#AF52DE","#FF2D55","#5AC8FA","#FFCC00","#4CD964","#FF6B35"];
const PERSON_COLORS: Record<string, string> = {
  Chiranjib: "#007AFF",
  Anurima: "#FF2D55",
  Family: "#34C759",
};

type AnalyticsView = "monthly" | "by-tag";

export default function AnalyticsPage() {
  const now = new Date();
  const [view, setView] = useState<AnalyticsView>("monthly");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);

  const [summary, setSummary] = useState<any>(null);
  const [monthly, setMonthly] = useState<any>(null);
  const [categories, setCategories] = useState<any>(null);
  const [vendors, setVendors] = useState<any>(null);
  const [trend, setTrend] = useState<any>(null);

  useEffect(() => {
    const startOfYear = `${year}-01-01`;
    const endOfYear = `${year}-12-31`;
    getAnalytics("summary", { start_date: startOfYear, end_date: endOfYear }).then(setSummary);
    getAnalytics("monthly-summary", { year: String(year) }).then(setMonthly);
    getAnalytics("by-category", { start_date: startOfYear, end_date: endOfYear }).then(setCategories);
    getAnalytics("top-vendors", { limit: "8", start_date: startOfYear, end_date: endOfYear }).then(setVendors);
  }, [year]);

  useEffect(() => {
    getAnalytics("daily-trend", { month }).then(setTrend);
  }, [month]);

  const summaryCards = [
    { label: "Total Spend", value: summary ? `$${summary.total_spend.toLocaleString()}` : "—", color: "var(--ios-blue)" },
    { label: "Avg / Day", value: summary ? `$${Math.round(summary.avg_per_day).toLocaleString()}` : "—", color: "var(--ios-green)" },
    { label: "Highest", value: summary ? `$${Math.round(summary.highest).toLocaleString()}` : "—", color: "var(--ios-orange)" },
    { label: "Transactions", value: summary ? summary.count : "—", color: "var(--ios-red)" },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Analytics</h1>
        {view === "monthly" && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setYear(y => y - 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span className="text-base font-semibold w-12 text-center">{year}</span>
            <button
              onClick={() => setYear(y => y + 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        )}
      </div>

      {/* View toggle */}
      <div className="flex rounded-lg p-0.5" style={{ background: "rgba(118,118,128,0.12)" }}>
        {([["monthly", "Monthly"], ["by-tag", "By Tag"]] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setView(key)}
            className={`flex-1 py-1.5 px-3 rounded-md text-[13px] font-semibold transition-all duration-200 ${
              view === key ? "segment-active text-black" : "text-gray-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* By Tag view */}
      {view === "by-tag" && <TagAnalyticsView />}

      {/* Monthly view content */}
      {view === "monthly" && <>
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-xs font-medium text-gray-500 mb-1">{card.label}</p>
            <p className="text-xl font-bold" style={{ color: card.color }}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Monthly bar chart */}
      {monthly && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="text-base font-semibold mb-3">Monthly Spending</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthly.data.filter((d: any) => d.total > 0).map((d: any) => ({ ...d, name: MONTH_NAMES[d.month - 1] }))}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(v: any) => [`$${v}`, ""]} />
              <Bar dataKey="by_person.Chiranjib" stackId="a" fill={PERSON_COLORS.Chiranjib} radius={[0, 0, 0, 0]} name="Chiranjib" />
              <Bar dataKey="by_person.Anurima" stackId="a" fill={PERSON_COLORS.Anurima} name="Anurima" />
              <Bar dataKey="by_person.Family" stackId="a" fill={PERSON_COLORS.Family} radius={[4, 4, 0, 0]} name="Family" />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 justify-center">
            {Object.entries(PERSON_COLORS).map(([name, color]) => (
              <div key={name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                <span className="text-[11px] text-gray-500">{name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category pie chart */}
      {categories && categories.data.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="text-base font-semibold mb-3">By Category</h2>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-40 h-40 sm:w-48 sm:h-48 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories.data}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                >
                  {categories.data.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => [`$${v}`, ""]} />
              </PieChart>
            </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5">
              {categories.data.slice(0, 6).map((d: any, i: number) => (
                <div key={d.category} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-[11px] text-gray-600 flex-1 truncate">{d.category}</span>
                  <span className="text-[11px] font-semibold">${d.total}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Daily trend */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Daily Trend</h2>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="text-xs px-2 py-1 rounded-lg border"
            style={{ borderColor: "var(--ios-separator)", color: "var(--ios-blue)" }}
          />
        </div>
        {trend && trend.data.length > 0 ? (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={trend.data.map((d: any) => ({ ...d, day: d.date.slice(8) }))}>
              <XAxis dataKey="day" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(v: any) => [`$${v}`, "Spent"]} />
              <Line type="monotone" dataKey="total" stroke="var(--ios-blue)" strokeWidth={2} dot={{ r: 3, fill: "var(--ios-blue)" }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-center py-8" style={{ color: "var(--ios-secondary)" }}>No data for this month</p>
        )}
      </div>

      {/* Top vendors */}
      {vendors && vendors.data.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="text-base font-semibold mb-3">Top Vendors</h2>
          <div className="space-y-2">
            {vendors.data.map((v: any, i: number) => {
              const max = vendors.data[0].total;
              const pct = (v.total / max) * 100;
              return (
                <div key={v.vendor}>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="font-medium truncate flex-1">{v.vendor}</span>
                    <span className="text-gray-500 ml-2">${v.total}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </>}
    </div>
  );
}
