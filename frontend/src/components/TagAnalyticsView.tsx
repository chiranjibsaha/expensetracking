"use client";

import { useState, useEffect, useRef } from "react";
import { getTagAnalytics, uploadTagImage } from "@/lib/api";
import type { TagAnalytics } from "@/lib/types";

const CATEGORY_COLORS: Record<string, string> = {
  Groceries: "#34C759",
  Restaurant: "#FF9500",
  Flight: "#007AFF",
  Hotel: "#5AC8FA",
  Transport: "#AF52DE",
  Utilities: "#FF3B30",
  Shopping: "#FF2D55",
  Healthcare: "#64D2FF",
  Entertainment: "#FFCC00",
  Subscriptions: "#FF6B35",
  Other: "#8E8E93",
};

function formatDateRange(from: string | null, to: string | null): string {
  if (!from && !to) return "";
  const fmt = (d: string) => {
    const date = new Date(d + "T00:00:00");
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };
  if (from && to) return `${fmt(from)} — ${fmt(to)}`;
  if (from) return `From ${fmt(from)}`;
  return `Until ${fmt(to!)}`;
}

function TagCard({ data, onImageUploaded }: { data: TagAnalytics; onImageUploaded: () => void }) {
  const { tag, total_spend, count, avg_per_day, by_category, by_person } = data;
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadTagImage(tag.id, file);
      onImageUploaded();
    } catch {
      alert("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const maxCatTotal = by_category.length > 0 ? by_category[0].total : 1;
  const apiBase = "/api";

  return (
    <div className="relative rounded-2xl overflow-hidden shadow-sm">
      {/* Background image */}
      {tag.image_path && (
        <div className="absolute inset-0">
          <img
            src={`${apiBase}${tag.image_path}`}
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-white" />
        </div>
      )}

      <div className={`relative ${tag.image_path ? "pt-8 pb-6" : "bg-white py-6"} px-5`}>
        {/* Tag name */}
        <h2
          className={`text-2xl font-bold tracking-tight ${tag.image_path ? "text-white" : "text-[var(--ios-text)]"}`}
        >
          {tag.name}
        </h2>

        {/* Description */}
        {tag.description && (
          <p className={`text-sm mt-1 ${tag.image_path ? "text-white/80" : "text-[var(--ios-secondary)]"}`}>
            {tag.description}
          </p>
        )}

        {/* Date range */}
        {(tag.date_from || tag.date_to) && (
          <p className={`text-xs mt-1.5 font-medium ${tag.image_path ? "text-white/70" : "text-[var(--ios-secondary)]"}`}>
            {formatDateRange(tag.date_from, tag.date_to)}
          </p>
        )}

        {/* Stats row */}
        <div className={`mt-5 ${tag.image_path ? "bg-white/90 backdrop-blur-sm" : "bg-[var(--ios-bg)]"} rounded-xl p-3`}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-bold text-[var(--ios-blue)]">${total_spend.toLocaleString()}</p>
              <p className="text-[10px] text-[var(--ios-secondary)] font-medium uppercase">Total</p>
            </div>
            <div>
              <p className="text-lg font-bold text-[var(--ios-text)]">{count}</p>
              <p className="text-[10px] text-[var(--ios-secondary)] font-medium uppercase">Expenses</p>
            </div>
            <div>
              <p className="text-lg font-bold text-[var(--ios-text)]">${avg_per_day.toFixed(0)}</p>
              <p className="text-[10px] text-[var(--ios-secondary)] font-medium uppercase">Avg/Day</p>
            </div>
          </div>
        </div>

        {/* Category breakdown */}
        {by_category.length > 0 && (
          <div className={`mt-4 ${tag.image_path ? "bg-white/90 backdrop-blur-sm" : "bg-[var(--ios-bg)]"} rounded-xl p-3`}>
            <p className="text-xs font-semibold text-[var(--ios-secondary)] uppercase tracking-wide mb-2">
              By Category
            </p>
            <div className="space-y-2">
              {by_category.slice(0, 5).map((cat) => (
                <div key={cat.category} className="flex items-center gap-2">
                  <span
                    className="text-[11px] font-semibold w-20 truncate"
                    style={{ color: CATEGORY_COLORS[cat.category] || "#8E8E93" }}
                  >
                    {cat.category}
                  </span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(cat.total / maxCatTotal) * 100}%`,
                        background: CATEGORY_COLORS[cat.category] || "#8E8E93",
                      }}
                    />
                  </div>
                  <span className="text-xs font-medium text-[var(--ios-text)] w-16 text-right">
                    ${cat.total.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Person breakdown */}
        {by_person.length > 0 && (
          <div className={`mt-3 ${tag.image_path ? "bg-white/90 backdrop-blur-sm" : "bg-[var(--ios-bg)]"} rounded-xl p-3`}>
            <p className="text-xs font-semibold text-[var(--ios-secondary)] uppercase tracking-wide mb-2">
              By Person
            </p>
            <div className="flex gap-3">
              {by_person.map((p) => (
                <div key={p.person} className="flex-1 text-center">
                  <p className="text-sm font-bold text-[var(--ios-text)]">${p.total.toLocaleString()}</p>
                  <p className="text-[10px] text-[var(--ios-secondary)] font-medium">{p.person}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Image upload button */}
        <div className="mt-4 flex justify-center">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="text-xs font-medium px-4 py-2 rounded-full transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{ background: "rgba(0,122,255,0.1)", color: "var(--ios-blue)" }}
          >
            {uploading ? "Uploading..." : tag.image_path ? "Change Background" : "Add Background Image"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TagAnalyticsView() {
  const [tagData, setTagData] = useState<TagAnalytics[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await getTagAnalytics();
      setTagData(res.data);
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="bg-white rounded-2xl shadow-sm h-48 animate-pulse" />
        ))}
      </div>
    );
  }

  if (tagData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-2">
        <p className="text-base font-semibold" style={{ color: "#1C1C1E" }}>
          No tags yet
        </p>
        <p className="text-sm text-center" style={{ color: "var(--ios-secondary)" }}>
          Create tags when adding expenses to track trips and events.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" style={{ scrollBehavior: "smooth" }}>
      {tagData.map((data) => (
        <TagCard key={data.tag.id} data={data} onImageUploaded={fetchData} />
      ))}
    </div>
  );
}
