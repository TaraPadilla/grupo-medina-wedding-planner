'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, ArrowLeft, Mail, Phone, Calendar } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatMoney } from '@/lib/utils';
import type { LeadStatus } from '@prisma/client';

const COLUMNS: Array<{ status: LeadStatus; label: string; color: string }> = [
  { status: 'NEW', label: 'Nuevos', color: 'bg-rose-50 text-rose-500' },
  { status: 'CONTACTED', label: 'Contactados', color: 'bg-gold-50 text-gold-500' },
  { status: 'QUALIFIED', label: 'Calificados', color: 'bg-sage-50 text-sage-500' },
  { status: 'PROPOSAL_SENT', label: 'Propuesta enviada', color: 'bg-rose-50 text-rose-500' },
  { status: 'NEGOTIATION', label: 'Negociación', color: 'bg-gold-50 text-gold-500' },
  { status: 'WON', label: 'Ganados', color: 'bg-sage-50 text-sage-500' },
  { status: 'LOST', label: 'Perdidos', color: 'bg-charcoal/10 text-charcoal/60' },
];

export default function LeadsKanbanPage() {
  const utils = api.useUtils();
  const { data: leads, isLoading } = api.lead.list.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const create = api.lead.create.useMutation({
    onSuccess: () => {
      utils.lead.list.invalidate();
      setShowAdd(false);
    },
  });

  const updateStatus = api.lead.updateStatus.useMutation({
    onSuccess: () => utils.lead.list.invalidate(),
  });

  const remove = api.lead.delete.useMutation({
    onSuccess: () => utils.lead.list.invalidate(),
  });

  function handleDrop(targetStatus: LeadStatus) {
    if (draggedId) {
      updateStatus.mutate({ id: draggedId, status: targetStatus });
      setDraggedId(null);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link
          href="/sales"
          className="inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-charcoal mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Ventas
        </Link>
        <div className="flex items-end justify-between flex-wrap gap-3">
          <div>
            <p className="section-label">Leads</p>
            <h1 className="editorial-title">Pipeline de prospectos</h1>
          </div>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Nuevo lead
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nuevo lead</h3>
            <NewLeadForm
              onSubmit={(data) => create.mutate(data)}
              onCancel={() => setShowAdd(false)}
              isPending={create.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando pipeline...</div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max">
            {COLUMNS.map((col) => {
              const colLeads = leads?.filter((l) => l.status === col.status) ?? [];
              return (
                <div
                  key={col.status}
                  className="w-72 flex-shrink-0"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(col.status)}
                >
                  <div className="rounded-t-lg bg-white border border-charcoal/10 px-3 py-2 flex items-center justify-between">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${col.color}`}>
                      {col.label}
                    </span>
                    <span className="text-xs text-charcoal/50">{colLeads.length}</span>
                  </div>
                  <div className="rounded-b-lg bg-cream/40 border-x border-b border-charcoal/10 p-2 space-y-2 min-h-[200px]">
                    {colLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={() => setDraggedId(lead.id)}
                        onDragEnd={() => setDraggedId(null)}
                        className="bg-white rounded-md border border-charcoal/10 p-3 cursor-grab active:cursor-grabbing hover:shadow-sm transition-shadow group"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="font-medium text-sm text-charcoal">
                            {lead.firstName} {lead.lastName ?? ''}
                          </p>
                          <button
                            onClick={() => {
                              if (confirm('¿Borrar este lead?')) remove.mutate({ id: lead.id });
                            }}
                            className="opacity-0 group-hover:opacity-100 text-charcoal/30 hover:text-red-500 text-xs"
                          >
                            ×
                          </button>
                        </div>
                        {lead.eventType && (
                          <p className="text-xs text-charcoal/55 mb-2">
                            {lead.eventType.toLowerCase()}
                            {lead.estimatedGuests ? ` · ${lead.estimatedGuests} pax` : ''}
                          </p>
                        )}
                        <div className="space-y-0.5 text-xs text-charcoal/60">
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="h-3 w-3 flex-shrink-0" />
                            <span className="truncate">{lead.email}</span>
                          </div>
                          {lead.phone && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3" />
                              <span>{lead.phone}</span>
                            </div>
                          )}
                          {lead.estimatedDate && (
                            <div className="flex items-center gap-1.5">
                              <Calendar className="h-3 w-3" />
                              <span>{formatDate(lead.estimatedDate)}</span>
                            </div>
                          )}
                          {lead.estimatedBudget && (
                            <p className="text-charcoal/50 mt-1">
                              ~ {formatMoney(Number(lead.estimatedBudget), lead.budgetCurrency)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs text-charcoal/45 text-center">
        Arrastra los leads entre columnas para cambiar su estado.
      </p>
    </div>
  );
}

function NewLeadForm({
  onSubmit,
  onCancel,
  isPending,
}: {
  onSubmit: (data: any) => void;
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
          email: fd.get('email') as string,
          phone: (fd.get('phone') as string) || undefined,
          eventType: (fd.get('eventType') as string) || undefined,
          estimatedDate: fd.get('estimatedDate')
            ? new Date(fd.get('estimatedDate') as string)
            : undefined,
          estimatedGuests: fd.get('estimatedGuests')
            ? Number(fd.get('estimatedGuests'))
            : undefined,
          estimatedBudget: fd.get('estimatedBudget')
            ? Number(fd.get('estimatedBudget'))
            : undefined,
          location: (fd.get('location') as string) || undefined,
          message: (fd.get('message') as string) || undefined,
          source: (fd.get('source') as string) || 'OTHER',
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
          <Label htmlFor="email">Email *</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="phone">Teléfono</Label>
          <Input id="phone" name="phone" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="eventType">Tipo de evento</Label>
          <Select id="eventType" name="eventType" defaultValue="">
            <option value="">Sin definir</option>
            <option value="WEDDING">Boda</option>
            <option value="CORPORATE">Corporativo</option>
            <option value="BIRTHDAY">Cumpleaños</option>
            <option value="ANNIVERSARY">Aniversario</option>
            <option value="SOCIAL">Social</option>
            <option value="OTHER">Otro</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="source">¿Cómo nos contactó?</Label>
          <Select id="source" name="source" defaultValue="OTHER">
            <option value="WEBSITE">Sitio web</option>
            <option value="REFERRAL">Referido</option>
            <option value="INSTAGRAM">Instagram</option>
            <option value="GOOGLE_ADS">Google Ads</option>
            <option value="WEDDING_FAIR">Feria de bodas</option>
            <option value="PARTNER">Partner</option>
            <option value="OTHER">Otro</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="estimatedDate">Fecha tentativa</Label>
          <Input id="estimatedDate" name="estimatedDate" type="date" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="estimatedGuests">Invitados estimados</Label>
          <Input id="estimatedGuests" name="estimatedGuests" type="number" min={1} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="estimatedBudget">Presupuesto (COP)</Label>
          <Input id="estimatedBudget" name="estimatedBudget" type="number" min={0} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="location">Locación</Label>
          <Input id="location" name="location" placeholder="Cartagena, Bogotá..." />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="message">Mensaje del prospecto</Label>
        <Textarea id="message" name="message" rows={2} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Creando...' : 'Crear lead'}
        </Button>
      </div>
    </form>
  );
}
