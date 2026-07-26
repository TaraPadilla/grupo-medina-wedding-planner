'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const DAYS_ES = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

function startOfMonth(year: number, month: number) {
  return new Date(year, month, 1);
}
function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

export default function CalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [showAdd, setShowAdd] = useState(false);

  const utils = api.useUtils();
  const from = startOfMonth(year, month);
  const to = new Date(year, month + 1, 0, 23, 59, 59);

  const { data: events } = api.calendar.range.useQuery({ from, to });

  const create = api.calendar.create.useMutation({
    onSuccess: () => {
      utils.calendar.range.invalidate();
      setShowAdd(false);
    },
  });

  // Construir grilla
  const firstDay = startOfMonth(year, month);
  // weekday de lunes a domingo (0 = lunes)
  let firstWeekday = firstDay.getDay() - 1;
  if (firstWeekday < 0) firstWeekday = 6;
  const totalDays = daysInMonth(year, month);
  const cells: Array<{ date: Date | null; events: typeof events }> = [];

  for (let i = 0; i < firstWeekday; i++) cells.push({ date: null, events: [] });
  for (let day = 1; day <= totalDays; day++) {
    const cellDate = new Date(year, month, day);
    const dayEvents = (events ?? []).filter((e) => {
      const eDate = new Date(e.startAt);
      return (
        eDate.getFullYear() === year &&
        eDate.getMonth() === month &&
        eDate.getDate() === day
      );
    });
    cells.push({ date: cellDate, events: dayEvents });
  }

  function navigate(delta: number) {
    const newMonth = month + delta;
    if (newMonth < 0) {
      setMonth(11);
      setYear(year - 1);
    } else if (newMonth > 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(newMonth);
    }
  }

  function goToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="section-label">Calendario</p>
          <h1 className="editorial-title">Agenda</h1>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" /> Nuevo evento
        </Button>
      </div>

      {/* Controles de navegación */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToday}>
            Hoy
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <h2 className="font-serif text-2xl text-charcoal capitalize">
          {MONTHS_ES[month]} {year}
        </h2>
        <div className="w-32" />
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nuevo evento de calendario</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const date = fd.get('date') as string;
                const startTime = fd.get('startTime') as string;
                const endTime = (fd.get('endTime') as string) || startTime;
                create.mutate({
                  title: fd.get('title') as string,
                  startAt: new Date(`${date}T${startTime}:00`),
                  endAt: new Date(`${date}T${endTime}:00`),
                  location: (fd.get('location') as string) || undefined,
                  description: (fd.get('description') as string) || undefined,
                  color: '#7D9670',
                });
              }}
              className="space-y-3"
            >
              <Input name="title" placeholder="Título del evento" required autoFocus />
              <div className="grid grid-cols-3 gap-2">
                <Input name="date" type="date" required />
                <Input name="startTime" type="time" required />
                <Input name="endTime" type="time" />
              </div>
              <Input name="location" placeholder="Ubicación (opcional)" />
              <Textarea name="description" placeholder="Notas (opcional)" rows={2} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={create.isPending}>
                  Agregar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Grilla del calendario */}
      <Card>
        <CardContent className="p-0">
          {/* Header con días */}
          <div className="grid grid-cols-7 border-b border-charcoal/10">
            {DAYS_ES.map((d) => (
              <div
                key={d}
                className="px-3 py-2 text-xs uppercase tracking-wider text-charcoal/55 text-center"
              >
                {d}
              </div>
            ))}
          </div>
          {/* Grid */}
          <div className="grid grid-cols-7">
            {cells.map((cell, idx) => {
              const isToday =
                cell.date &&
                cell.date.getFullYear() === today.getFullYear() &&
                cell.date.getMonth() === today.getMonth() &&
                cell.date.getDate() === today.getDate();
              return (
                <div
                  key={idx}
                  className={cn(
                    'min-h-[110px] border-b border-r border-charcoal/5 p-2',
                    !cell.date && 'bg-cream/30',
                    idx % 7 === 6 && 'border-r-0'
                  )}
                >
                  {cell.date && (
                    <>
                      <div
                        className={cn(
                          'text-xs mb-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full',
                          isToday
                            ? 'bg-rose-400 text-white font-semibold'
                            : 'text-charcoal/65'
                        )}
                      >
                        {cell.date.getDate()}
                      </div>
                      <div className="space-y-0.5">
                        {(cell.events ?? []).slice(0, 3).map((e) => (
                          <div
                            key={e.id}
                            className="text-xs px-1.5 py-0.5 rounded truncate"
                            style={{
                              background: e.kind === 'PROJECT' ? '#FBEBE5' : '#E1E8DC',
                              color: e.kind === 'PROJECT' ? '#993C1D' : '#3F5236',
                            }}
                            title={e.title}
                          >
                            {e.kind === 'PROJECT' ? '♥ ' : ''}
                            {e.title}
                          </div>
                        ))}
                        {(cell.events?.length ?? 0) > 3 && (
                          <p className="text-xs text-charcoal/55">
                            +{(cell.events?.length ?? 0) - 3} más
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-charcoal/50">
        ♥ Eventos en rosa: bodas y eventos de proyectos · Eventos en verde: agenda manual.
        <br />
        💡 La sincronización con Google Calendar requiere configurar credenciales OAuth en el deploy.
      </p>
    </div>
  );
}
