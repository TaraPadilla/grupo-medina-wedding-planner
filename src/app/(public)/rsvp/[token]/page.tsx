'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/utils';
import type { RsvpStatus } from '@prisma/client';

export default function PublicRsvpPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const { data: guest, isLoading, refetch } = api.guest.publicRsvpByToken.useQuery({ token });
  const [submitted, setSubmitted] = useState(false);

  const respond = api.guest.publicRsvpRespond.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      refetch();
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-charcoal/50">Cargando invitación...</p>
      </div>
    );
  }

  if (!guest) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-md">
          <CardContent className="text-center py-12">
            <h1 className="font-serif text-2xl text-charcoal">Invitación no encontrada</h1>
            <p className="text-sm text-charcoal/55 mt-2">
              El link puede haber expirado o no ser válido. Contacta a los anfitriones.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6 animate-fade-in">
        <div className="text-center">
          <p className="section-label mb-3">Estás invitada</p>
          <h1 className="font-serif text-4xl md:text-5xl font-light text-charcoal">
            {guest.project.name}
          </h1>
          <p className="mt-3 text-charcoal/65">
            {formatDate(guest.project.eventDate)}
            {guest.project.venue && (
              <>
                <br />
                {guest.project.venue}
                {guest.project.city ? `, ${guest.project.city}` : ''}
              </>
            )}
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <p className="text-sm text-charcoal/65">
              Hola, <span className="font-medium text-charcoal">{guest.firstName}</span>
              {guest.lastName ? ` ${guest.lastName}` : ''}.
            </p>

            {submitted || guest.rsvpRespondedAt ? (
              <div className="bg-sage-50 text-sage-500 rounded-md p-4 text-sm text-center">
                ✓ Hemos recibido tu respuesta. ¡Gracias!
                {guest.rsvpStatus === 'CONFIRMED' && ' Te esperamos.'}
              </div>
            ) : (
              <RsvpForm
                allowsPlusOne={guest.plusOneAllowed}
                onSubmit={(data) => respond.mutate({ token, ...data })}
                isPending={respond.isPending}
              />
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-charcoal/40">Grupo Medina</p>
      </div>
    </div>
  );
}

function RsvpForm({
  allowsPlusOne,
  onSubmit,
  isPending,
}: {
  allowsPlusOne: boolean;
  onSubmit: (data: {
    status: RsvpStatus;
    notes?: string;
    dietary?: string;
    plusOneName?: string;
  }) => void;
  isPending: boolean;
}) {
  const [status, setStatus] = useState<RsvpStatus | null>(null);

  if (!status) {
    return (
      <div className="space-y-3">
        <p className="text-center font-serif text-xl text-charcoal">
          ¿Podrás acompañarnos?
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => setStatus('CONFIRMED')} className="h-12">
            Sí, asistiré
          </Button>
          <Button variant="outline" onClick={() => setStatus('DECLINED')} className="h-12">
            No podré
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        onSubmit({
          status,
          notes: (fd.get('notes') as string) || undefined,
          dietary: (fd.get('dietary') as string) || undefined,
          plusOneName: (fd.get('plusOneName') as string) || undefined,
        });
      }}
      className="space-y-4"
    >
      <div
        className={`rounded-md p-3 text-sm ${
          status === 'CONFIRMED' ? 'bg-sage-50 text-sage-500' : 'bg-cream text-charcoal/70'
        }`}
      >
        {status === 'CONFIRMED'
          ? '¡Genial! Confirma los detalles abajo.'
          : 'Lamentamos que no puedas. ¿Quieres dejar un mensaje?'}
      </div>

      {status === 'CONFIRMED' && (
        <>
          {allowsPlusOne && (
            <div className="space-y-1">
              <Label htmlFor="plusOneName">Nombre de tu acompañante (opcional)</Label>
              <Input id="plusOneName" name="plusOneName" />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="dietary">Restricciones alimentarias (opcional)</Label>
            <Input
              id="dietary"
              name="dietary"
              placeholder="Ej. vegetariana, sin gluten..."
            />
          </div>
        </>
      )}

      <div className="space-y-1">
        <Label htmlFor="notes">Mensaje (opcional)</Label>
        <Textarea id="notes" name="notes" rows={3} />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={() => setStatus(null)}>
          Volver
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Enviando...' : 'Enviar respuesta'}
        </Button>
      </div>
    </form>
  );
}
