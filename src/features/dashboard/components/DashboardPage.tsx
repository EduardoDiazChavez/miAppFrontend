"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { ApiError, apiRequest } from "@/src/features/auth/lib/api-client";
import { Plus } from "lucide-react";
import { StatCard } from "./StatCard";
import {
  MonthlyDetailsDialog,
  type MonthlyDetailsSelection,
  type MonthlyMetric,
} from "./MonthlyDetailsDialog";
import { TicketTable } from "./TicketTable";
import { SessionBar } from "@/src/features/auth/components/SessionBar";

type MonthlySummary = {
  key: string;
  month: string;
  tickets: number;
  hours: number;
};

type DashboardSummary = {
  total: number;
  active: number;
  closed: number;
  organizations: number;
  clientStats: Array<{ name: string; tickets: number }>;
  monthly: MonthlySummary[];
};

type DashboardSummaryResponse = Omit<DashboardSummary, "monthly"> & {
  monthly?: Array<{
    key?: string;
    month: string;
    tickets: number;
    hours: number;
  }>;
};

export function DashboardPage() {
  const [activeView, setActiveView] = useState<"tickets" | "metrics">("tickets");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [monthlyDetailsSelection, setMonthlyDetailsSelection] =
    useState<MonthlyDetailsSelection | null>(null);

  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      try {
        const result = await apiRequest<DashboardSummaryResponse>("/tickets/summary");
        if (active) {
          const currentDate = new Date();
          const monthly = (Array.isArray(result.monthly) ? result.monthly : []).map(
            (month, index): MonthlySummary => {
              const fallbackDate = new Date(
                currentDate.getUTCFullYear(),
                index,
                1,
              );
              const key =
                typeof month.key === "string" && month.key.length > 0
                  ? month.key
                  : `${fallbackDate.getFullYear()}-${String(fallbackDate.getMonth() + 1).padStart(2, "0")}`;
              return {
                ...month,
                key,
              };
            },
          );
          setSummary({ ...result, monthly });
          setSummaryError("");
        }
      } catch (error) {
        if (active) {
          setSummaryError(
            error instanceof ApiError
              ? error.message
              : "No se pudieron cargar las métricas.",
          );
        }
      }
    };

    void loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const dashboardStats = [
    { label: "Tickets activos", value: String(summary?.active ?? "—"), change: "Abiertos o en seguimiento" },
    { label: "Clientes activos", value: String(summary?.organizations ?? "—"), change: "Organizaciones" },
    { label: "Tickets cerrados", value: String(summary?.closed ?? "—"), change: "Con estado cerrado" },
  ];
  const maxMonthlyTickets = Math.max(1, ...(summary?.monthly.map((month) => month.tickets) ?? [1]));
  const maxMonthlyHours = Math.max(1, ...(summary?.monthly.map((month) => month.hours) ?? [1]));
  const maxClientTickets = Math.max(1, ...(summary?.clientStats.map((client) => client.tickets) ?? [1]));
  const formatHours = (hours: number) =>
    new Intl.NumberFormat("es", { maximumFractionDigits: 1 }).format(hours);
  const openMonthlyDetails = (month: MonthlySummary, metric: MonthlyMetric) => {
    setMonthlyDetailsSelection({
      period: month.key,
      month: month.month,
      metric,
      totalValue: metric === "tickets" ? month.tickets : month.hours,
    });
  };

  return (
    <main className="min-h-screen bg-[#F3F6FB] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto w-full min-w-0 max-w-7xl">
        <header className="flex flex-col gap-5 border-b border-slate-300/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#002679]">Espacio de trabajo</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#002679]">Operación de tickets</h1>
            <div className="mt-3 h-0.5 w-12 rounded-full bg-[#EB7700]" aria-hidden="true" />
          </div>
          <SessionBar />
        </header>

        <nav aria-label="Vistas del espacio de trabajo" className="my-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={activeView} onValueChange={(value) => setActiveView(value as "tickets" | "metrics")} className="w-full sm:w-auto">
            <TabsList className="w-full justify-start rounded-xl border-slate-200 bg-[#F3F6FA] sm:w-auto">
              <TabsTrigger value="tickets" className="flex-1 text-slate-600 focus-visible:ring-[#002679] data-[state=active]:bg-[#002679] data-[state=active]:text-white data-[state=active]:shadow-sm sm:flex-none">Tickets</TabsTrigger>
              <TabsTrigger value="metrics" className="flex-1 text-slate-600 focus-visible:ring-[#002679] data-[state=active]:bg-[#002679] data-[state=active]:text-white data-[state=active]:shadow-sm sm:flex-none">Métricas</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button asChild className="h-11 w-full rounded-xl bg-[#002679] px-5 font-semibold text-white shadow-sm hover:bg-[#001d5c] sm:w-auto">
            <Link href="/tickets/new">
              <Plus aria-hidden="true" className="h-4 w-4" />
              Nuevo ticket
            </Link>
          </Button>
        </nav>

        {activeView === "tickets" ? (
          <section className="space-y-4">
            <TicketTable />
          </section>
        ) : (
          <>
            {summaryError && (
              <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                {summaryError}
              </p>
            )}
            <section className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3 md:gap-4">
              {dashboardStats.map((stat) => (
                <StatCard
                  key={stat.label}
                  label={stat.label}
                  value={stat.value}
                  change={stat.change}
                />
              ))}
            </section>

            <section className="mt-6 grid min-w-0 gap-4 sm:mt-8 sm:gap-6">
              <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5">
                  <p className="text-sm font-medium text-[#002679]">Clientes</p>
                  <h3 className="text-xl font-semibold text-[#002679]">Tickets por cliente</h3>
                  <p className="mt-1 text-sm text-slate-500">Clientes con más tickets creados.</p>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Resumen de tickets por cliente; desplázate horizontalmente para ver más"
                  className="-mx-1 w-full min-w-0 max-w-full overscroll-x-contain overflow-x-auto px-1 pb-3 focus-visible:rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#002679]"
                >
                  {summary && summary.clientStats.length === 0 ? (
                    <p className="py-3 text-sm text-slate-500">Aún no hay tickets registrados por cliente.</p>
                  ) : (
                    <div role="list" className="flex w-max min-w-full snap-x snap-mandatory gap-3">
                      {(summary?.clientStats ?? []).map((client) => (
                        <div
                          key={client.name}
                          role="listitem"
                          className="w-40 shrink-0 snap-start rounded-xl border border-slate-200 bg-[#F7F9FC] p-3 sm:w-44"
                        >
                          <p className="truncate text-sm font-medium text-slate-700" title={client.name}>
                            {client.name}
                          </p>
                          <p className="mt-3 text-2xl font-semibold leading-none tabular-nums text-[#002679]">
                            {client.tickets}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">tickets</p>
                          <div
                            className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E8EEF8]"
                            role="meter"
                            aria-label={`Tickets de ${client.name}`}
                            aria-valuemin={0}
                            aria-valuemax={maxClientTickets}
                            aria-valuenow={client.tickets}
                          >
                            <div
                              className="h-full rounded-full bg-[#EB7700]"
                              style={{ width: `${(client.tickets / maxClientTickets) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:gap-6">
                <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div className="mb-5">
                    <p className="text-sm font-medium text-[#002679]">Evolución</p>
                    <h3 className="text-xl font-semibold text-[#002679]">Tickets creados por mes</h3>
                    <p className="mt-1 text-sm text-slate-500">Año en curso</p>
                  </div>

                  <div className="flex h-52 w-full min-w-0 items-end gap-px sm:gap-3">
                    {(summary?.monthly ?? []).map((month) => (
                      <button
                        type="button"
                        key={month.key}
                        className="flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002679]"
                        aria-label={`${month.month} ${month.key.slice(0, 4)}: ${month.tickets} tickets creados. Seleccionar para ver detalle por empresa`}
                        onClick={() => openMonthlyDetails(month, "tickets")}
                      >
                        <span className="w-full truncate px-0.5 text-[11px] font-semibold tabular-nums text-slate-700 sm:text-xs">{month.tickets}</span>
                        <div className="flex h-36 w-full min-w-0 items-end">
                          <div
                            className="w-full rounded-t-lg bg-[#002679] transition-[height]"
                            style={{ height: month.tickets > 0 ? `${Math.max(4, (month.tickets / maxMonthlyTickets) * 100)}%` : "0%" }}
                            title={`${month.tickets} tickets`}
                          />
                        </div>
                        <span className="w-full truncate text-[11px] capitalize text-slate-500 sm:text-xs" title={month.month}>{month.month.slice(0, 3)}</span>
                      </button>
                    ))}
                    {summary && summary.monthly.length === 0 && (
                      <p className="w-full self-center text-center text-sm text-slate-500">Aún no hay datos mensuales.</p>
                    )}
                  </div>
                </div>

                <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div className="mb-5">
                    <p className="text-sm font-medium text-[#002679]">Tiempo de atención</p>
                    <h3 className="text-xl font-semibold text-[#002679]">HH generadas por mes</h3>
                    <p className="mt-1 text-sm text-slate-500">Año en curso · Horas calendario entre creación y cierre; no son horas laborables.</p>
                  </div>

                  <div className="flex h-52 w-full min-w-0 items-end gap-px sm:gap-3">
                    {(summary?.monthly ?? []).map((month) => (
                      <button
                        type="button"
                        key={month.key}
                        className="flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002679]"
                        aria-label={`${month.month} ${month.key.slice(0, 4)}: ${formatHours(month.hours)} HH transcurridas. Seleccionar para ver detalle por empresa`}
                        onClick={() => openMonthlyDetails(month, "hours")}
                      >
                        <span className="w-full truncate px-0.5 text-[11px] font-semibold tabular-nums text-slate-700 sm:text-xs">{formatHours(month.hours)}</span>
                        <div className="flex h-36 w-full min-w-0 items-end">
                          <div
                            className="w-full rounded-t-lg bg-[#EB7700] transition-[height]"
                            style={{ height: month.hours > 0 ? `${Math.max(4, (month.hours / maxMonthlyHours) * 100)}%` : "0%" }}
                            title={`${formatHours(month.hours)} HH`}
                          />
                        </div>
                        <span className="w-full truncate text-[11px] capitalize text-slate-500 sm:text-xs" title={month.month}>{month.month.slice(0, 3)}</span>
                      </button>
                    ))}
                    {summary && summary.monthly.length === 0 && (
                      <p className="w-full self-center text-center text-sm text-slate-500">Aún no hay datos mensuales.</p>
                    )}
                  </div>
                </div>
              </div>
            </section>
            {monthlyDetailsSelection && (
              <MonthlyDetailsDialog
                key={`${monthlyDetailsSelection.metric}-${monthlyDetailsSelection.period}`}
                selection={monthlyDetailsSelection}
                onClose={() => setMonthlyDetailsSelection(null)}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
