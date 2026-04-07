"use client";

import { useState, useEffect, useRef } from "react";
import type { Tag } from "@/lib/types";
import { getTags, createTag } from "@/lib/api";

interface TagSelectorProps {
  selectedTagIds: number[];
  onChange: (ids: number[]) => void;
}

export default function TagSelector({ selectedTagIds, onChange }: TagSelectorProps) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newFrom, setNewFrom] = useState("");
  const [newTo, setNewTo] = useState("");
  const [creating, setCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getTags().then(setTags).catch(() => {});
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    if (showDropdown) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showDropdown]);

  const selectedTags = tags.filter((t) => selectedTagIds.includes(t.id));
  const availableTags = tags.filter((t) => !selectedTagIds.includes(t.id));

  const toggleTag = (id: number) => {
    if (selectedTagIds.includes(id)) {
      onChange(selectedTagIds.filter((tid) => tid !== id));
    } else {
      onChange([...selectedTagIds, id]);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const tag = await createTag({
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        date_from: newFrom || undefined,
        date_to: newTo || undefined,
      });
      setTags((prev) => [tag, ...prev]);
      onChange([...selectedTagIds, tag.id]);
      setNewName("");
      setNewDesc("");
      setNewFrom("");
      setNewTo("");
      setShowCreate(false);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to create tag");
    } finally {
      setCreating(false);
    }
  };

  const formatDateRange = (t: Tag) => {
    if (!t.date_from && !t.date_to) return "";
    const fmt = (d: string) => {
      const [y, m, day] = d.split("-");
      return `${parseInt(m)}/${parseInt(day)}/${y}`;
    };
    if (t.date_from && t.date_to) return `${fmt(t.date_from)} - ${fmt(t.date_to)}`;
    if (t.date_from) return `From ${fmt(t.date_from)}`;
    return `Until ${fmt(t.date_to!)}`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-xs font-medium text-[var(--ios-secondary)] mb-1.5">
        Tags
      </label>

      {/* Selected tags as pills */}
      <div className="flex flex-wrap gap-1.5 mb-2">
        {selectedTags.map((t) => (
          <span
            key={t.id}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--ios-blue)]/10 text-[var(--ios-blue)] text-xs font-medium rounded-full"
          >
            {t.name}
            <button
              type="button"
              onClick={() => toggleTag(t.id)}
              className="ml-0.5 hover:text-red-500"
            >
              x
            </button>
          </span>
        ))}
      </div>

      {/* Dropdown trigger */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => { setShowDropdown(!showDropdown); setShowCreate(false); }}
          className="flex-1 text-left px-3 py-2.5 bg-white rounded-xl border border-[var(--ios-separator)] text-sm text-[var(--ios-secondary)]"
        >
          {selectedTagIds.length === 0 ? "Select tags..." : "Add more tags..."}
        </button>
        <button
          type="button"
          onClick={() => { setShowCreate(!showCreate); setShowDropdown(false); }}
          className="px-3 py-2.5 bg-[var(--ios-blue)] text-white rounded-xl text-sm font-semibold"
        >
          +
        </button>
      </div>

      {/* Dropdown list */}
      {showDropdown && availableTags.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white rounded-xl border border-[var(--ios-separator)] shadow-lg max-h-48 overflow-y-auto">
          {availableTags.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTag(t.id)}
              className="w-full text-left px-3 py-2.5 hover:bg-[var(--ios-bg)] border-b border-[var(--ios-separator)] last:border-b-0"
            >
              <div className="text-sm font-medium text-[var(--ios-text)]">{t.name}</div>
              {(t.date_from || t.date_to) && (
                <div className="text-xs text-[var(--ios-secondary)]">{formatDateRange(t)}</div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Create new tag form */}
      {showCreate && (
        <div className="mt-2 p-3 bg-[var(--ios-bg)] rounded-xl border border-[var(--ios-separator)] space-y-2">
          <input
            type="text"
            placeholder="Tag name (e.g. Italy 2026)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full px-3 py-2 bg-white rounded-lg border border-[var(--ios-separator)] text-sm"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-3 py-2 bg-white rounded-lg border border-[var(--ios-separator)] text-sm"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={newFrom}
              onChange={(e) => setNewFrom(e.target.value)}
              className="flex-1 px-3 py-2 bg-white rounded-lg border border-[var(--ios-separator)] text-sm"
              placeholder="From"
            />
            <input
              type="date"
              value={newTo}
              onChange={(e) => setNewTo(e.target.value)}
              className="flex-1 px-3 py-2 bg-white rounded-lg border border-[var(--ios-separator)] text-sm"
              placeholder="To"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="flex-1 py-2 text-sm text-[var(--ios-secondary)] bg-white rounded-lg border border-[var(--ios-separator)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newName.trim() || creating}
              className="flex-1 py-2 text-sm text-white bg-[var(--ios-blue)] rounded-lg font-semibold disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
