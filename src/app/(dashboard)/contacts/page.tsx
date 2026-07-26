'use client';

import { useState } from 'react';
import { Plus, Search, Users, Trash2, Mail, Phone, Instagram } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import type { ContactType } from '@prisma/client';

const TYPE_LABEL: Record<ContactType, string> = {
  CLIENT: 'Cliente',
  VENDOR: 'Proveedor',
  STAFF: 'Equipo',
  OTHER: 'Otro',
};

const TYPE_VARIANT: Record<ContactType, 'rose' | 'gold' | 'sage' | 'default'> = {
  CLIENT: 'rose',
  VENDOR: 'gold',
  STAFF: 'sage',
  OTHER: 'default',
};

const VENDOR_CATEGORIES = [
  'Catering', 'Floristería', 'Música / DJ', 'Fotografía', 'Video',
  'Decoración', 'Bartender', 'Hair & Makeup', 'Vestuario',
  'Transporte', 'Iluminación', 'Sonido', 'Hospedaje',
  'Repostería', 'Animación', 'Otro',
];

export default function ContactsPage() {
  const utils = api.useUtils();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<ContactType | 'ALL'>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const { data: contacts, isLoading } = api.contact.list.useQuery({
    type: typeFilter === 'ALL' ? undefined : typeFilter,
    search: search || undefined,
  });

  const create = api.contact.create.useMutation({
    onSuccess: () => {
      utils.contact.list.invalidate();
      setShowAdd(false);
    },
  });

  const remove = api.contact.softDelete.useMutation({
    onSuccess: () => utils.contact.list.invalidate(),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="section-label">Contactos</p>
          <h1 className="editorial-title">Directorio</h1>
          <p className="text-charcoal/60 mt-1 text-sm">
            Clientes, proveedores y equipo en un solo lugar.
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" /> Nuevo contacto
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-charcoal/40" />
          <Input
            placeholder="Buscar por nombre, email, empresa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as ContactType | 'ALL')}
          className="max-w-[180px]"
        >
          <option value="ALL">Todos los tipos</option>
          <option value="CLIENT">Clientes</option>
          <option value="VENDOR">Proveedores</option>
          <option value="STAFF">Equipo</option>
          <option value="OTHER">Otro</option>
        </Select>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Nuevo contacto</h3>
            <NewContactForm
              onSubmit={(data) => create.mutate(data)}
              onCancel={() => setShowAdd(false)}
              isPending={create.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando contactos...</div>
      ) : !contacts || contacts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-6 w-6" strokeWidth={1.5} />}
            title={search || typeFilter !== 'ALL' ? 'Sin resultados' : 'Aún no hay contactos'}
            description={
              search || typeFilter !== 'ALL'
                ? 'Prueba con otros filtros.'
                : 'Crea el primero para empezar tu directorio.'
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {contacts.map((c) => (
            <Card key={c.id} className="group hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-charcoal truncate">{c.displayName}</p>
                    {c.companyName && c.companyName !== c.displayName && (
                      <p className="text-xs text-charcoal/55">{c.companyName}</p>
                    )}
                  </div>
                  <Badge variant={TYPE_VARIANT[c.type]}>{TYPE_LABEL[c.type]}</Badge>
                </div>

                {c.vendorCategory && (
                  <p className="text-xs text-charcoal/55 mb-2">{c.vendorCategory}</p>
                )}

                <div className="space-y-1 text-xs text-charcoal/65">
                  {c.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3" />
                      <span className="truncate">{c.email}</span>
                    </div>
                  )}
                  {c.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3" />
                      <span>{c.phone}</span>
                    </div>
                  )}
                  {c.instagram && (
                    <div className="flex items-center gap-1.5">
                      <Instagram className="h-3 w-3" />
                      <span>{c.instagram}</span>
                    </div>
                  )}
                </div>

                {(c._count.projectClients > 0 || c._count.projectVendors > 0) && (
                  <p className="text-xs text-charcoal/45 mt-3 pt-3 border-t border-charcoal/5">
                    {c._count.projectClients + c._count.projectVendors} proyectos
                  </p>
                )}

                <button
                  onClick={() => {
                    if (confirm(`¿Borrar a ${c.displayName}?`)) remove.mutate({ id: c.id });
                  }}
                  className="opacity-0 group-hover:opacity-100 absolute top-3 right-3 text-charcoal/40 hover:text-red-500 transition-all p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function NewContactForm({
  onSubmit,
  onCancel,
  isPending,
}: {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [type, setType] = useState<ContactType>('CLIENT');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const firstName = fd.get('firstName') as string;
        const lastName = fd.get('lastName') as string;
        const companyName = fd.get('companyName') as string;
        const displayName =
          companyName?.trim() ||
          [firstName, lastName].filter(Boolean).join(' ').trim();

        onSubmit({
          type,
          firstName: firstName || undefined,
          lastName: lastName || undefined,
          companyName: companyName || undefined,
          displayName,
          email: (fd.get('email') as string) || undefined,
          phone: (fd.get('phone') as string) || undefined,
          whatsapp: (fd.get('whatsapp') as string) || undefined,
          instagram: (fd.get('instagram') as string) || undefined,
          city: (fd.get('city') as string) || undefined,
          vendorCategory: type === 'VENDOR' ? (fd.get('vendorCategory') as string) : undefined,
          internalNotes: (fd.get('internalNotes') as string) || undefined,
        });
      }}
      className="space-y-3"
    >
      <div className="space-y-1">
        <Label>Tipo</Label>
        <Select value={type} onChange={(e) => setType(e.target.value as ContactType)}>
          <option value="CLIENT">Cliente</option>
          <option value="VENDOR">Proveedor</option>
          <option value="STAFF">Equipo</option>
          <option value="OTHER">Otro</option>
        </Select>
      </div>

      {type === 'VENDOR' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="companyName">Nombre del negocio</Label>
            <Input id="companyName" name="companyName" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="vendorCategory">Categoría</Label>
            <Select id="vendorCategory" name="vendorCategory" defaultValue="">
              <option value="">Sin categoría</option>
              {VENDOR_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="firstName">{type === 'VENDOR' ? 'Persona contacto' : 'Nombre'}</Label>
          <Input id="firstName" name="firstName" />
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
          <Input id="phone" name="phone" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="whatsapp">WhatsApp</Label>
          <Input id="whatsapp" name="whatsapp" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="instagram">Instagram</Label>
          <Input id="instagram" name="instagram" placeholder="@usuario" />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="city">Ciudad</Label>
        <Input id="city" name="city" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="internalNotes">Notas internas</Label>
        <Textarea id="internalNotes" name="internalNotes" rows={2} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Guardando...' : 'Crear contacto'}
        </Button>
      </div>
    </form>
  );
}
