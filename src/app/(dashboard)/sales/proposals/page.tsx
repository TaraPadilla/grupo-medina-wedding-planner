'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, ArrowLeft, FileText, Trash2 } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatMoney, formatDate } from '@/lib/utils';
import type { ProposalStatus, Currency } from '@prisma/client';

const STATUS_LABEL: Record<ProposalStatus, string> = {
  DRAFT: 'Borrador',
  SENT: 'Enviada',
  VIEWED: 'Vista',
  ACCEPTED: 'Aceptada',
  REJECTED: 'Rechazada',
  EXPIRED: 'Expirada',
};

const STATUS_VARIANT: Record<ProposalStatus, 'default' | 'gold' | 'sage' | 'rose' | 'outline'> = {
  DRAFT: 'outline',
  SENT: 'gold',
  VIEWED: 'rose',
  ACCEPTED: 'sage',
  REJECTED: 'outline',
  EXPIRED: 'default',
};

export default function ProposalsPage() {
  const utils = api.useUtils();
  const [showAdd, setShowAdd] = useState(false);

  const { data: proposals, isLoading } = api.proposal.list.useQuery({});
  const { data: contacts } = api.contact.list.useQuery({});

  const create = api.proposal.create.useMutation({
    onSuccess: () => {
      utils.proposal.list.invalidate();
      setShowAdd(false);
    },
  });

  const updateStatus = api.proposal.updateStatus.useMutation({
    onSuccess: () => utils.proposal.list.invalidate(),
  });

  const remove = api.proposal.delete.useMutation({
    onSuccess: () => utils.proposal.list.invalidate(),
  });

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
            <p className="section-label">Propuestas</p>
            <h1 className="editorial-title">Cotizaciones</h1>
          </div>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Nueva propuesta
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nueva propuesta</h3>
            <ProposalForm
              contacts={contacts ?? []}
              onSubmit={(data) => create.mutate(data)}
              onCancel={() => setShowAdd(false)}
              isPending={create.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando propuestas...</div>
      ) : !proposals || proposals.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin propuestas todavía"
            description="Crea la primera para enviar a un prospecto."
          />
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-charcoal/5">
              {proposals.map((p) => (
                <div
                  key={p.id}
                  className="group flex items-center gap-4 px-5 py-4 hover:bg-cream/40 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-mono text-xs text-charcoal/55">{p.number}</p>
                      <Badge variant={STATUS_VARIANT[p.status]}>
                        {STATUS_LABEL[p.status]}
                      </Badge>
                    </div>
                    <p className="font-medium text-charcoal mt-0.5">{p.title}</p>
                    <div className="flex gap-3 text-xs text-charcoal/55 mt-0.5">
                      {p.contact && <span>Para: {p.contact.displayName}</span>}
                      <span>· Creada: {formatDate(p.createdAt)}</span>
                      {p.validUntil && <span>· Válida hasta: {formatDate(p.validUntil)}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-serif text-lg text-charcoal">
                      {formatMoney(Number(p.total), p.currency)}
                    </p>
                    <p className="text-xs text-charcoal/55">{p._count.items} items</p>
                  </div>
                  <Select
                    value={p.status}
                    onChange={(e) =>
                      updateStatus.mutate({ id: p.id, status: e.target.value as ProposalStatus })
                    }
                    className="w-32 h-8 text-xs"
                  >
                    {(Object.keys(STATUS_LABEL) as ProposalStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                  <button
                    onClick={() => {
                      if (confirm(`¿Borrar la propuesta ${p.number}?`)) remove.mutate({ id: p.id });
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

function ProposalForm({
  contacts,
  onSubmit,
  onCancel,
  isPending,
}: {
  contacts: Array<{ id: string; displayName: string }>;
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [items, setItems] = useState([{ description: '', quantity: 1, unitPrice: 0 }]);
  const [currency, setCurrency] = useState<Currency>('COP');
  const [taxRate, setTaxRate] = useState(0);

  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        onSubmit({
          title: fd.get('title') as string,
          contactId: (fd.get('contactId') as string) || undefined,
          currency,
          taxRate,
          notes: (fd.get('notes') as string) || undefined,
          validUntil: fd.get('validUntil')
            ? new Date(fd.get('validUntil') as string)
            : undefined,
          items: items.filter((i) => i.description.trim() && i.unitPrice >= 0),
        });
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="title">Título *</Label>
          <Input id="title" name="title" placeholder="Ej. Coordinación boda María & Andrés" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="contactId">Cliente</Label>
          <Select id="contactId" name="contactId" defaultValue="">
            <option value="">Sin asignar</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.displayName}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Moneda</Label>
          <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="COP">COP</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="AUD">AUD</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="validUntil">Válida hasta</Label>
          <Input id="validUntil" name="validUntil" type="date" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Items</Label>
        {items.map((item, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2">
            <Input
              className="col-span-6"
              placeholder="Descripción"
              value={item.description}
              onChange={(e) => {
                const next = [...items];
                next[idx].description = e.target.value;
                setItems(next);
              }}
            />
            <Input
              type="number"
              min={1}
              step="0.01"
              className="col-span-2"
              placeholder="Cant"
              value={item.quantity}
              onChange={(e) => {
                const next = [...items];
                next[idx].quantity = Number(e.target.value) || 0;
                setItems(next);
              }}
            />
            <Input
              type="number"
              min={0}
              step="0.01"
              className="col-span-3"
              placeholder="Precio unit"
              value={item.unitPrice}
              onChange={(e) => {
                const next = [...items];
                next[idx].unitPrice = Number(e.target.value) || 0;
                setItems(next);
              }}
            />
            <button
              type="button"
              onClick={() => setItems(items.filter((_, i) => i !== idx))}
              className="col-span-1 text-charcoal/40 hover:text-red-500"
              disabled={items.length === 1}
            >
              ×
            </button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setItems([...items, { description: '', quantity: 1, unitPrice: 0 }])}
        >
          + Agregar item
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="taxRate">IVA (%)</Label>
          <Input
            id="taxRate"
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={taxRate}
            onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
          />
        </div>
        <div className="rounded-md bg-cream/60 p-3 text-right text-sm space-y-0.5">
          <p className="text-charcoal/60">Subtotal: {formatMoney(subtotal, currency)}</p>
          <p className="text-charcoal/60">IVA: {formatMoney(tax, currency)}</p>
          <p className="font-serif text-xl text-charcoal">{formatMoney(total, currency)}</p>
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="notes">Notas</Label>
        <Textarea id="notes" name="notes" rows={2} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Creando...' : 'Crear propuesta'}
        </Button>
      </div>
    </form>
  );
}
