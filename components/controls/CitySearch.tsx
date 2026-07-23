"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useAppStore } from "@/store/useAppStore";
import { useGeocodingSearch, type GeocodingResult } from "@/lib/api/weather";

function resultLabel(result: GeocodingResult) {
  return [result.name, result.admin1, result.country].filter(Boolean).join(", ");
}

export function CitySearch() {
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const requestFocus = useAppStore((s) => s.requestFocus);

  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLLabelElement>(null);

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  const { data: results = [], isFetching, isError } = useGeocodingSearch(debouncedQuery);
  const safeActiveIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function selectResult(result: GeocodingResult) {
    setSelectedLocation({ lat: result.latitude, lng: result.longitude, label: resultLabel(result) });
    requestFocus();
    setSearchQuery("");
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectResult(results[safeActiveIndex]);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  }

  const showDropdown = isOpen && debouncedQuery.trim().length >= 2;

  return (
    <label ref={containerRef} className="relative flex min-w-0 flex-1 items-center gap-2 text-ink-dim">
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <circle cx="8.5" cy="8.5" r="5.5" />
        <line x1="17" y1="17" x2="13" y2="13" />
      </svg>
      <span className="sr-only">Search a city</span>
      <input
        type="text"
        placeholder="Search a city"
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        aria-controls="city-search-listbox"
        className="w-full min-w-0 bg-transparent text-[15px] text-ink placeholder:text-ink-dim outline-none"
      />
      {showDropdown ? (
        <ul
          id="city-search-listbox"
          role="listbox"
          className="absolute left-0 top-full z-10 mt-2 max-h-72 w-80 max-w-[80vw] overflow-y-auto border border-hairline bg-panel py-1 shadow-lg scroll-thin"
        >
          {isFetching && results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ink-dim">Searching…</li>
          ) : isError ? (
            <li className="px-3 py-2 text-sm text-hazard-red">Search unavailable — check your connection</li>
          ) : results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ink-dim">No matches</li>
          ) : (
            results.map((result, i) => (
              <li key={result.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={i === safeActiveIndex}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectResult(result)}
                  className={`block w-full truncate px-3 py-2 text-left text-[14px] ${
                    i === safeActiveIndex ? "bg-white/[0.06] text-ink" : "text-ink-dim hover:text-ink"
                  }`}
                >
                  {resultLabel(result)}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </label>
  );
}
