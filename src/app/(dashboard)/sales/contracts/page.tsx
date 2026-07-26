'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, ArrowLeft, FilePen, Trash2 } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatDate } from '@/lib/utils';
import type { ContractStatus } from '@prisma/client';

const STATUS_LABEL: Record<ContractStatus, string> = {
  DRAFT: 'Borrador',
  PENDING_SIGNATURE: 'Pendiente de firma',
  SIGNED: 'Firmado',
  CANCELLED: 'Cancelado',
};

const STATUS_VARIANT: Record<ContractStatus, 'default' | 'gold' | 'sage' | 'outline'> = {
  DRAFT: 'outline',
  PENDING_SIGNATURE: 'gold',
  SIGNED: 'sage',
  CANCELLED: 'default',
};

export default function ContractsPage() {
  const utils = api.useUtils();
  const [showAdd, setShowAdd] = useState(false);

  const { data: contracts, isLoading } = api.contract.list.useQuery({});
  const { data: contacts } = api.contact.list.useQuery({});

  const create = api.contract.create.useMutation({
    onSuccess: () => {
      utils.contract.list.invalidate();
      setShowAdd(false);
    },
  });

  const markSigned = api.contract.markSigned.useMutation({
    onSuccess: () => utils.contract.list.invalidate(),
  });

  const remove = api.contract.delete.useMutation({
    onSuccess: () => utils.contract.list.invalidate(),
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
            <p className="section-label">Contratos</p>
            <h1 className="editorial-title">Contratos digitales</h1>
          </div>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Nuevo contrato
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nuevo contrato</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                create.mutate({
                  title: fd.get('title') as string,
                  contactId: fd.get('contactId') as string,
                  content: fd.get('content') as string,
                });
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="title">Título *</Label>
                  <Input id="title" name="title" placeholder="Contrato de servicios..." required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="contactId">Cliente *</Label>
                  <Select id="contactId" name="contactId" required defaultValue="">
                    <option value="" disabled>Seleccionar...</option>
                    {(contacts ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="content">Contenido del contrato *</Label>
                <Textarea
                  id="content"
                  name="content"
                  rows={8}
                  placeholder="Cláusulas, términos y condiciones..."
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={create.isPending}>
                  Crear contrato
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando contratos...</div>
      ) : !contracts || contracts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FilePen className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin contratos todavía"
            description="Crea el primero. Una vez firmado, podrás marcarlo como firmado con datos del firmante."
          />
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-charcoal/5">
              {contracts.map((c) => (
                <div
                  key={c.id}
                  className="group flex items-center gap-4 px-5 py-4 hover:bg-cream/40 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-mono text-xs text-charcoal/55">{c.number}</p>
                      <Badge variant={STATUS_VARIANT[c.status]}>{STATUS_LABEL[c.status]}</Badge>
                    </div>
                    <p className="font-medium text-charcoal mt-0.5">{c.title}</p>
                    <div className="flex gap-3 text-xs text-charcoal/55 mt-0.5">
                      {c.contact && <span>Para: {c.contact.displayName}</span>}
                      <span>· Creado: {formatDate(c.createdAt)}</span>
                      {c.signedAt && <span>· Firmado: {formatDate(c.signedAt)}</span>}
                    </div>
                  </div>
                  {c.status !== 'SIGNED' && c.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const name = prompt('Nombre completo del firmante:');
                        if (!name) return;
                        const email = prompt('Email del firmante:');
                        if (!email) return;
                        markSigned.mutate({ id: c.id, signedByName: name, signedByEmail: email });
                      }}
                    >
                      Marcar firmado
                    </Button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm(`¿Borrar el contrato ${c.number}?`)) remove.mutate({ id: c.id });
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

      <p className="text-xs text-charcoal/45">
        💡 La firma electrónica con validez legal (DocuSign, HelloSign) se integra en una fase posterior.
        Por ahora, marcar como firmado registra el evento manualmente.
      </p>
    </div>
  );
}
