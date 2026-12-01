"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";

export default function LuxuryDropdown({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  variant = "field", // "field" | "pill"
  searchable,
  disabled = false,
  id,
  ariaLabel,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hiIdx, setHiIdx] = useState(-1);
  const [coords, setCoords] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const normalizedOptions = useMemo(() => {
    return (options || []).map((opt) =>
      typeof opt === "object" && opt !== null
        ? opt
        : { value: opt, label: String(opt) }
    );
  }, [options]);

  const showSearch =
    searchable !== undefined ? searchable : normalizedOptions.length > 7;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter(
      (o) =>
        String(o.label || "").toLowerCase().includes(q) ||
        String(o.sub || "").toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  const selectedOpt = useMemo(() => {
    return normalizedOptions.find((o) => String(o.value) === String(value));
  }, [normalizedOptions, value]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = Math.min(320, normalizedOptions.length * 38 + 56);
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const menuWidth = Math.max(rect.width, variant === "pill" ? 210 : rect.width);
    const left = Math.min(
      Math.max(8, rect.left),
      window.innerWidth - menuWidth - 8
    );

    setCoords({
      left,
      width: menuWidth,
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
    });
  }, [normalizedOptions.length, variant]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    setQuery("");
    const selIndex = normalizedOptions.findIndex(
      (o) => String(o.value) === String(value)
    );
    setHiIdx(selIndex >= 0 ? selIndex : 0);

    const onScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);

    const onClickOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);

    if (showSearch) {
      setTimeout(() => searchRef.current?.focus(), 20);
    }

    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open, updatePosition, showSearch, normalizedOptions, value]);

  const handleSelect = (optValue) => {
    if (onChange) onChange(optValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHiIdx((i) => Math.min(filteredOptions.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHiIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredOptions[hiIdx]) {
        handleSelect(filteredOptions[hiIdx].value);
      }
    }
  };

  const menuPortal =
    open && coords && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            className="lux-dd-menu"
            role="listbox"
            style={{
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
            }}
            onKeyDown={handleKeyDown}
          >
            {showSearch && (
              <div className="lux-dd-search-box">
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Search..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHiIdx(0);
                  }}
                />
              </div>
            )}

            <div className="lux-dd-list">
              {filteredOptions.length === 0 ? (
                <div className="lux-dd-empty">No matching options</div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSel = String(opt.value) === String(value);
                  const isHi = idx === hiIdx;
                  return (
                    <button
                      key={`${String(opt.value)}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSel}
                      className={`lux-dd-opt ${isSel ? "is-sel" : ""} ${
                        isHi && !isSel ? "is-hi" : ""
                      }`}
                      onMouseEnter={() => setHiIdx(idx)}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSelect(opt.value);
                      }}
                    >
                      <span className="lux-dd-opt-main">
                        {opt.dot && (
                          <span
                            className="lux-dd-dot"
                            style={{ background: opt.dot }}
                          />
                        )}
                        <span className="lux-dd-opt-label">
                          {opt.label}
                          {opt.sub && (
                            <span className="lux-dd-opt-sub">{opt.sub}</span>
                          )}
                        </span>
                      </span>
                      {isSel && (
                        <svg
                          viewBox="0 0 24 24"
                          width="14"
                          height="14"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div
      className={`lux-dd-wrap ${variant === "pill" ? "is-pill" : ""} ${className}`}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) setOpen((o) => !o);
        }}
        onKeyDown={handleKeyDown}
        className={`lux-dd-trigger ${variant} ${open ? "is-open" : ""}`}
      >
        <span className={`lux-dd-val ${!selectedOpt ? "is-placeholder" : ""}`}>
          {selectedOpt?.dot && (
            <span
              className="lux-dd-dot"
              style={{ background: selectedOpt.dot }}
            />
          )}
          <span className="truncate">
            {selectedOpt ? selectedOpt.label : placeholder}
          </span>
        </span>
        <svg
          className="lux-dd-chev"
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {menuPortal}
    </div>
  );
}
