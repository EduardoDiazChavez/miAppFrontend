"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { ApiError, apiRequest } from "@/src/features/auth/lib/api-client";

export type MonthlyMetric = "tickets" | "hours";

export type MonthlyDetailsSelection = {
  period: string;
  month: string;
  metric: MonthlyMetric;
  totalValue: number;
};

type MonthlyCompany = {
  organizationId: string;
  name: string;
  value: number;
};

type MonthlyDetailsResponse = {
  period: string;
  metric: MonthlyMetric;
  page: number;
  limit: number;
  total: number;
  companies: MonthlyCompany[];
};

type MonthlyDetailsDialogProps = {
  selection: MonthlyDetailsSelection;
  onClose: () => void;
};

const pageSize = 25;

export function MonthlyDetailsDialog({
  selection,
  onClose,
}: MonthlyDetailsDialogProps) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{
    requestKey: string;
    data: MonthlyDetailsResponse;
  } | null>(null);
  const [requestError, setRequestError] = useState<{
    requestKey: string;
    message: string;
  } | null>(null);
  const requestKey = `${selection.period}:${selection.metric}:${page}:${debouncedSearch}`;
  const currentResult = result?.requestKey === requestKey ? result.data : null;
  const currentError =
    requestError?.requestKey === requestKey ? requestError.message : "";
  const isLoading = !currentResult && !currentError;
  const isUpdating = isLoading || search.trim() !== debouncedSearch;
  const periodLabel = `${selection.month} ${selection.period.slice(0, 4)}`;
  const pageCount = currentResult
    ? Math.max(1, Math.ceil(currentResult.total / pageSize))
    : 1;
  const formatValue = (value: number) =>
    selection.metric === "tickets"
      ? new Intl.NumberFormat("es").format(value)
      : new Intl.NumberFormat("es", { maximumFractionDigits: 1 }).format(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      period: selection.period,
      metric: selection.metric,
      page: String(page),
      limit: String(pageSize),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);

    void apiRequest<MonthlyDetailsResponse>(
      `/tickets/summary/monthly-details?${params.toString()}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (active) {
          setResult({ requestKey, data: response });
          setRequestError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setRequestError({
            requestKey,
            message:
              requestError instanceof ApiError
                ? requestError.message
                : "No se pudo cargar el detalle mensual.",
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selection.period, selection.metric, page, debouncedSearch, requestKey]);

  const firstResult = currentResult?.total ? (page - 1) * pageSize + 1 : 0;
  const lastResult = currentResult
    ? Math.min(page * pageSize, currentResult.total)
    : 0;

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-[51] flex items-center justify-center p-3 sm:p-6">
          <Dialog.Popup className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl outline-none">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#002679]">
                  Detalle mensual · {periodLabel}
                </p>
                <Dialog.Title className="mt-1 text-xl font-semibold text-slate-900">
                  {selection.metric === "tickets" ? "Tickets por empresa" : "HH por empresa"}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-slate-500">
                  {selection.metric === "tickets"
                    ? `${formatValue(selection.totalValue)} tickets creados`
                    : `${formatValue(selection.totalValue)} HH transcurridas`}
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Cerrar detalle mensual"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#002679]"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </Dialog.Close>
            </header>

            <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
              <label htmlFor="monthly-company-search" className="mb-2 block text-sm font-medium text-slate-700">
                Buscar empresa
              </label>
              <Input
                id="monthly-company-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Escribe el nombre de una empresa"
                className="focus-visible:ring-[#002679]"
              />
              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
                <span>
                  {currentResult
                    ? `${currentResult.total} empresas`
                    : "Empresas del periodo"}
                </span>
                {isUpdating && currentResult && <span role="status">Actualizando…</span>}
              </div>
            </div>

            <div
              className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6"
              aria-live="polite"
              aria-busy={isUpdating}
            >
              {currentError ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                  {currentError}
                </p>
              ) : isLoading ? (
                <p className="py-8 text-center text-sm text-slate-500" role="status">
                  Cargando empresas…
                </p>
              ) : currentResult && currentResult.companies.length > 0 ? (
                <ol className="space-y-2">
                  {currentResult.companies.map((company, index) => (
                    <li
                      key={company.organizationId}
                      className="flex items-center gap-3 rounded-xl bg-[#F7F9FC] px-3 py-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8EEF8] text-xs font-semibold text-[#002679]">
                        {(page - 1) * pageSize + index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700" title={company.name}>
                        {company.name}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-[#002679]">
                        {selection.metric === "tickets"
                          ? `${formatValue(company.value)} tickets`
                          : `${formatValue(company.value)} HH`}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : currentResult ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  {search.trim()
                    ? "No se encontraron empresas con ese nombre."
                    : "No hay empresas con datos para este periodo."}
                </p>
              ) : null}
            </div>

            {currentResult && currentResult.total > 0 && (
              <footer className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 sm:px-6">
                <p className="text-xs text-slate-500">
                  {firstResult}–{lastResult} de {currentResult.total}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || isUpdating}
                    onClick={() => setPage((currentPage) => currentPage - 1)}
                    className="focus-visible:ring-[#002679]"
                  >
                    Anterior
                  </Button>
                  <span className="min-w-16 text-center text-xs text-slate-500">
                    {page} / {pageCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= pageCount || isUpdating}
                    onClick={() => setPage((currentPage) => currentPage + 1)}
                    className="focus-visible:ring-[#002679]"
                  >
                    Siguiente
                  </Button>
                </div>
              </footer>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
