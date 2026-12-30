import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseAgendaEventDate } from "./agendaLocalDate";

export default function AgendaListaView({ eventos, onEventoClick, statusColors }) {
  if (!eventos.length) return <p role="status">Nenhum evento encontrado.</p>;

  const ordered = eventos.map((evento) => ({ evento, date: parseAgendaEventDate(evento.data_inicio) }));
  ordered.sort((a, b) => {
    const first = a.date.getTime();
    const second = b.date.getTime();
    if (!Number.isFinite(first)) return Number.isFinite(second) ? 1 : 0;
    if (!Number.isFinite(second)) return -1;
    return first - second;
  });
  return (
    <ul aria-label="Eventos da agenda" className="divide-y">
      {ordered.map(({ evento, date }) => {
        const validDate = Number.isFinite(date.getTime());
        return (
          <li key={evento.id}>
            <Button type="button" variant="ghost" onClick={() => onEventoClick(evento)}
              className="h-auto min-h-11 w-full flex-wrap justify-between gap-2 whitespace-normal py-3 text-left">
              <span className="min-w-0 break-words">
                <span className="block font-semibold">{evento.titulo}</span>
                <span className="block text-sm text-slate-600">
                  {validDate ? date.toLocaleDateString("pt-BR") : "Data indisponível"}
                  {evento.dia_inteiro ? " · Dia inteiro" : validDate && ` · ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`}
                  {evento.local && ` · ${evento.local}`}
                </span>
              </span>
              {evento.status && <Badge className={statusColors[evento.status]}>{evento.status}</Badge>}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
