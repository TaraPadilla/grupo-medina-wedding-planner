'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Search, Users, Trash2, Copy, Upload } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { cn } from '@/lib/utils';
import type { RsvpStatus } from '@prisma/client';

const RSVP_LABEL: Record<RsvpStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  DECLINED: 'Declinó',
  WAITLIST: 'Lista de espera',
  TENTATIVE: 'Tentativo',
};

const RSVP_VARIANT: Record<RsvpStatus, 'default' | 'sage' | 'gold' | 'rose' | 'outline'> = {
  PENDING: 'gold',
  CONFIRMED: 'sage',
  DECLINED: 'outline',
  WAITLIST: 'rose',
  TENTATIVE: 'default',
};

export default function GuestsPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const utils = api.useUtils();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RsvpStatus | 'ALL'>('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);

  const { data: guests, isLoading } = api.guest.byProject.useQuery({
    projectId,
    status: filter === 'ALL' ? undefined : filter,
    search: search || undefined,
  });
  const { data: groups } = api.guest.groups.useQuery({ projectId });

  const create = api.guest.create.useMutation({
    onSuccess: () => {
      utils.guest.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
      setShowAdd(false);
    },
  });

  const update = api.guest.update.useMutation({
    onSuccess: () => {
      utils.guest.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const remove = api.guest.delete.useMutation({
    onSuccess: () => {
      utils.guest.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const bulkCreate = api.guest.bulkCreate.useMutation({
    onSuccess: (res) => {
      utils.guest.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
      setShowBulk(false);
      alert(`${res.created} invitados importados.`);
    },
  });

  const total = guests?.length ?? 0;
  const counts = {
    confirmed: guests?.filter((g) => g.rsvpStatus === 'CONFIRMED').length ?? 0,
    pending: guests?.filter((g) => g.rsvpStatus === 'PENDING').length ?? 0,
    declined: guests?.filter((g) => g.rsvpStatus === 'DECLINED').length ?? 0,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="section-label">Invitados</p>
          <h1 className="font-serif text-3xl font-light text-charcoal">Lista de invitados</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowBulk(true)}>
            <Upload className="h-4 w-4" /> Importar
          </Button>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Agregar
          </Button>
        </div>
      </div>

      {/* Stats rápidas */}
      {total > 0 && (
        <div className="grid grid-cols-4 gap-2">
          <StatPill label="Total" value={total} />
          <StatPill label="Confirmados" value={counts.confirmed} color="text-sage-500" />
          <StatPill label="Pendientes" value={counts.pending} color="text-gold-500" />
          <StatPill label="Declinaron" value={counts.declined} color="text-charcoal/45" />
        </div>
      )}

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-charcoal/40" />
          <Input
            placeholder="Buscar por nombre o email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as RsvpStatus | 'ALL')}
          className="max-w-[200px]"
        >
          <option value="ALL">Todos los estados</option>
          <option value="PENDING">Pendientes</option>
          <option value="CONFIRMED">Confirmados</option>
          <option value="DECLINED">Declinaron</option>
          <option value="WAITLIST">Lista de espera</option>
          <option value="TENTATIVE">Tentativo</option>
        </Select>
      </div>

      {/* Forms condicionales */}
      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nuevo invitado</h3>
            <NewGuestForm
              groups={groups ?? []}
              onSubmit={(data) => create.mutate({ projectId, ...data })}
              onCancel={() => setShowAdd(false)}
              isPending={create.isPending}
            />
          </CardContent>
        </Card>
      )}

      {showBulk && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-1">Importar invitados</h3>
            <p className="text-xs text-charcoal/60 mb-3">
              Pega una línea por invitado. Formato: <code>Nombre Apellido, email, grupo</code>
              <br />
              Ejemplo: <code>María Pérez, maria@gmail.com, Familia Pérez</code>
            </p>
            <BulkImportForm
              onSubmit={(rows) => bulkCreate.mutate({ projectId, guests: rows })}
              onCancel={() => setShowBulk(false)}
              isPending={bulkCreate.isPending}
            />
          </CardContent>
        </Card>
      )}

      {/* Lista */}
      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando invitados...</div>
      ) : !guests || guests.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-6 w-6" strokeWidth={1.5} />}
            title={search || filter !== 'ALL' ? 'Sin resultados' : 'Sin invitados todavía'}
            description={
              search || filter !== 'ALL'
                ? 'Prueba con otros filtros.'
                : 'Agrega invitados uno por uno o impórtalos masivamente.'
            }
          />
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-charcoal/5">
              {guests.map((g) => (
                <div
                  key={g.id}
                  className="group flex items-center gap-4 px-5 py-3 hover:bg-cream/40 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-charcoal">
                        {g.firstName} {g.lastName ?? ''}
                      </p>
                      <Badge variant={RSVP_VARIANT[g.rsvpStatus]}>
                        {RSVP_LABEL[g.rsvpStatus]}
                      </Badge>
                      {g.group && (
                        <span className="text-xs text-charcoal/55">· {g.group.name}</span>
                      )}
                    </div>
                    <div className="flex gap-3 text-xs text-charcoal/55 mt-0.5">
                      {g.email && <span>{g.email}</span>}
                      {g.phone && <span>{g.phone}</span>}
                      {g.dietary && <span>🍽 {g.dietary}</span>}
                    </div>
                  </div>

                  <Select
                    value={g.rsvpStatus}
                    onChange={(e) =>
                      update.mutate({
                        id: g.id,
                        data: { rsvpStatus: e.target.value as RsvpStatus },
                      })
                    }
                    className="w-36 h-8 text-xs"
                  >
                    {(Object.keys(RSVP_LABEL) as RsvpStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {RSVP_LABEL[s]}
                      </option>
                    ))}
                  </Select>

                  {g.rsvpToken && (
                    <button
                      onClick={() => {
                        const url = `${window.location.origin}/rsvp/${g.rsvpToken}`;
                        navigator.clipboard.writeText(url);
                        alert('Link de RSVP copiado al portapapeles');
                      }}
                      className="opacity-0 group-hover:opacity-100 text-charcoal/50 hover:text-rose-500 transition-all p-1.5"
                      title="Copiar link RSVP"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() => {
                      if (confirm(`¿Borrar a ${g.firstName}?`)) remove.mutate({ id: g.id });
                    }}
                    className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1.5"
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

function StatPill({
  label,
  value,
  color = 'text-charcoal',
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="rounded-lg bg-white border border-charcoal/10 p-3 text-center">
      <p className={cn('font-serif text-2xl', color)}>{value}</p>
      <p className="text-xs text-charcoal/55">{label}</p>
    </div>
  );
}

function NewGuestForm({
  groups,
  onSubmit,
  onCancel,
  isPending,
}: {
  groups: Array<{ id: string; name: string }>;
  onSubmit: (data: {
    firstName: string;
    lastName?: string;
    email?: string;
    phone?: string;
    groupId?: string;
  }) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        onSubmit({
          firstName: fd.get('firstName') as string,
          lastName: (fd.get('lastName') as string) || undefined,
          email: (fd.get('email') as string) || undefined,
          phone: (fd.get('phone') as string) || undefined,
          groupId: (fd.get('groupId') as string) || undefined,
        });
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="firstName">Nombre *</Label>
          <Input id="firstName" name="firstName" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="lastName">Apellido</Label>
          <Input id="lastName" name="lastName" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="phone">Teléfono</Label>
          <Input id="phone" name="phone" type="tel" />
        </div>
      </div>
      {groups.length > 0 && (
        <div className="space-y-1">
          <Label htmlFor="groupId">Grupo</Label>
          <Select id="groupId" name="groupId" defaultValue="">
            <option value="">Sin grupo</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          Agregar
        </Button>
      </div>
    </form>
  );
}

function BulkImportForm({
  onSubmit,
  onCancel,
  isPending,
}: {
  onSubmit: (
    rows: Array<{
      firstName: string;
      lastName?: string;
      email?: string;
      groupName?: string;
    }>
  ) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [text, setText] = useState('');

  function handleSubmit() {
    const rows = text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(',').map((p) => p.trim());
        const fullName = parts[0] ?? '';
        const [firstName, ...rest] = fullName.split(' ');
        return {
          firstName: firstName ?? '',
          lastName: rest.join(' ') || undefined,
          email: parts[1] || undefined,
          groupName: parts[2] || undefined,
        };
      })
      .filter((r) => r.firstName);

    if (rows.length > 0) onSubmit(rows);
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder={`María Pérez, maria@gmail.com, Familia Pérez\nJuan Gómez, juan@gmail.com, Amigos del Novio\nLuis Vargas, , Trabajo`}
        className="font-mono text-xs"
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={handleSubmit} disabled={isPending || !text.trim()}>
          Importar
        </Button>
      </div>
    </div>
  );
}
