"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { CarPoster } from "@/components/car-poster";
import { MakeMonogram } from "@/components/search/make-monogram";
import {
  cleanSearchQuery,
  MIN_QUERY_LENGTH,
  modelResultDetails,
  searchPageHref,
  searchResultHref,
} from "@/components/search/search-result";
import { StarRating } from "@/components/star-rating";
import { cn } from "@/lib/cn";
// Type-only import: erased when compiled, so none of the server code ends up in the browser.
import type { ModelYearResult, SearchResponse, SearchResult } from "@/lib/data/search";
import { formatRating, pluralize } from "@/lib/format";

/** Wait this long after the last keystroke before asking the server for suggestions. */
const DEBOUNCE_MS = 150;

type Size = "sm" | "lg";

const SIZES: Record<Size, { input: string; icon: string; panel: string }> = {
  // The header's compact pill. From tablet width up the suggestions get more room than the box.
  sm: {
    input: "h-9 pl-9 pr-4 text-sm",
    icon: "left-3 size-4",
    panel: "inset-x-0 md:left-auto md:w-[26rem]",
  },
  // The big box at the top of /search.
  lg: {
    input: "h-12 pl-12 pr-5 text-base",
    icon: "left-4 size-5",
    panel: "inset-x-0",
  },
};

/** One row of the list: a result, or the closing "See all results" row (result: null). */
type Option = { id: string; href: string; result: SearchResult | null };

/** The last suggestions the server sent, and the query they answer. */
type Fetched = { query: string; results: SearchResult[] };

/**
 * Site-wide search with suggestions as you type. It follows the ARIA "combobox" pattern: the text
 * box (role="combobox") controls a list (role="listbox"), and the highlighted suggestion is
 * announced through aria-activedescendant while focus stays in the text box.
 *
 * Keys: Up/Down move through the suggestions, Enter opens the highlighted one (or the full
 * results page), Escape closes the list (or clears the box when the list is already closed).
 *
 * Underneath it's a plain <form action="/search">, so without JavaScript Enter still opens
 * /search?q=….
 */
export function SearchBox({
  className,
  defaultValue = "",
  size = "sm",
}: {
  className?: string;
  /** Starting text, e.g. the current query on /search. */
  defaultValue?: string;
  size?: Size;
}) {
  const router = useRouter();
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listboxId = `${baseId}-listbox`;
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [fetched, setFetched] = useState<Fetched | null>(null);
  const [failedQuery, setFailedQuery] = useState<string | null>(null);

  // The rest is worked out from that state on every render rather than stored separately.
  const q = cleanSearchQuery(query);
  const canSearch = q.length >= MIN_QUERY_LENGTH;
  const fresh = fetched !== null && fetched.query === q;
  const failed = !fresh && failedQuery === q;
  const loading = canSearch && !fresh && !failed;
  const expanded = open && canSearch;

  // While new suggestions load, keep showing the previous ones if they answer a related query
  // ("mx" → "mx5"), so the list doesn't flicker on every keystroke.
  const related = fetched !== null && isRelated(fetched.query, q);
  const results = canSearch && !failed && related && fetched ? fetched.results : [];

  const options: Option[] =
    results.length > 0
      ? [
          ...results.map((result, index) => ({
            id: `${listboxId}-${index}`,
            href: searchResultHref(result),
            result,
          })),
          { id: `${listboxId}-all`, href: searchPageHref(q), result: null },
        ]
      : [];
  const activeOption = expanded ? options[activeIndex] : undefined;
  const activeId = activeOption?.id;

  // Ask the server once typing pauses, and cancel any request that a newer query has replaced.
  useEffect(() => {
    if (!open || !canSearch || fresh || failed) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error(`Search failed with status ${response.status}`);
          const body = (await response.json()) as SearchResponse;
          setFetched({ query: q, results: body.results });
          setActiveIndex(-1);
        })
        .catch(() => {
          // An aborted request was replaced by a newer one: that's not a failure.
          if (!controller.signal.aborted) setFailedQuery(q);
        });
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, canSearch, fresh, failed, q]);

  // Close the list when someone clicks or taps anywhere outside the search box.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!formRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  // Keep the highlighted suggestion in view when the list has to scroll (small screens).
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  function close() {
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur(); // also puts the on-screen keyboard away on phones
  }

  /** Opens a make, model or car page. The box empties: that search is done. */
  function openResult(href: string) {
    close();
    setQuery("");
    router.push(href);
  }

  /** Opens the full results page, keeping the words in the box. */
  function openResultsPage() {
    if (!q) return;
    close();
    router.push(searchPageHref(q));
  }

  function choose(option: Option) {
    if (option.result) openResult(option.href);
    else openResultsPage();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // JavaScript is running, so navigate without a full page load
    if (activeOption) choose(activeOption);
    else openResultsPage();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value);
    setActiveIndex(-1);
    setOpen(true);
  }

  function handleFocus() {
    setFailedQuery(null); // coming back to the box gives a failed search another go
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!canSearch) return;
      event.preventDefault(); // otherwise the text cursor jumps to the start or end
      if (!expanded) {
        setOpen(true);
        return;
      }
      if (options.length === 0) return;
      const last = options.length - 1;
      const down = event.key === "ArrowDown";
      setActiveIndex((index) => {
        if (down) return index >= last ? 0 : index + 1;
        return index <= 0 ? last : index - 1;
      });
    } else if (event.key === "Escape") {
      if (expanded) {
        event.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
      } else if (query) {
        event.preventDefault();
        setQuery("");
      }
    }
  }

  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    // Focus has left the search box altogether (Tab, for example): close the list.
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  // What the list says when there are no suggestions to show, and what screen readers hear.
  let message: ReactNode = null;
  let announcement = "";
  if (expanded) {
    if (failed) {
      message = "Couldn't load suggestions. Press Enter to search anyway.";
      announcement = "Suggestions couldn't load.";
    } else if (results.length === 0 && loading) {
      message = (
        <span className="flex items-center gap-2">
          <Spinner className="size-4 text-ink-400" />
          Searching…
        </span>
      );
    } else if (results.length === 0 && fresh) {
      message = (
        <>
          <span className="block font-medium text-ink-100">No cars match “{q}”</span>
          <span className="mt-1 block text-xs text-ink-400">
            Try a model name, a nickname like “miata”, or add a year: “2014 civic”.
          </span>
        </>
      );
      announcement = "No cars match.";
    } else if (fresh) {
      announcement = `${pluralize(results.length, "suggestion")} available.`;
    }
  }

  const styles = SIZES[size];

  return (
    <form
      ref={formRef}
      action="/search"
      role="search"
      onSubmit={handleSubmit}
      onBlur={handleBlur}
      className={cn("relative", className)}
    >
      <label htmlFor={inputId} className="sr-only">
        Search cars
      </label>
      <div className="relative">
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-400",
            styles.icon,
          )}
        >
          {expanded && loading ? (
            <Spinner className="size-full" />
          ) : (
            <SearchIcon className="size-full" />
          )}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          name="q"
          type="search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Search make, model or year…"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          className={cn(
            "w-full rounded-full bg-ink-800 text-ink-50 ring-1 ring-ink-700 ring-inset placeholder:text-ink-500 focus:ring-2 focus:ring-accent focus:outline-none",
            styles.input,
          )}
        />
      </div>

      <div
        className={cn(
          "absolute top-full z-50 mt-2 max-h-[min(28rem,70vh)] overflow-y-auto overscroll-contain rounded-xl bg-ink-850 p-1.5 shadow-2xl ring-1 shadow-black/50 ring-ink-700",
          styles.panel,
          !expanded && "hidden",
        )}
        // Keeps focus in the text box when a suggestion is clicked or tapped, so the list
        // doesn't close (on blur) before the click lands.
        onMouseDown={(event) => event.preventDefault()}
      >
        {message && <div className="px-3 py-2.5 text-sm text-ink-300">{message}</div>}
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Suggestions"
          className={cn(options.length === 0 && "hidden")}
        >
          {options.map((option, index) => (
            <li
              key={option.id}
              id={option.id}
              role="option"
              aria-selected={index === activeIndex}
              onClick={() => choose(option)}
              onMouseMove={() => {
                if (index !== activeIndex) setActiveIndex(index);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors",
                index === activeIndex && "bg-ink-700/80",
              )}
            >
              {option.result ? <Suggestion result={option.result} /> : <SeeAllRow query={q} />}
            </li>
          ))}
        </ul>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </form>
  );
}

