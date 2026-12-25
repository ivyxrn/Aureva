import * as React from "react";
import { Check, Loader2, MapPin, RotateCcw } from "lucide-react";
import {
  formatLocationDisplay,
  formatLocationSecondary,
  searchCities,
  type SelectedLocation,
} from "@/lib/location";
import { cn } from "@/lib/utils";

interface CityAutocompleteProps {
  id?: string;
  value: SelectedLocation | null;
  onChange: (location: SelectedLocation | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

const DEBOUNCE_MS = 300;
const MIN_QUERY_LEN = 2;

/**
 * Searchable city autocomplete powered by Open-Meteo Geocoding API.
 * Typing arbitrary text without selecting a result never produces a valid value;
 * editing the input after selection immediately clears the selected location.
 */
export function CityAutocomplete({
  id = "auth-city",
  value,
  onChange,
  placeholder = "Search your city",
  disabled = false,
}: CityAutocompleteProps) {
  const [query, setQuery] = React.useState(value ? formatLocationDisplay(value) : "");
  const [results, setResults] = React.useState<SelectedLocation[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [retryToken, setRetryToken] = React.useState(0);
  const [hasSearched, setHasSearched] = React.useState(false);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const listboxId = `${id}-listbox`;

  // Sync display text cleanly when parent resets selection to null (e.g. after signup/mode switch)
  React.useEffect(() => {
    if (!value && query !== "" && !open && !hasSearched) {
      setQuery("");
    }
    if (value) {
      const display = formatLocationDisplay(value);
      if (query !== display && !open) {
        setQuery(display);
      }
    }
    // Only react to external value changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Close dropdown on outside click
  React.useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Debounced geocoding fetch with request cancellation
  React.useEffect(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    const trimmed = query.trim();
    if (value && trimmed === formatLocationDisplay(value)) {
      setLoading(false);
      setFetchError(null);
      return;
    }

    if (trimmed.length < MIN_QUERY_LEN) {
      setResults([]);
      setLoading(false);
      setFetchError(null);
      setHasSearched(false);
      setHighlightedIndex(-1);
      return;
    }

    setLoading(true);
    setFetchError(null);
    const controller = new AbortController();
    abortRef.current = controller;

    const timer = window.setTimeout(() => {
      void searchCities(trimmed, controller.signal)
        .then((items) => {
          if (controller.signal.aborted) return;
          setResults(items);
          setHasSearched(true);
          setLoading(false);
          setHighlightedIndex(items.length > 0 ? 0 : -1);
          setOpen(true);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setResults([]);
          setHasSearched(true);
          setLoading(false);
          setHighlightedIndex(-1);
          setFetchError(
            err instanceof Error
              ? "Couldn't load city suggestions right now. Please check your connection and try again."
              : "Couldn't load city suggestions right now.",
          );
          setOpen(true);
        });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, retryToken, value]);

  const handleSelect = (loc: SelectedLocation) => {
    onChange(loc);
    setQuery(formatLocationDisplay(loc));
    setResults([]);
    setOpen(false);
    setFetchError(null);
    setHasSearched(false);
    setHighlightedIndex(-1);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setQuery(next);
    // Editing after selecting immediately invalidates the previous selection.
    if (value) {
      onChange(null);
    }
    if (next.trim().length >= MIN_QUERY_LEN) {
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (!open && results.length > 0) {
        e.preventDefault();
        setOpen(true);
        setHighlightedIndex(0);
        return;
      }
      if (results.length > 0) {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === "ArrowUp") {
      if (results.length > 0 && open) {
        e.preventDefault();
        setHighlightedIndex(
          (prev) => (prev - 1 + results.length) % results.length,
        );
      }
    } else if (e.key === "Enter") {
      if (open && highlightedIndex >= 0 && results[highlightedIndex]) {
        e.preventDefault();
        handleSelect(results[highlightedIndex]!);
      } else if (open && !value) {
        // Prevent submitting an unselected partial city query accidentally
        e.preventDefault();
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const showDropdown =
    open &&
    !value &&
    (loading || fetchError !== null || hasSearched || results.length > 0);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            showDropdown && highlightedIndex >= 0
              ? `${id}-option-${highlightedIndex}`
              : undefined
          }
          autoComplete="off"
          required
          disabled={disabled}
          value={query}
          onChange={handleInputChange}
          onFocus={() => {
            if (!value && query.trim().length >= MIN_QUERY_LEN) {
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "mt-1.5 w-full rounded-xl border border-foreground/15 bg-white/88 px-4 py-3 pr-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-white disabled:opacity-60",
            value && "border-[#535B3D]/45",
          )}
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-[calc(50%+3px)] -translate-y-1/2"
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          ) : value ? (
            <Check className="size-4 stroke-[2] text-[#535B3D]" />
          ) : (
            <MapPin className="size-3.5 stroke-[1.6] text-muted-foreground/75" />
          )}
        </span>
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="City suggestions"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-white/85 bg-[#FBF8F3]/96 p-1.5 shadow-[0_18px_42px_rgba(29,25,22,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl sm:left-auto sm:min-w-[270px]"
        >
          {loading ? (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Searching cities...
            </div>
          ) : fetchError ? (
            <div className="space-y-2 px-3 py-2.5 text-xs text-destructive">
              <p className="leading-relaxed">{fetchError}</p>
              <button
                type="button"
                onClick={() => setRetryToken((t) => t + 1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-foreground/15 bg-white/85 px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-white"
              >
                <RotateCcw className="size-3" />
                Retry
              </button>
            </div>
          ) : results.length > 0 ? (
            results.map((loc, idx) => {
              const active = idx === highlightedIndex;
              const secondary = formatLocationSecondary(loc);
              return (
                <button
                  key={`${loc.city}-${loc.state ?? ""}-${loc.country_code}-${loc.latitude}`}
                  id={`${id}-option-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    // Prevent input blur before selection fires
                    e.preventDefault();
                    handleSelect(loc);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors",
                    active
                      ? "bg-[#535B3D]/14 text-foreground"
                      : "text-foreground/90 hover:bg-[#535B3D]/8",
                  )}
                >
                  <MapPin className="mt-0.5 size-3.5 shrink-0 stroke-[1.6] text-[#535B3D]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium leading-tight">
                      {loc.city}
                    </span>
                    {secondary && (
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {secondary}
                      </span>
                    )}
                  </span>
                </button>
              );
            })
          ) : (
            <p className="px-3 py-3 text-xs text-muted-foreground">
              No matching cities found. Try another spelling.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
