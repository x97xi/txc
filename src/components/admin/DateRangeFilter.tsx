import React from "react";
import { Filter } from "lucide-react";

export type DateRange = "all" | "today" | "yesterday" | "7days" | "30days" | "custom";

export interface DateFilterState {
  range: DateRange;
  fromDate: string;
  toDate: string;
  fromTime: string;
  toTime: string;
}

export const defaultDateFilter: DateFilterState = {
  range: "all",
  fromDate: "",
  toDate: "",
  fromTime: "",
  toTime: "",
};

const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

export function applyDateFilter<T>(items: T[], state: DateFilterState, getDate: (i: T) => Date | null): T[] {
  if (state.range === "all") return items;
  const now = new Date();
  let from = new Date(0);
  let to = new Date(8640000000000000);

  if (state.range === "today") {
    from = startOfDay(now);
  } else if (state.range === "yesterday") {
    const y = new Date(now); y.setDate(y.getDate() - 1);
    from = startOfDay(y); to = startOfDay(now);
  } else if (state.range === "7days") {
    const s = new Date(now); s.setDate(s.getDate() - 7); from = s;
  } else if (state.range === "30days") {
    const s = new Date(now); s.setDate(s.getDate() - 30); from = s;
  } else if (state.range === "custom") {
    if (state.fromDate) {
      const f = new Date(state.fromDate);
      if (state.fromTime) {
        const [h, m] = state.fromTime.split(":").map(Number);
        f.setHours(h || 0, m || 0, 0, 0);
      }
      from = f;
    }
    if (state.toDate) {
      const t = new Date(state.toDate);
      if (state.toTime) {
        const [h, m] = state.toTime.split(":").map(Number);
        t.setHours(h || 0, m || 0, 59, 999);
      } else {
        t.setHours(23, 59, 59, 999);
      }
      to = t;
    }
  }

  return items.filter((it) => {
    const d = getDate(it);
    return d && d >= from && d <= to;
  });
}

const Pill: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition whitespace-nowrap ${
      active ? "bg-emerald-500 text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
    }`}
  >
    {children}
  </button>
);

const DateRangeFilter: React.FC<{
  value: DateFilterState;
  onChange: (v: DateFilterState) => void;
}> = ({ value, onChange }) => {
  const set = (patch: Partial<DateFilterState>) => onChange({ ...value, ...patch });

  return (
    <div className="p-3 rounded-2xl bg-white/5 border border-white/10 mb-4 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-white/40 flex-shrink-0" />
        {(["all", "today", "yesterday", "7days", "30days", "custom"] as DateRange[]).map((r) => (
          <Pill key={r} active={value.range === r} onClick={() => set({ range: r })}>
            {r === "all" ? "All" : r === "today" ? "Today" : r === "yesterday" ? "Yesterday" :
             r === "7days" ? "7 Days" : r === "30days" ? "30 Days" : "Custom"}
          </Pill>
        ))}
      </div>
      {value.range === "custom" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/5">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-white/40 mb-1">From date</label>
            <input type="date" value={value.fromDate} onChange={(e) => set({ fromDate: e.target.value })}
              className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white" />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-white/40 mb-1">From time</label>
            <input type="time" value={value.fromTime} onChange={(e) => set({ fromTime: e.target.value })}
              className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white" />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-white/40 mb-1">To date</label>
            <input type="date" value={value.toDate} onChange={(e) => set({ toDate: e.target.value })}
              className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white" />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-white/40 mb-1">To time</label>
            <input type="time" value={value.toTime} onChange={(e) => set({ toTime: e.target.value })}
              className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white" />
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangeFilter;
