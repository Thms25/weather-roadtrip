"use client";

import { useState, useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { searchLocation, Location } from "@/lib/api";
import clsx from "clsx";

interface LocationSearchProps {
  label: string;
  onSelect: (location: Location) => void;
  className?: string;
  initialValue?: string;
}

export default function LocationSearch({
  label,
  onSelect,
  className,
  initialValue = "",
}: LocationSearchProps) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialValue) {
        setQuery(initialValue);
    }
  }, [initialValue]);

  useEffect(() => {
    if (query === initialValue && initialValue !== "") return;

    const timer = setTimeout(async () => {
      if (query.length > 2) {
        setIsLoading(true);
        const data = await searchLocation(query);
        setResults(data);
        setIsLoading(false);
        setIsOpen(true);
      } else {
        setResults([]);
        setIsOpen(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query, initialValue]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={clsx("relative", className)} ref={wrapperRef}>
      <label className="block text-sm font-medium text-muted mb-1">
        {label}
      </label>
      <div className="relative">
        <input
          type="text"
          className="w-full p-3 pl-10 bg-input-bg border border-card-border text-foreground rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder-muted/60"
          placeholder="Search city..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
             if (results.length > 0) setIsOpen(true);
          }}
        />
        <Search className="absolute left-3 top-3.5 text-muted w-5 h-5" />
        
        {isLoading && (
            <div className="absolute right-3 top-3.5">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-card border border-card-border rounded-lg shadow-xl max-h-60 overflow-y-auto text-foreground">
          {results.map((loc) => (
            <li
              key={loc.place_id}
              className="p-3 hover:bg-primary/10 cursor-pointer text-sm border-b last:border-b-0 border-card-border"
              onClick={() => {
                onSelect(loc);
                setQuery(loc.display_name.split(",")[0]); 
                setIsOpen(false);
              }}
            >
              {loc.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
