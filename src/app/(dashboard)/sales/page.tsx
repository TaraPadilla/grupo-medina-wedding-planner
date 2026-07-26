import Link from 'next/link';
import { TrendingUp, FileText, FilePen, Receipt } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const SECTIONS = [
  {
    href: '/sales/leads',
    icon: TrendingUp,
    title: 'Leads',
    description: 'Pipeline de prospectos en formato kanban',
  },
  {
    href: '/sales/proposals',
    icon: FileText,
    title: 'Propuestas',
    description: 'Cotizaciones enviadas a clientes potenciales',
  },
  {
    href: '/sales/contracts',
    icon: FilePen,
    title: 'Contratos',
    description: 'Contratos digitales y registro de firma',
  },
  {
    href: '/sales/invoices',
    icon: Receipt,
    title: 'Facturas',
    description: 'Facturación y registro de pagos',
  },
];

export default function SalesPage() {
  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <p className="section-label mb-2">Ventas</p>
        <h1 className="editorial-title">CRM y facturación</h1>
        <p className="text-charcoal/60 mt-2">
          Desde el primer contacto hasta el pago final.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href}>
              <Card className="group transition-all hover:shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
                      <Icon className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="font-serif text-xl text-charcoal group-hover:text-rose-500 transition-colors">
                        {s.title}
                      </p>
                      <p className="text-sm text-charcoal/60 mt-1">{s.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
