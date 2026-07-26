'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, ArrowLeft, Receipt, Trash2, DollarSign } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatMoney, formatDate, cn } from '@/lib/utils';
import type { InvoiceStatus, Currency, PaymentMethod } from '@prisma/client';

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  DRAFT: 'Borrador',
  SENT: 'Enviada',
  PARTIALLY_PAID: 'Parcial',
  PAID: 'Pagada',
  OVERDUE: 'Vencida',
  CANCELLED: 'Cancelada',
};

const STATUS_VARIANT: Record<InvoiceStatus, 'default' | 'gold' | 'sage' | 'rose' | 'outline' | 'danger'> = {
  DRAFT: 'outline',
  SENT: 'gold',
  PARTIALLY_PAID: 'rose',
  PAID: 'sage',
  OVERDUE: 'danger',
  CANCELLED: 'default',
};

export default function InvoicesPage() {
  const utils = api.useUtils();
  const [showAdd, setShowAdd] = useState(false);

  const { data: invoices, isLoading } = api.invoice.list.useQuery({});
  const { data: contacts } = api.contact.list.useQuery({});

  const create = api.invoice.create.useMutation({
    onSuccess: () => {
      utils.invoice.list.invalidate();
      setShowAdd(false);
    },
  });

  const addPayment = api.invoice.addPayment.useMutation({
    onSuccess: () => utils.invoice.list.invalidate(),
  });

  const remove = api.invoice.delete.useMutation({
    onSuccess: () => utils.invoice.list.invalidate(),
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
            <p className="section-label">Facturas</p>
            <h1 className="editorial-title">Facturación y pagos</h1>
          </div>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Nueva factura
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nueva factura</h3>
            <InvoiceForm
              contacts={contacts ?? []}
              onSubmit={(data) => create.mutate(data)}
              onCancel={() => setShowAdd(false)}
              isPending={create.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando facturas...</div>
      ) : !invoices || invoices.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Receipt className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin facturas todavía"
            description="Crea la primera para empezar a llevar el control de cobros."
          />
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-charcoal/5">
              {invoices.map((inv) => {
                const overdue =
                  inv.status !== 'PAID' &&
                  inv.status !== 'CANCELLED' &&
                  new Date(inv.dueDate) < new Date();
                return (
                  <div
                    key={inv.id}
                    className="group flex items-center gap-4 px-5 py-4 hover:bg-cream/40 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-mono text-xs text-charcoal/55">{inv.number}</p>
                        <Badge variant={overdue ? 'danger' : STATUS_VARIANT[inv.status]}>
                          {overdue ? 'Vencida' : STATUS_LABEL[inv.status]}
                        </Badge>
                      </div>
                      <p className="font-medium text-charcoal mt-0.5">
                        {inv.contact?.displayName ?? '—'}
                      </p>
                      <div className="flex gap-3 text-xs text-charcoal/55 mt-0.5">
                        <span>Emitida: {formatDate(inv.issueDate)}</span>
                        <span className={cn(overdue && 'text-red-600 font-medium')}>
                          · Vence: {formatDate(inv.dueDate)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-serif text-lg text-charcoal">
                        {formatMoney(Number(inv.total), inv.currency)}
                      </p>
                      {Number(inv.amountPaid) > 0 && (
                        <p className="text-xs text-sage-500">
                          Pagado: {formatMoney(Number(inv.amountPaid), inv.currency)}
                        </p>
                      )}
                    </div>
                    {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                      <PaymentDialog
                        invoiceId={inv.id}
                        currency={inv.currency}
                        remaining={Number(inv.total) - Number(inv.amountPaid)}
                        onPay={(data) => addPayment.mutate(data)}
                      />
                    )}
                    <button
                      onClick={() => {
                        if (confirm(`¿Borrar la factura ${inv.number}?`))
                          remove.mutate({ id: inv.id });
                      }}
                      className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function InvoiceForm({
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
          contactId: fd.get('contactId') as string,
          dueDate: new Date(fd.get('dueDate') as string),
          currency,
          taxRate,
          notes: (fd.get('notes') as string) || undefined,
          items: items.filter((i) => i.description.trim() && i.unitPrice >= 0),
        });
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1 col-span-2">
          <Label htmlFor="contactId">Cliente *</Label>
          <Select id="contactId" name="contactId" required defaultValue="">
            <option value="" disabled>Seleccionar...</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.displayName}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="dueDate">Vence *</Label>
          <Input id="dueDate" name="dueDate" type="date" required />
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
              placeholder="Precio"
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

      <div className="grid grid-cols-3 gap-3">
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
        <div className="rounded-md bg-cream/60 p-3 text-right text-sm flex flex-col justify-center">
          <p className="text-xs text-charcoal/60">Total</p>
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
          {isPending ? 'Creando...' : 'Crear factura'}
        </Button>
      </div>
    </form>
  );
}

function PaymentDialog({
  invoiceId,
  currency,
  remaining,
  onPay,
}: {
  invoiceId: string;
  currency: Currency;
  remaining: number;
  onPay: (data: any) => void;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-charcoal/50 hover:text-sage-500 transition-colors p-1.5"
        title="Registrar pago"
      >
        <DollarSign className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="absolute z-10 bg-white border border-charcoal/15 rounded-lg shadow-lg p-3 w-72 space-y-2">
      <p className="text-xs font-medium text-charcoal/70">Registrar pago</p>
      <p className="text-xs text-charcoal/55">
        Pendiente: {formatMoney(remaining, currency)}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const amount = Number(fd.get('amount'));
          if (amount > 0) {
            onPay({
              invoiceId,
              amount,
              currency,
              method: fd.get('method') as PaymentMethod,
              paidAt: new Date(fd.get('paidAt') as string),
              reference: (fd.get('reference') as string) || undefined,
            });
            setOpen(false);
          }
        }}
        className="space-y-2"
      >
        <Input
          type="number"
          name="amount"
          min={0.01}
          step="0.01"
          defaultValue={remaining}
          placeholder={`Monto (${currency})`}
          autoFocus
          required
        />
        <Select name="method" defaultValue="BANK_TRANSFER">
          <option value="CASH">Efectivo</option>
          <option value="BANK_TRANSFER">Transferencia</option>
          <option value="CREDIT_CARD">Tarjeta crédito</option>
          <option value="STRIPE">Stripe</option>
          <option value="WOMPI">Wompi</option>
          <option value="PAYU">PayU</option>
          <option value="OTHER">Otro</option>
        </Select>
        <Input
          type="date"
          name="paidAt"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
        <Input name="reference" placeholder="# referencia (opcional)" />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button type="submit" size="sm">
            Registrar
          </Button>
        </div>
      </form>
    </div>
  );
}
