"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { ApiError, apiRequest } from "../lib/api-client";

type NotificationEventType =
  | "TICKET_CREATED"
  | "CLIENT_MESSAGE"
  | "TEAM_MESSAGE"
  | "TICKET_CLOSED";

type NotificationItem = {
  id: string;
  eventType: NotificationEventType;
  actorName: string;
  actorRole: "CLIENT" | "TEAM";
  summary: string;
  occurredAt: string;
  readAt: string | null;
  ticket: { code: string; title: string } | null;
  organizationName: string | null;
};

type NotificationListResponse = {
  notifications: NotificationItem[];
  page: number;
  limit: number;
  total: number;
  unreadCount: number;
};

const pageSize = 10;

function getEventTitle(notification: NotificationItem) {
  switch (notification.eventType) {
    case "TICKET_CREATED":
      return "Nuevo ticket creado";
    case "CLIENT_MESSAGE":
      return "Respuesta del cliente";
    case "TEAM_MESSAGE":
      return "Respuesta del equipo";
    case "TICKET_CLOSED":
      return "Ticket cerrado";
  }
}

function formatOccurredAt(value: string) {
  return new Date(value).toLocaleString("es", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function NotificationCenter({ onOpen }: { onOpen?: () => void }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pageRef = useRef(1);
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(
    async (requestedPage: number) => {
      setLoading(true);
      try {
        const result = await apiRequest<NotificationListResponse>(
          `/notifications?page=${requestedPage}&limit=${pageSize}`,
        );
        setNotifications(result.notifications);
        setUnreadCount(result.unreadCount);
        setTotal(result.total);
        setPage(result.page);
        pageRef.current = result.page;
        setError("");
      } catch (loadError) {
        setError(
          loadError instanceof ApiError
            ? loadError.message
            : "No se pudieron cargar las notificaciones.",
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadNotifications(1), 0);
    const refresh = () => void loadNotifications(pageRef.current);
    const intervalId = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const toggleOpen = () => {
    if (!isOpen) {
      onOpen?.();
      void loadNotifications(pageRef.current);
    }
    setIsOpen((open) => !open);
  };

  const openNotification = async (notification: NotificationItem) => {
    if (!notification.ticket) {
      setError("Esta actividad ya no tiene un ticket disponible.");
      return;
    }
    if (!notification.readAt) {
      try {
        const result = await apiRequest<{ readAt: string | null; unreadCount: number }>(
          `/notifications/${encodeURIComponent(notification.id)}/read`,
          { method: "PATCH" },
        );
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, readAt: result.readAt } : item,
          ),
        );
        setUnreadCount(result.unreadCount);
      } catch (markError) {
        setError(
          markError instanceof ApiError
            ? markError.message
            : "No se pudo marcar la actividad como leída.",
        );
        return;
      }
    }
    setIsOpen(false);
    router.push(`/tickets/detail?id=${encodeURIComponent(notification.ticket.code)}`);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={
          unreadCount > 0
            ? `Notificaciones internas: ${unreadCount} sin leer`
            : "Notificaciones internas"
        }
        aria-expanded={isOpen}
        aria-controls="internal-notifications-panel"
        onClick={toggleOpen}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-[#002679] shadow-sm transition hover:border-[#002679]/30 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002679] focus-visible:ring-offset-2"
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#EB7700] px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          id="internal-notifications-panel"
          aria-label="Notificaciones internas"
          className="absolute left-1/2 right-auto z-30 mt-2 max-h-[min(70vh,34rem)] w-96 max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/15 sm:left-auto sm:right-0 sm:translate-x-0"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[#002679]">Actividad de tickets</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {unreadCount === 0
                  ? "Todo al día"
                  : `${unreadCount} ${unreadCount === 1 ? "actividad sin leer" : "actividades sin leer"}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadNotifications(pageRef.current)}
              disabled={loading}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#002679] hover:bg-slate-50 disabled:opacity-50"
            >
              Actualizar
            </button>
          </div>

          {error && <p className="px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          {loading && notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Cargando actividad...</p>
          ) : notifications.length === 0 ? (
            !error && (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                Todavía no hay actividad para mostrar.
              </p>
            )
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => void openNotification(notification)}
                  className={`block w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                    notification.readAt ? "bg-white" : "bg-[#F4F7FC]"
                  }`}
                >
                  <span className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        notification.readAt ? "bg-transparent" : "bg-[#EB7700]"
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-800">
                          {getEventTitle(notification)}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-500">
                          {formatOccurredAt(notification.occurredAt)}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-slate-600">
                        {notification.actorName} · {notification.actorRole === "CLIENT" ? "Cliente" : "Equipo"}
                        {notification.organizationName ? ` · ${notification.organizationName}` : ""}
                        {notification.ticket ? ` · ${notification.ticket.code}` : ""}
                      </span>
                      {notification.summary && (
                        <span className="mt-1 block line-clamp-2 text-xs text-slate-500">
                          {notification.summary}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {total > pageSize && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5">
              <button
                type="button"
                onClick={() => void loadNotifications(page - 1)}
                disabled={loading || page <= 1}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#002679] hover:bg-slate-50 disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="text-xs text-slate-500">
                {page} / {Math.ceil(total / pageSize)}
              </span>
              <button
                type="button"
                onClick={() => void loadNotifications(page + 1)}
                disabled={loading || page >= Math.ceil(total / pageSize)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#002679] hover:bg-slate-50 disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}
          {loading && notifications.length > 0 && (
            <p className="sr-only" role="status">Actualizando notificaciones...</p>
          )}
          {error && (
            <div className="border-t border-slate-100 px-4 py-3">
              <button
                type="button"
                onClick={() => void loadNotifications(pageRef.current)}
                className="text-xs font-semibold text-[#002679] underline"
              >
                Reintentar
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
