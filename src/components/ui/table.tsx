import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SortDir = "asc" | "desc";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  headerClassName?: string;
  align?: "left" | "right" | "center";
  hideBelow?: "md" | "lg" | "xl"; // responsive hiding
}

export type SortSpec<T> = { key: string; sortValue: (r: T) => string | number };

export function sortRows<T>(rows: T[], specs: SortSpec<T>[], sortKey: string | null, sortDir: SortDir): T[] {
  if (!sortKey) return rows;
  const spec = specs.find((c) => c.key === sortKey);
  if (!spec) return rows;
  const dir = sortDir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = spec.sortValue(a);
    const vb = spec.sortValue(b);
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
    return String(va).localeCompare(String(vb)) * dir;
  });
}

export function SortHeader({
  column,
  sortKey,
  sortDir,
  onSort,
  align = "left",
  className,
  children,
}: {
  column: Column<unknown>;
  sortKey: string | null;
  sortDir: SortDir;
  onSort: (key: string) => void;
  align?: "left" | "right" | "center";
  className?: string;
  children: ReactNode;
}) {
  const active = sortKey === column.key;
  const Icon = active ? (sortDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      onClick={() => onSort(column.key)}
      className={cn(
        "group inline-flex items-center gap-1 font-medium text-ink-2 transition-colors hover:text-ink",
        align === "right" && "flex-row-reverse",
        align === "center" && "justify-center",
        className,
      )}
    >
      {children}
      <Icon className={cn("h-3 w-3", active ? "text-signal" : "text-ink-3 opacity-0 group-hover:opacity-100")} />
    </button>
  );
}

export function DataTable<T>({
  columns,
  rows,
  sortKey,
  sortDir,
  onSort,
  onRowClick,
  empty,
  dense,
  rowClassName,
}: {
  columns: Column<T>[];
  rows: T[];
  sortKey: string | null;
  sortDir: SortDir;
  onSort: (key: string) => void;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  dense?: boolean;
  rowClassName?: (row: T) => string;
}) {
  return (
    <div className="overflow-x-auto thin-scroll">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-edge">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3 whitespace-nowrap",
                  col.align === "right" && "text-right",
                  col.align === "center" && "text-center",
                  col.hideBelow === "md" && "hidden md:table-cell",
                  col.hideBelow === "lg" && "hidden lg:table-cell",
                  col.hideBelow === "xl" && "hidden xl:table-cell",
                  col.headerClassName,
                )}
              >
                {col.sortValue ? (
                  <SortHeader column={col as Column<unknown>} sortKey={sortKey} sortDir={sortDir} onSort={onSort} align={col.align} className={cn(col.align === "right" && "flex-row-reverse")}>
                    {col.header}
                  </SortHeader>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-10">
                {empty ?? <div className="text-center text-sm text-ink-3">No results match the current filters.</div>}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={i}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-b border-edge/60 transition-colors last:border-0",
                  onRowClick && "cursor-pointer hover:bg-surface-2/60",
                  rowClassName?.(row),
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-3 py-2.5 text-[13px] text-ink-2 whitespace-nowrap",
                      dense && "py-2",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center",
                      col.hideBelow === "md" && "hidden md:table-cell",
                      col.hideBelow === "lg" && "hidden lg:table-cell",
                      col.hideBelow === "xl" && "hidden xl:table-cell",
                      col.className,
                    )}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function PageControls({
  page,
  pages,
  onPage,
  count,
  className,
}: {
  page: number;
  pages: number;
  onPage: (p: number) => void;
  count: number;
  className?: string;
}) {
  if (pages <= 1) return null;
  return (
    <div className={cn("flex items-center justify-between px-4 py-2.5", className)}>
      <span className="text-xs text-ink-3 tabular">{count} results</span>
      <div className="flex items-center gap-1">
        <button
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
          className="rounded-md border border-edge-strong bg-surface-2 px-2 py-1 text-xs text-ink-2 transition-colors hover:text-ink disabled:opacity-40"
        >
          Prev
        </button>
        <span className="px-2 font-mono text-xs text-ink-2 tabular">
          {page + 1} / {pages}
        </span>
        <button
          disabled={page >= pages - 1}
          onClick={() => onPage(page + 1)}
          className="rounded-md border border-edge-strong bg-surface-2 px-2 py-1 text-xs text-ink-2 transition-colors hover:text-ink disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
