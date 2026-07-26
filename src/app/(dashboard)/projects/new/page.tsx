'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

const PROJECT_TYPES = [
  { value: 'WEDDING', label: 'Boda' },
  { value: 'CORPORATE', label: 'Corporativo' },
  { value: 'BIRTHDAY', label: 'Cumpleaños' },
  { value: 'ANNIVERSARY', label: 'Aniversario' },
  { value: 'SOCIAL', label: 'Social' },
  { value: 'OTHER', label: 'Otro' },
];

const CURRENCIES = [
  { value: 'COP', label: 'COP — Peso colombiano' },
  { value: 'USD', label: 'USD — Dólar estadounidense' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'AUD', label: 'AUD — Dólar australiano' },
];

export default function NewProjectPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const createProject = api.project.create.useMutation({
    onSuccess: (project) => {
      router.push(`/projects/${project.id}`);
      router.refresh();
    },
    onError: (err) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    const eventDateStr = fd.get('eventDate') as string;
    if (!eventDateStr) {
      setError('La fecha del evento es obligatoria');
      return;
    }

    createProject.mutate({
      name: fd.get('name') as string,
      type: fd.get('type') as
        | 'WEDDING'
        | 'CORPORATE'
        | 'BIRTHDAY'
        | 'ANNIVERSARY'
        | 'SOCIAL'
        | 'OTHER',
      eventDate: new Date(eventDateStr),
      startTime: (fd.get('startTime') as string) || undefined,
      endTime: (fd.get('endTime') as string) || undefined,
      venue: (fd.get('venue') as string) || undefined,
      venueAddress: (fd.get('venueAddress') as string) || undefined,
      city: (fd.get('city') as string) || undefined,
      country: (fd.get('country') as string) || 'Colombia',
      estimatedGuests: fd.get('estimatedGuests')
        ? Number(fd.get('estimatedGuests'))
        : undefined,
      currency: fd.get('currency') as 'COP' | 'USD' | 'EUR' | 'AUD',
      description: (fd.get('description') as string) || undefined,
      applyChecklistTemplate: fd.get('applyTemplate') === 'on',
    });
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-charcoal mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a proyectos
        </Link>
        <p className="section-label mb-2">Nuevo proyecto</p>
        <h1 className="editorial-title">Crear evento</h1>
        <p className="mt-2 text-charcoal/60">
          Cuéntanos lo básico. Podrás editar los detalles después.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-6">
            {/* Datos básicos */}
            <section className="space-y-4">
              <h2 className="font-serif text-xl text-charcoal">Datos del evento</h2>

              <div className="space-y-2">
                <Label htmlFor="name">Nombre del proyecto *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Ej. María Camila & Andrés"
                  required
                  minLength={2}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Tipo de evento *</Label>
                  <Select id="type" name="type" required defaultValue="WEDDING">
                    {PROJECT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Moneda principal *</Label>
                  <Select id="currency" name="currency" required defaultValue="COP">
                    {CURRENCIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="eventDate">Fecha del evento *</Label>
                  <Input id="eventDate" name="eventDate" type="date" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="startTime">Hora inicio</Label>
                  <Input id="startTime" name="startTime" type="time" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endTime">Hora fin</Label>
                  <Input id="endTime" name="endTime" type="time" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimatedGuests">Invitados estimados</Label>
                <Input
                  id="estimatedGuests"
                  name="estimatedGuests"
                  type="number"
                  min={1}
                  placeholder="Ej. 150"
                />
              </div>
            </section>

            <hr className="border-charcoal/10" />

            {/* Locación */}
            <section className="space-y-4">
              <h2 className="font-serif text-xl text-charcoal">Locación</h2>
              <div className="space-y-2">
                <Label htmlFor="venue">Venue</Label>
                <Input
                  id="venue"
                  name="venue"
                  placeholder="Ej. Hacienda San Andrés"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="venueAddress">Dirección</Label>
                <Input
                  id="venueAddress"
                  name="venueAddress"
                  placeholder="Calle 1 # 2-3"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">Ciudad</Label>
                  <Input id="city" name="city" placeholder="Cartagena" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">País</Label>
                  <Input id="country" name="country" defaultValue="Colombia" />
                </div>
              </div>
            </section>

            <hr className="border-charcoal/10" />

            {/* Adicional */}
            <section className="space-y-4">
              <h2 className="font-serif text-xl text-charcoal">Detalles</h2>
              <div className="space-y-2">
                <Label htmlFor="description">Descripción / notas iniciales</Label>
                <Textarea
                  id="description"
                  name="description"
                  rows={4}
                  placeholder="Tema del evento, estilo deseado, particularidades del cliente..."
                />
              </div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="applyTemplate"
                  defaultChecked
                  className="mt-1 h-4 w-4 rounded border-charcoal/30 text-rose-400 focus:ring-rose-300"
                />
                <span className="text-sm">
                  <span className="font-medium text-charcoal">
                    Aplicar plantilla de checklist
                  </span>
                  <span className="block text-charcoal/55 text-xs mt-0.5">
                    Crea automáticamente las tareas según el tipo de evento, con fechas
                    calculadas a partir del día del evento.
                  </span>
                </span>
              </label>
            </section>

            {error && (
              <div className="rounded-md bg-red-50 text-red-700 text-sm p-3">{error}</div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" asChild>
                <Link href="/projects">Cancelar</Link>
              </Button>
              <Button type="submit" disabled={createProject.isPending}>
                {createProject.isPending ? 'Creando...' : 'Crear proyecto'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
