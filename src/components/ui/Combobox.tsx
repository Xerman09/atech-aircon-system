"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface ComboboxProps {
  label: string;
  /** Text for the "no filter" option and the trigger when nothing is selected. */
  allLabel: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Shown instead of the options while they load. */
  loading?: boolean;
  placeholder?: string;
  /** Display text for each option value, e.g. { past_due: "Past due" }. Values without an entry show as-is. */
  optionLabels?: Record<string, string>;
}

/**
 * Searchable select (ARIA combobox inside a popover). Every dropdown on the platform uses this instead of
 * a native <select>. Keyboard: Enter/Space/ArrowDown opens, arrows move, Enter selects, Escape closes.
 */
export function Combobox({
  label,
  allLabel,
  options,
  value,
  onChange,
  disabled,
  loading,
  placeholder = "Type to filter",
  optionLabels,
}: ComboboxProps) {
  const labelFor = (v: string) => optionLabels?.[v] ?? v;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Incremented to move focus back to the trigger after the list closes (kept out of event handlers).
  const [focusTick, setFocusTick] = useState(0);

  useEffect(() => {
    if (focusTick > 0) triggerRef.current?.focus();
  }, [focusTick]);

  const items = useMemo(() => {
    const f = filter.trim().toLocaleLowerCase();
    const text = (o: string) => optionLabels?.[o] ?? o;
    const matched = f ? options.filter((o) => text(o).toLocaleLowerCase().includes(f)) : options;
    return [{ value: "", label: allLabel }, ...matched.map((o) => ({ value: o, label: text(o) }))];
  }, [options, filter, allLabel, optionLabels]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function openList() {
    setFilter("");
    setActive(Math.max(0, items.findIndex((i) => i.value === value)));
    setOpen(true);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) setFocusTick((t) => t + 1);
  }

  function choose(v: string) {
    onChange(v);
    close();
  }

  function onInputKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = items[active];
      if (item) choose(item.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      close(false);
    }
  }

  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;

  return (
    <div ref={rootRef} className="relative flex flex-col gap-2">
      <span id={`${id}-label`} className="title-4 text-fg">
        {label}
      </span>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openList();
          }
        }}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-left body-3 text-fg transition-colors duration-300 ease-base hover:bg-surface-muted disabled:opacity-50"
      >
        <span id={`${id}-value`} className={`truncate ${value ? "" : "text-fg-muted"}`}>
          {value ? labelFor(value) : allLabel}
        </span>
        <ChevronDown aria-hidden="true" className={`size-5 shrink-0 text-fg-muted transition-transform duration-500 ease-base ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-40 mt-2 w-full min-w-64 overflow-hidden rounded-xl border border-border bg-surface shadow-[0_12px_32px_rgb(15_41_74/0.12)]">
          <div className="relative border-b border-border p-2">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-fg-muted" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={`Filter ${label.toLowerCase()}`}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={items[active] ? optionId(active) : undefined}
              value={filter}
              placeholder={placeholder}
              onChange={(e) => {
                setFilter(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              className="min-h-11 w-full rounded-lg bg-surface-muted py-2 pr-10 pl-8 body-3 text-fg placeholder:text-fg-muted focus-visible:outline-2"
            />
            {filter && (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => {
                  setFilter("");
                  inputRef.current?.focus();
                }}
                className="absolute top-1/2 right-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>
          <ul id={listId} role="listbox" aria-label={label} className="max-h-64 overflow-y-auto p-1">
            {loading ? (
              <li className="px-3 py-2 body-6 text-fg-muted" aria-live="polite">
                Loading options
              </li>
            ) : (
              items.map((item, i) => {
                const selected = item.value === value;
                return (
                  <li
                    key={`${item.value}-${i}`}
                    id={optionId(i)}
                    role="option"
                    aria-selected={selected}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => choose(item.value)}
                    onPointerMove={() => setActive(i)}
                    className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 body-6 ${i === active ? "bg-surface-muted text-fg" : "text-fg"}`}
                  >
                    <span className="truncate">{item.label}</span>
                    {selected && <Check aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />}
                  </li>
                );
              })
            )}
            {!loading && items.length === 1 && filter && (
              <li className="px-3 py-2 body-6 text-fg-muted" role="presentation">
                No matches for &ldquo;{filter}&rdquo;
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
