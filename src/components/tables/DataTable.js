"use client";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { Card } from "@/components/ui/Primitives";
import { EmptyState } from "@/components/ui/Feedback";

export function Pagination({ page, pages, total, size, onPage }) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <div className="no-print flex flex-col items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm text-slate-500 sm:flex-row">
      <span>Menampilkan {from}-{to} dari {total} data</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Sebelumnya" disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-md border border-slate-200 p-1.5 enabled:hover:bg-slate-50 disabled:opacity-40">
          <Icon name="left" className="h-4 w-4" />
        </button>
        <span className="px-2">Hal. {page} / {pages}</span>
        <button type="button" aria-label="Berikutnya" disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-md border border-slate-200 p-1.5 enabled:hover:bg-slate-50 disabled:opacity-40">
          <Icon name="right" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// columns: [{ key, label, render?(row), className? }]
export default function DataTable({ columns, rows, rowKey, actions, pageSize = 10, emptyTitle, emptyDescription, emptyAction, paginate = true }) {
  const [page, setPage] = useState(1);
  const size = paginate ? pageSize : Math.max(rows.length, 1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const slice = rows.slice((current - 1) * size, current * size);

  return (
    <Card className="overflow-hidden">
      {rows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className={`px-4 py-3 font-medium ${c.className || ""}`}>{c.label}</th>
                ))}
                {actions && <th className="no-print px-4 py-3 text-right font-medium">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {slice.map((row) => (
                <tr key={rowKey(row)} className="transition-colors hover:bg-slate-50/70">
                  {columns.map((c) => (
                    <td key={c.key} className={`px-4 py-3 text-slate-700 ${c.className || ""}`}>
                      {c.render ? c.render(row) : (row[c.key] ?? "-")}
                    </td>
                  ))}
                  {actions && <td className="no-print px-4 py-2 text-right"><div className="inline-flex gap-0.5">{actions(row)}</div></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {paginate && <Pagination page={current} pages={pages} total={rows.length} size={size} onPage={setPage} />}
    </Card>
  );
}
