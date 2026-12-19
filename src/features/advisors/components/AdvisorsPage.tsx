"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  LockKeyhole,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { BackLink } from "@/src/components/ui/back-link";
import { ApiError, apiRequest } from "@/src/features/auth/lib/api-client";
import { SessionBar } from "@/src/features/auth/components/SessionBar";
import { SessionGuard } from "@/src/features/auth/components/SessionGuard";
import { adminUserRoles } from "@/src/features/auth/types";

type Advisor = {
  id: string;
  name: string;
  email: string;
  active: boolean;
  organizationIds: string[];
};

type Organization = {
  id: string;
  name: string;
  code: string;
  active: boolean;
  archived: boolean;
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

function AdvisorsPageContent() {
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [expandedAdvisorId, setExpandedAdvisorId] = useState("");
  const [draftOrganizationIds, setDraftOrganizationIds] = useState<string[]>([]);
  const [organizationSearch, setOrganizationSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [advisorResult, organizationResult] = await Promise.all([
        apiRequest<{ advisors: Advisor[] }>("/admin/advisors"),
        apiRequest<{ organizations: Organization[] }>("/admin/organizations"),
      ]);
      setAdvisors(advisorResult.advisors);
      setOrganizations(organizationResult.organizations);
      setError("");
    } catch (loadError) {
      setError(getErrorMessage(loadError, "No se pudieron cargar los asesores."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadData]);

  useEffect(() => {
    if (!expandedAdvisorId) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !savingId) {
        setExpandedAdvisorId("");
      }
    };
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [expandedAdvisorId, savingId]);

  const updateAdvisorInState = (updatedAdvisor: Advisor) => {
    setAdvisors((current) =>
      current.map((advisor) =>
        advisor.id === updatedAdvisor.id ? updatedAdvisor : advisor,
      ),
    );
  };

  const openAdvisor = (advisor: Advisor) => {
    setExpandedAdvisorId(advisor.id);
    setDraftOrganizationIds(advisor.organizationIds);
    setOrganizationSearch("");
    setError("");
    setNotice("");
  };

  const toggleActive = async (advisor: Advisor) => {
    const action = advisor.active ? "bloquear" : "habilitar";
    if (!window.confirm(`¿Deseas ${action} a ${advisor.name}?`)) return;

    setSavingId(advisor.id);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest<{ advisor: Advisor }>(
        `/admin/advisors/${encodeURIComponent(advisor.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ active: !advisor.active }),
        },
      );
      updateAdvisorInState(result.advisor);
      setNotice(
        result.advisor.active
          ? "Asesor habilitado correctamente."
          : "Asesor bloqueado correctamente.",
      );
    } catch (updateError) {
      setError(getErrorMessage(updateError, "No se pudo actualizar el asesor."));
    } finally {
      setSavingId("");
    }
  };

  const saveAssignments = async (advisorId: string) => {
    const organizationIds = draftOrganizationIds.filter((organizationId) =>
      organizations.some(
        (organization) =>
          organization.id === organizationId &&
          organization.active &&
          !organization.archived,
      ),
    );
    setSavingId(advisorId);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest<{ advisor: Advisor }>(
        `/admin/advisors/${encodeURIComponent(advisorId)}/organizations`,
        {
          method: "PUT",
          body: JSON.stringify({ organizationIds }),
        },
      );
      updateAdvisorInState(result.advisor);
      setDraftOrganizationIds(result.advisor.organizationIds);
      setNotice("Clientes asignados actualizados.");
      setExpandedAdvisorId("");
    } catch (updateError) {
      setError(getErrorMessage(updateError, "No se pudieron actualizar los clientes."));
    } finally {
      setSavingId("");
    }
  };

  const activeCount = advisors.filter((advisor) => advisor.active).length;
  const blockedCount = advisors.length - activeCount;
  const availableOrganizations = organizations.filter(
    (organization) => organization.active && !organization.archived,
  );
  const normalizedOrganizationSearch = organizationSearch.trim().toLowerCase();
  const filteredOrganizations = availableOrganizations.filter((organization) =>
    `${organization.name} ${organization.code}`
      .toLowerCase()
      .includes(normalizedOrganizationSearch),
  );
  const selectedAdvisor = advisors.find(
    (advisor) => advisor.id === expandedAdvisorId,
  );

  return (
    <main className="min-h-screen bg-[#F3F6FB] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col gap-5 border-b border-slate-300/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center">
              <BackLink href="/admin"> </BackLink>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#002679]">
                Administración
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#002679]">
              Asesores
            </h1>
            <div className="mt-3 h-0.5 w-12 rounded-full bg-[#EB7700]" aria-hidden="true" />
            <p className="mt-3 max-w-2xl text-sm text-slate-600">
              Define qué clientes puede atender cada asesor y controla su acceso al sistema.
            </p>
          </div>
          <SessionBar />
        </header>

        <div className="mb-6 flex flex-wrap gap-3">
          <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-medium text-emerald-800">
            {activeCount} habilitados
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1.5 text-sm font-medium text-amber-800">
            {blockedCount} bloqueados
          </span>
        </div>

        {(error || notice) && (
          <p
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${error
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
            role={error ? "alert" : "status"}
          >
            {error || notice}
          </p>
        )}

        <section
          aria-labelledby="advisors-list-heading"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-5">
            <h2 id="advisors-list-heading" className="text-xl font-semibold text-[#002679]">
              Equipo de asesores
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Solo los clientes asignados aparecerán al asesor al crear un ticket.
            </p>
          </div>

          {loading ? (
            <p className="rounded-xl bg-[#F7F9FC] p-5 text-sm text-slate-600" role="status">
              Cargando asesores...
            </p>
          ) : advisors.length === 0 ? (
            <div className="rounded-xl bg-[#F7F9FC] p-6 text-center">
              <Users aria-hidden="true" className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm text-slate-600">Aún no hay asesores registrados.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {advisors.map((advisor) => (
                  <li
                    key={advisor.id}
                    className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold text-slate-900">{advisor.name}</h3>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${advisor.active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {advisor.active ? "Habilitado" : "Bloqueado"}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm text-slate-500">{advisor.email}</p>
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                          <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
                          {advisor.organizationIds.length} clientes asignados
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={Boolean(savingId)}
                          onClick={() => openAdvisor(advisor)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-[#002679]/30 hover:text-[#002679] disabled:opacity-50"
                        >
                          <UserCheck aria-hidden="true" className="h-4 w-4" />
                          Gestionar clientes
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(savingId)}
                          onClick={() => void toggleActive(advisor)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-[#002679]/30 hover:text-[#002679] disabled:opacity-50"
                        >
                          {advisor.active ? (
                            <LockKeyhole aria-hidden="true" className="h-4 w-4" />
                          ) : (
                            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                          )}
                          {advisor.active ? "Bloquear" : "Habilitar"}
                        </button>
                      </div>
                    </div>

                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>

      {selectedAdvisor && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingId) {
              setExpandedAdvisorId("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="advisor-client-dialog-title"
            className="flex max-h-[86vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:max-w-xl sm:rounded-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-5">
              <div className="min-w-0">
                <h2 id="advisor-client-dialog-title" className="font-semibold text-[#002679]">
                  Clientes de {selectedAdvisor.name}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {draftOrganizationIds.length} seleccionados
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(savingId)}
                onClick={() => setExpandedAdvisorId("")}
                aria-label="Cerrar selección de clientes"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>

            <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5">
              {availableOrganizations.length === 0 ? (
                <p className="rounded-xl bg-[#F7F9FC] p-4 text-sm text-slate-500">
                  No hay clientes activos disponibles.
                </p>
              ) : (
                <>
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={organizationSearch}
                      onChange={(event) => setOrganizationSearch(event.target.value)}
                      placeholder="Buscar cliente por nombre o siglas"
                      aria-label="Buscar clientes"
                      autoFocus
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#002679] focus:ring-2 focus:ring-[#002679]/10"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      {filteredOrganizations.length} resultados
                    </p>
                    <div className="flex gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setDraftOrganizationIds((current) =>
                          [...new Set([
                            ...current,
                            ...filteredOrganizations.map((organization) => organization.id),
                          ])],
                        )}
                        className="text-[#002679] hover:underline"
                      >
                        Seleccionar resultados
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftOrganizationIds([])}
                        className="text-slate-600 hover:underline"
                      >
                        Limpiar
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-lg border border-slate-200">
                    {filteredOrganizations.length === 0 ? (
                      <p className="px-3 py-8 text-center text-sm text-slate-500">
                        No se encontraron clientes.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {filteredOrganizations.map((organization) => {
                          const checked = draftOrganizationIds.includes(organization.id);
                          return (
                            <label
                              key={organization.id}
                              className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 transition ${checked
                                ? "bg-[#E8EEF8]"
                                : "hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  setDraftOrganizationIds((current) =>
                                    current.includes(organization.id)
                                      ? current.filter((id) => id !== organization.id)
                                      : [...current, organization.id],
                                  );
                                }}
                                className="h-4 w-4 shrink-0 accent-[#002679]"
                              />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-slate-800">
                                  {organization.name}
                                </span>
                                <span className="block text-xs text-slate-500">
                                  {organization.code}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <footer className="flex gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
              <button
                type="button"
                disabled={Boolean(savingId)}
                onClick={() => setExpandedAdvisorId("")}
                className="min-h-10 flex-1 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={Boolean(savingId)}
                onClick={() => void saveAssignments(selectedAdvisor.id)}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#002679] px-4 text-sm font-semibold text-white hover:bg-[#001d5c] disabled:opacity-50"
              >
                <Save aria-hidden="true" className="h-4 w-4" />
                Guardar
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}

export default function AdvisorsPage() {
  return (
    <SessionGuard allowedRoles={adminUserRoles}>
      <AdvisorsPageContent />
    </SessionGuard>
  );
}
