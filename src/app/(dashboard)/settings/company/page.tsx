'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { Currency } from '@prisma/client';

export default function CompanySettingsPage() {
  const utils = api.useUtils();
  const { data: company, isLoading } = api.settings.getCompany.useQuery();
  const [saved, setSaved] = useState(false);

  const update = api.settings.updateCompany.useMutation({
    onSuccess: () => {
      utils.settings.getCompany.invalidate();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    update.mutate({
      name: fd.get('name') as string,
      legalName: (fd.get('legalName') as string) || null,
      taxId: (fd.get('taxId') as string) || null,
      email: fd.get('email') as string,
      phone: (fd.get('phone') as string) || null,
      whatsapp: (fd.get('whatsapp') as string) || null,
      website: (fd.get('website') as string) || null,
      address: (fd.get('address') as string) || null,
      city: (fd.get('city') as string) || null,
      country: fd.get('country') as string,
      defaultCurrency: fd.get('defaultCurrency') as Currency,
      proposalPrefix: fd.get('proposalPrefix') as string,
      contractPrefix: fd.get('contractPrefix') as string,
      invoicePrefix: fd.get('invoicePrefix') as string,
      termsAndConditions: (fd.get('termsAndConditions') as string) || null,
    });
  }

  if (isLoading) {
    return <div className="text-charcoal/50 text-sm">Cargando...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-charcoal mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Configuración
        </Link>
        <p className="section-label">Empresa</p>
        <h1 className="editorial-title">Datos de la empresa</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-6">
            <section className="space-y-3">
              <h2 className="font-serif text-xl">Información general</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="name">Nombre comercial</Label>
                  <Input id="name" name="name" defaultValue={company?.name ?? ''} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="legalName">Razón social</Label>
                  <Input id="legalName" name="legalName" defaultValue={company?.legalName ?? ''} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="taxId">NIT</Label>
                  <Input id="taxId" name="taxId" defaultValue={company?.taxId ?? ''} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    defaultValue={company?.email ?? ''}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input id="phone" name="phone" defaultValue={company?.phone ?? ''} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="whatsapp">WhatsApp</Label>
                  <Input id="whatsapp" name="whatsapp" defaultValue={company?.whatsapp ?? ''} />
                </div>
                <div className="space-y-1 col-span-2">
                  <Label htmlFor="website">Sitio web</Label>
                  <Input id="website" name="website" defaultValue={company?.website ?? ''} />
                </div>
                <div className="space-y-1 col-span-2">
                  <Label htmlFor="address">Dirección</Label>
                  <Input id="address" name="address" defaultValue={company?.address ?? ''} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="city">Ciudad</Label>
                  <Input id="city" name="city" defaultValue={company?.city ?? ''} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="country">País</Label>
                  <Input
                    id="country"
                    name="country"
                    defaultValue={company?.country ?? 'Colombia'}
                  />
                </div>
              </div>
            </section>

            <hr className="border-charcoal/10" />

            <section className="space-y-3">
              <h2 className="font-serif text-xl">Numeración y moneda</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="defaultCurrency">Moneda por defecto</Label>
                  <Select
                    id="defaultCurrency"
                    name="defaultCurrency"
                    defaultValue={company?.defaultCurrency ?? 'COP'}
                  >
                    <option value="COP">COP</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="AUD">AUD</option>
                  </Select>
                </div>
                <div /> {/* spacer */}
                <div className="space-y-1">
                  <Label htmlFor="proposalPrefix">Prefijo propuestas</Label>
                  <Input
                    id="proposalPrefix"
                    name="proposalPrefix"
                    defaultValue={company?.proposalPrefix ?? 'PROP'}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="contractPrefix">Prefijo contratos</Label>
                  <Input
                    id="contractPrefix"
                    name="contractPrefix"
                    defaultValue={company?.contractPrefix ?? 'CONT'}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="invoicePrefix">Prefijo facturas</Label>
                  <Input
                    id="invoicePrefix"
                    name="invoicePrefix"
                    defaultValue={company?.invoicePrefix ?? 'INV'}
                  />
                </div>
              </div>
            </section>

            <hr className="border-charcoal/10" />

            <section className="space-y-3">
              <h2 className="font-serif text-xl">Términos y condiciones</h2>
              <Textarea
                name="termsAndConditions"
                rows={6}
                defaultValue={company?.termsAndConditions ?? ''}
                placeholder="Términos generales que aparecerán en propuestas y contratos por defecto..."
              />
            </section>

            <div className="flex items-center justify-end gap-3 pt-2">
              {saved && (
                <span className="text-sm text-sage-500">✓ Guardado</span>
              )}
              <Button type="submit" disabled={update.isPending}>
                <Save className="h-4 w-4" />
                {update.isPending ? 'Guardando...' : 'Guardar cambios'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
