'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Clock, MapPin, Trash2 } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/shared/EmptyState';

const CATEGORIES = [
  { value: 'Preparación', color: '#E5D0A0' },
  { value: 'Ceremonia', color: '#E0B0A0' },
  { value: 'Cocktail', color: '#A1B594' },
  { value: 'Banquete', color: '#D4B370' },
  { value: 'Fiesta', color: '#D4537E' },
  { value: 'Despedida', color: '#7F77DD' },
  { value: 'Otro', color: '#888780' },
];

function formatTime(date: Date | string) {
  return new Date(date).toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function TimelinePage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const utils = api.useUtils();
  const [showForm, setShowForm] = useState(false);

  const { data: items, isLoading } = api.timeline.byProject.useQuery({ projectId });

  const create = api.timeline.create.useMutation({
    onSuccess: () => {
      utils.timeline.byProject.invalidate({ projectId });
      setShowForm(false);
    },
  });

  const remove = api.timeline.delete.useMutation({
    onSuccess: () => utils.timeline.byProject.invalidate({ projectId }),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const date = fd.get('date') as string;
    const startTime = fd.get('startTime') as string;
    const endTime = fd.get('endTime') as string;
    if (!date || !startTime) return;

    create.mutate({
      projectId,
      title: fd.get('title') as string,
      startTime: new Date(`${date}T${startTime}:00`),
      endTime: endTime ? new Date(`${date}T${endTime}:00`) : undefined,
      location: (fd.get('location') as string) || undefined,
      category: (fd.get('category') as string) || undefined,
      description: (fd.get('description') as string) || undefined,
      color:
        CATEGORIES.find((c) => c.value === (fd.get('category') as string))?.color ||
        undefined,
    });
  }

  if (isLoading) {
    return <div className="text-charcoal/50 text-sm">Cargando cronograma...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <p className="section-label">Cronograma</p>
          <h1 className="font-serif text-3xl font-light text-charcoal">Cronograma del día</h1>
          <p className="text-sm text-charcoal/60 mt-1">
            Organización minuto a minuto del evento
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" /> Nuevo bloque
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-3">
              <Input name="title" placeholder="Ej. Llegada de invitados" required autoFocus />
              <div className="grid grid-cols-3 gap-2">
                <Input name="date" type="date" required />
                <Input name="startTime" type="time" required placeholder="Inicio" />
                <Input name="endTime" type="time" placeholder="Fin (opcional)" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select name="category" defaultValue="">
                  <option value="">Sin categoría</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.value}
                    </option>
                  ))}
                </Select>
                <Input name="location" placeholder="Ubicación (opcional)" />
              </div>
              <Textarea name="description" placeholder="Notas (opcional)" rows={2} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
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

      {!items || items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Clock className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin bloques en el cronograma"
            description="Agrega los momentos del evento: ceremonia, cocktail, banquete, fiesta..."
            action={
              !showForm && (
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="h-4 w-4" /> Crear primer bloque
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-1">
              {items.map((item) => (
                <div key={item.id} className="group flex gap-4 py-3 border-b border-charcoal/5 last:border-0">
                  <div className="w-20 flex-shrink-0 text-right">
                    <p className="font-serif text-lg text-charcoal">{formatTime(item.startTime)}</p>
                    {item.endTime && (
                      <p className="text-xs text-charcoal/45">— {formatTime(item.endTime)}</p>
                    )}
                  </div>

                  <div
                    className="w-1 flex-shrink-0 rounded-full self-stretch"
                    style={{ background: item.color || '#D49585' }}
                  />

                  <div className="flex-1 min-w-0">
                    {item.category && (
                      <p className="text-xs uppercase tracking-wider text-charcoal/55 mb-0.5">
                        {item.category}
                      </p>
                    )}
                    <p className="text-base font-medium text-charcoal">{item.title}</p>
                    {item.location && (
                      <p className="flex items-center gap-1 text-xs text-charcoal/55 mt-1">
                        <MapPin className="h-3 w-3" /> {item.location}
                      </p>
                    )}
                    {item.description && (
                      <p className="text-sm text-charcoal/60 mt-1">{item.description}</p>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      if (confirm('¿Borrar este bloque del cronograma?'))
                        remove.mutate({ id: item.id });
                    }}
                    className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1 self-start"
                    aria-label="Borrar"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
