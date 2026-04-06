import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

interface ModelGroup {
  label: string;
  models: readonly string[];
}

interface ModelSelectProps {
  value: string;
  onChange: (value: string) => void;
  groups: readonly ModelGroup[];
  className?: string;
  triggerClassName?: string;
  ariaLabel?: string;
}

export function ModelSelect({
  value,
  onChange,
  groups,
  className = "",
  triggerClassName = "",
  ariaLabel,
}: ModelSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [focusIdx, setFocusIdx] = useState(-1);

  const allModels = groups.flatMap((g) =>
    g.models.map((m) => ({ model: m, group: g.label }))
  );

  // Close on click-outside
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  // Scroll focused item into view
  useEffect(() => {
    if (!open || focusIdx < 0) return;
    const list = listRef.current;
    if (!list) return;
    const items = list.querySelectorAll("[data-model-item]");
    items[focusIdx]?.scrollIntoView({ block: "nearest" });
  }, [focusIdx, open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
        setFocusIdx(allModels.findIndex((m) => m.model === value));
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setFocusIdx((i) => Math.min(i + 1, allModels.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setFocusIdx((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (focusIdx >= 0 && focusIdx < allModels.length) {
          onChange(allModels[focusIdx].model);
          setOpen(false);
        }
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  };

  const handleSelect = (model: string) => {
    onChange(model);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`model-select-root ${className}`}>
      <button
        type="button"
        className={`model-select-trigger ${triggerClassName}`}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) setFocusIdx(allModels.findIndex((m) => m.model === value));
        }}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className="model-select-value">{value}</span>
        <ChevronDown
          size={14}
          className={`model-select-chevron${open ? " model-select-chevron--open" : ""}`}
        />
      </button>

      {open && (
        <div className="model-select-dropdown" ref={listRef} role="listbox">
          {groups.map((group, gi) => (
            <div key={group.label} className="model-select-group">
              {gi > 0 && <div className="model-select-separator" />}
              <div className="model-select-group-label">{group.label}</div>
              {group.models.map((model) => {
                const flatIdx = allModels.findIndex((m) => m.model === model);
                const isSelected = model === value;
                const isFocused = flatIdx === focusIdx;
                return (
                  <button
                    key={model}
                    type="button"
                    role="option"
                    data-model-item
                    aria-selected={isSelected}
                    className={`model-select-item${isFocused ? " model-select-item--focused" : ""}${isSelected ? " model-select-item--selected" : ""}`}
                    onClick={() => handleSelect(model)}
                    onMouseEnter={() => setFocusIdx(flatIdx)}
                  >
                    <span className="model-select-item-text">{model}</span>
                    {isSelected && <Check size={14} className="model-select-check" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
