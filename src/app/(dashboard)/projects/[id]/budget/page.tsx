'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Wallet, Trash2, ChevronDown, ChevronRight, DollarSign } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatMoney, cn } from '@/lib/utils';
import type { Currency, PaymentMethod } from '@prisma/client';

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'BANK_TRANSFER', label: 'Transferencia bancaria' },
  { value: 'CREDIT_CARD', label: 'Tarjeta de crédito' },
  { value: 'DEBIT_CARD', label: 'Tarjeta débito' },
  { value: 'STRIPE', label: 'Stripe' },
  { value: 'WOMPI', label: 'Wompi' },
  { value: 'PAYU', label: 'PayU' },
  { value: 'OTHER', label: 'Otro' },
];

const SUGGESTED_CATEGORIES = [
  'Venue', 'Catering', 'Bar', 'Flores', 'Música / DJ',
  'Fotografía', 'Video', 'Decoración', 'Vestido y traje',
  'Hair & Makeup', 'Invitaciones', 'Transporte', 'Hospedaje',
];

export default function BudgetPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const utils = api.useUtils();

  const { data: categories, isLoading } = api.budget.byProject.useQuery({ projectId });
  const { data: project } = api.project.byId.useQuery({ id: projectId });
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());

  const projectCurrency = (project?.currency as Currency) ?? 'COP';

  const createCategory = api.budget.createCategory.useMutation({
    onSuccess: () => {
      utils.budget.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
      setShowNewCategory(false);
    },
  });

  const deleteCategory = api.budget.deleteCategory.useMutation({
    onSuccess: () => {
      utils.budget.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const createItem = api.budget.createItem.useMutation({
    onSuccess: () => {
      utils.budget.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const deleteItem = api.budget.deleteItem.useMutation({
    onSuccess: () => {
      utils.budget.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const addPayment = api.budget.addPayment.useMutation({
    onSuccess: () => {
      utils.budget.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  function toggle(catId: string) {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  }

  if (isLoading) {
    return <div className="text-charcoal/50 text-sm">Cargando presupuesto...</div>;
  }

  // Totales globales
  let grandEstimated = 0;
  let grandActual = 0;
  let grandPaid = 0;
  for (const cat of categories ?? []) {
    grandEstimated += cat.totals.estimated;
    grandActual += cat.totals.actual;
    grandPaid += cat.totals.paid;
  }
  const overBudget = grandActual > grandEstimated && grandEstimated > 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="section-label">Presupuesto</p>
          <h1 className="font-serif text-3xl font-light text-charcoal">Presupuesto</h1>
        </div>
        <Button onClick={() => setShowNewCategory(true)}>
          <Plus className="h-4 w-4" /> Nueva categoría
        </Button>
      </div>

      {/* Resumen total */}
      {(categories?.length ?? 0) > 0 && (
        <Card>
          <CardContent className="p-5">
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal/55 mb-1">Estimado</p>
                <p className="font-serif text-2xl text-charcoal">
                  {formatMoney(grandEstimated, projectCurrency)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal/55 mb-1">Real</p>
                <p
                  className={cn(
                    'font-serif text-2xl',
                    overBudget ? 'text-red-600' : 'text-charcoal'
                  )}
                >
                  {formatMoney(grandActual, projectCurrency)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal/55 mb-1">Pagado</p>
                <p className="font-serif text-2xl text-sage-500">
                  {formatMoney(grandPaid, projectCurrency)}
                </p>
              </div>
            </div>
            {overBudget && (
              <p className="mt-3 text-sm text-red-600">
                ⚠ El gasto real supera el presupuesto estimado en{' '}
                {formatMoney(grandActual - grandEstimated, projectCurrency)}.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {showNewCategory && (
        <NewCategoryForm
          projectCurrency={projectCurrency}
          onSubmit={(data) => createCategory.mutate({ projectId, ...data })}
          onCancel={() => setShowNewCategory(false)}
          isPending={createCategory.isPending}
        />
      )}

      {!categories || categories.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Wallet className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin categorías de presupuesto"
            description="Crea categorías como Venue, Catering, Flores... y dentro agrega los items con sus pagos."
            action={
              !showNewCategory && (
                <Button onClick={() => setShowNewCategory(true)}>
                  <Plus className="h-4 w-4" /> Crear primera categoría
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => {
            const isExpanded = expandedCats.has(cat.id);
            const catOver = cat.totals.actual > cat.totals.estimated && cat.totals.estimated > 0;
            return (
              <Card key={cat.id}>
                <CardContent className="p-0">
                  <button
                    onClick={() => toggle(cat.id)}
                    className="w-full p-5 text-left hover:bg-cream/30 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 flex-1">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-charcoal/50" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-charcoal/50" />
                        )}
                        <div>
                          <p className="font-serif text-xl text-charcoal">{cat.name}</p>
                          <p className="text-xs text-charcoal/55">
                            {cat.items.length} items ·{' '}
                            {formatMoney(cat.totals.actual, projectCurrency)} de{' '}
                            {formatMoney(cat.totals.estimated, projectCurrency)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={cn(
                            'font-serif text-lg',
                            catOver ? 'text-red-600' : 'text-charcoal'
                          )}
                        >
                          {formatMoney(cat.totals.estimated, projectCurrency)}
                        </p>
                      </div>
                    </div>

                    {cat.totals.estimated > 0 && (
                      <div className="mt-3 h-1 rounded-full bg-cream overflow-hidden">
                        <div
                          className={cn(
                            'h-full',
                            catOver ? 'bg-red-400' : 'bg-gold-400'
                          )}
                          style={{
                            width: `${Math.min((cat.totals.actual / cat.totals.estimated) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    )}
                  </button>

                  {isExpanded && (
                    <div className="border-t border-charcoal/5 p-5 space-y-3">
                      {cat.items.length > 0 && (
                        <div className="space-y-2">
                          {cat.items.map((item) => {
                            const itemPaid = item.payments.reduce(
                              (sum, p) => sum + Number(p.amount),
                              0
                            );
                            return (
                              <div
                                key={item.id}
                                className="group flex items-center gap-3 p-3 rounded-md bg-cream/40"
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-charcoal">{item.description}</p>
                                  {item.vendorContact && (
                                    <p className="text-xs text-charcoal/55">
                                      {item.vendorContact.displayName}
                                    </p>
                                  )}
                                </div>
                                <div className="text-right text-xs">
                                  <p className="text-charcoal/55">
                                    Est: {formatMoney(Number(item.estimated), projectCurrency)}
                                  </p>
                                  <p className="text-charcoal">
                                    Real: {formatMoney(Number(item.actual), projectCurrency)}
                                  </p>
                                  {itemPaid > 0 && (
                                    <p className="text-sage-500">
                                      Pagado: {formatMoney(itemPaid, projectCurrency)}
                                    </p>
                                  )}
                                </div>
                                <PaymentDialog
                                  itemId={item.id}
                                  currency={projectCurrency}
                                  onPay={(data) => addPayment.mutate(data)}
                                />
                                <button
                                  onClick={() => {
                                    if (confirm(`¿Borrar "${item.description}"?`))
                                      deleteItem.mutate({ id: item.id });
                                  }}
                                  className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <NewItemForm
                        categoryId={cat.id}
                        projectCurrency={projectCurrency}
                        onSubmit={(data) => createItem.mutate(data)}
                        isPending={createItem.isPending}
                      />

                      <button
                        onClick={() => {
                          if (confirm(`¿Borrar la categoría "${cat.name}"?`))
                            deleteCategory.mutate({ id: cat.id });
                        }}
                        className="text-xs text-charcoal/45 hover:text-red-500 transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Borrar categoría
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NewCategoryForm({
  projectCurrency,
  onSubmit,
  onCancel,
  isPending,
}: {
  projectCurrency: Currency;
  onSubmit: (data: { name: string; estimated: number; currency: Currency }) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [name, setName] = useState('');
  const [estimated, setEstimated] = useState('');

  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <h3 className="font-serif text-lg">Nueva categoría</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>Nombre</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Catering"
              list="suggested-cats"
              autoFocus
            />
            <datalist id="suggested-cats">
              {SUGGESTED_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1">
            <Label>Estimado ({projectCurrency})</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={estimated}
              onChange={(e) => setEstimated(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            onClick={() =>
              name.trim() &&
              onSubmit({
                name: name.trim(),
                estimated: Number(estimated) || 0,
                currency: projectCurrency,
              })
            }
            disabled={isPending}
          >
            Crear categoría
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function NewItemForm({
  categoryId,
  projectCurrency,
  onSubmit,
  isPending,
}: {
  categoryId: string;
  projectCurrency: Currency;
  onSubmit: (data: {
    categoryId: string;
    description: string;
    estimated: number;
    actual: number;
    currency: Currency;
  }) => void;
  isPending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [estimated, setEstimated] = useState('');
  const [actual, setActual] = useState('');

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-sm text-rose-500 hover:underline flex items-center gap-1"
      >
        <Plus className="h-3.5 w-3.5" /> Agregar item
      </button>
    );
  }

  return (
    <div className="p-3 bg-white border border-charcoal/10 rounded-md space-y-2">
      <Input
        placeholder="Descripción del item"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        autoFocus
      />
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="number"
          min={0}
          step="0.01"
          value={estimated}
          onChange={(e) => setEstimated(e.target.value)}
          placeholder={`Estimado (${projectCurrency})`}
        />
        <Input
          type="number"
          min={0}
          step="0.01"
          value={actual}
          onChange={(e) => setActual(e.target.value)}
          placeholder={`Real (${projectCurrency})`}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setOpen(false);
            setDescription('');
            setEstimated('');
            setActual('');
          }}
        >
          Cancelar
        </Button>
        <Button
          size="sm"
          onClick={() => {
            if (!description.trim()) return;
            onSubmit({
              categoryId,
              description: description.trim(),
              estimated: Number(estimated) || 0,
              actual: Number(actual) || 0,
              currency: projectCurrency,
            });
            setOpen(false);
            setDescription('');
            setEstimated('');
            setActual('');
          }}
          disabled={isPending}
        >
          Agregar
        </Button>
      </div>
    </div>
  );
}

function PaymentDialog({
  itemId,
  currency,
  onPay,
}: {
  itemId: string;
  currency: Currency;
  onPay: (data: {
    budgetItemId: string;
    amount: number;
    currency: Currency;
    method: PaymentMethod;
    paidAt: Date;
    reference?: string;
  }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('BANK_TRANSFER');
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10));

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-charcoal/50 hover:text-sage-500 transition-colors p-1"
        title="Registrar pago"
      >
        <DollarSign className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="absolute z-10 bg-white border border-charcoal/15 rounded-lg shadow-lg p-3 w-72 space-y-2">
      <p className="text-xs font-medium text-charcoal/70">Registrar pago</p>
      <Input
        type="number"
        min={0.01}
        step="0.01"
        placeholder={`Monto (${currency})`}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        autoFocus
      />
      <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
        {PAYMENT_METHODS.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </Select>
      <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const num = Number(amount);
            if (num > 0) {
              onPay({
                budgetItemId: itemId,
                amount: num,
                currency,
                method,
                paidAt: new Date(paidAt),
              });
              setOpen(false);
              setAmount('');
            }
          }}
        >
          Registrar
        </Button>
      </div>
    </div>
  );
}