/** One suggestion: a monogram or a small poster, the name, and what kind of thing it is. */
function Suggestion({ result }: { result: SearchResult }) {
  if (result.kind === "make") {
    return (
      <>
        <MakeMonogram name={result.makeName} className="w-12 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink-50">{result.makeName}</span>
          <span className="block text-xs text-ink-400">Make</span>
        </span>
      </>
    );
  }

  return (
    <>
      <CarPoster
        variant="thumb"
        makeName={result.makeName}
        modelName={result.modelName}
        year={result.kind === "model_year" ? result.year : undefined}
        vehicleType={result.vehicleType}
        className="w-12 shrink-0"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink-50">
          {result.kind === "model_year" && `${result.year} `}
          {result.makeName} {result.modelName}
        </span>
        {result.kind === "model" ? (
          <span className="block truncate text-xs text-ink-400">
            {modelResultDetails(result) || "Model"}
          </span>
        ) : (
          <ModelYearDetails result={result} />
        )}
      </span>
    </>
  );
}

/** Stars, the average and the owner count for a model-year suggestion. */
function ModelYearDetails({ result }: { result: ModelYearResult }) {
  return (
    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
      {result.ratingAvg === null ? (
        <span>No ratings yet</span>
      ) : (
        <>
          <StarRating rating={result.ratingAvg} size="xs" />
          {/* The stars already say "Rated 4.5 out of 5" to screen readers. */}
          <span aria-hidden="true" className="font-medium text-ink-200 tabular-nums">
            {formatRating(result.ratingAvg)}
          </span>
        </>
      )}
      {result.ownerCount > 0 && (
        <>
          <span aria-hidden="true" className="text-ink-600">
            ·
          </span>
          <span>{pluralize(result.ownerCount, "owner")}</span>
        </>
      )}
    </span>
  );
}

function SeeAllRow({ query }: { query: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="flex aspect-[4/3] w-12 shrink-0 items-center justify-center rounded-md bg-ink-800 text-ink-300 ring-1 ring-ink-700 ring-inset"
      >
        <SearchIcon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-ink-300">
        See all results for <span className="font-medium text-ink-50">“{query}”</span>
      </span>
    </>
  );
}

/** "mx" and "mx5" are related (one starts with the other); "mx5" and "civic" aren't. */
function isRelated(a: string, b: string): boolean {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x.startsWith(y) || y.startsWith(x);
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <circle cx="8.5" cy="8.5" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="m12.6 12.6 4.4 4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("animate-spin", className)}>
      <circle
        cx="10"
        cy="10"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2"
      />
      <path
        d="M17 10a7 7 0 0 0-7-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
