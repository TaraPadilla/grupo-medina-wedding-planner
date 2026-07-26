'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, UsersRound, Trash2, Mail, Phone, Instagram } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatMoney } from '@/lib/utils';
import type { VendorBookingStatus, Currency } from '@prisma/client';

const STATUS_LABEL: Record<VendorBookingStatus, string> = {
  CONTACTED: 'Contactado',
  QUOTED: 'Cotizó',
  BOOKED: 'Reservado',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
};

const STATUS_VARIANT: Record<VendorBookingStatus, 'default' | 'gold' | 'sage' | 'rose' | 'outline'> = {
  CONTACTED: 'outline',
  QUOTED: 'gold',
  BOOKED: 'rose',
  COMPLETED: 'sage',
  CANCELLED: 'default',
};

export default function ProjectVendorsPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const utils = api.useUtils();

  const { data: projectVendors } = api.projectVendor.byProject.useQuery({ projectId });
  const { data: contacts } = api.contact.list.useQuery({ type: 'VENDOR' });
  const { data: project } = api.project.byId.useQuery({ id: projectId });
  const [showAdd, setShowAdd] = useState(false);

  const link = api.projectVendor.link.useMutation({
    onSuccess: () => {
      utils.projectVendor.byProject.invalidate({ projectId });
      setShowAdd(false);
    },
  });

  const updateStatus = api.projectVendor.updateStatus.useMutation({
    onSuccess: () => utils.projectVendor.byProject.invalidate({ projectId }),
  });

  const unlink = api.projectVendor.unlink.useMutation({
    onSuccess: () => utils.projectVendor.byProject.invalidate({ projectId }),
  });

  const projectCurrency = (project?.currency as Currency) ?? 'COP';
  const linkedIds = new Set(projectVendors?.map((pv) => pv.contactId) ?? []);
  const availableVendors = contacts?.filter((c) => !linkedIds.has(c.id)) ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <p className="section-label">Proveedores</p>
          <h1 className="font-serif text-3xl font-light text-charcoal">Proveedores del evento</h1>
        </div>
        <Button onClick={() => setShowAdd(true)} disabled={availableVendors.length === 0}>
          <Plus className="h-4 w-4" /> Vincular proveedor
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Vincular proveedor</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                link.mutate({
                  projectId,
                  contactId: fd.get('contactId') as string,
                  service: fd.get('service') as string,
                  agreedAmount: fd.get('agreedAmount')
                    ? Number(fd.get('agreedAmount'))
                    : undefined,
                  currency: projectCurrency,
                  notes: (fd.get('notes') as string) || undefined,
                });
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="contactId">Proveedor *</Label>
                  <Select id="contactId" name="contactId" required defaultValue="">
                    <option value="" disabled>Seleccionar...</option>
                    {availableVendors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName}
                        {c.vendorCategory ? ` (${c.vendorCategory})` : ''}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="service">Servicio *</Label>
                  <Input
                    id="service"
                    name="service"
                    placeholder="Catering, Flores, Música..."
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="agreedAmount">
                    Monto acordado ({projectCurrency})
                  </Label>
                  <Input id="agreedAmount" name="agreedAmount" type="number" min={0} step="0.01" />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="notes">Notas</Label>
                <Input id="notes" name="notes" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={link.isPending}>
                  Vincular
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!projectVendors || projectVendors.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UsersRound className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin proveedores vinculados"
            description={
              availableVendors.length === 0
                ? 'Primero crea proveedores en la sección de Contactos. Después podrás vincularlos a este proyecto.'
                : 'Vincula los proveedores que vas a contratar para este evento.'
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {projectVendors.map((pv) => (
            <Card key={pv.id} className="group">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-charcoal">{pv.contact.displayName}</p>
                    <p className="text-xs text-charcoal/55">{pv.service}</p>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm(`¿Desvincular a ${pv.contact.displayName}?`))
                        unlink.mutate({ id: pv.id });
                    }}
                    className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1 text-xs text-charcoal/65 mb-3">
                  {pv.contact.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3" /> {pv.contact.email}
                    </div>
                  )}
                  {pv.contact.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3" /> {pv.contact.phone}
                    </div>
                  )}
                  {pv.contact.instagram && (
                    <div className="flex items-center gap-1.5">
                      <Instagram className="h-3 w-3" /> {pv.contact.instagram}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <Select
                    value={pv.status}
                    onChange={(e) =>
                      updateStatus.mutate({
                        id: pv.id,
                        status: e.target.value as VendorBookingStatus,
                      })
                    }
                    className="w-36 h-8 text-xs"
                  >
                    {(Object.keys(STATUS_LABEL) as VendorBookingStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                  {pv.agreedAmount && (
                    <p className="font-serif text-lg text-charcoal">
                      {formatMoney(Number(pv.agreedAmount), pv.currency)}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
