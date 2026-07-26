import Link from 'next/link';
import { Building2, Users, FileText, Plug } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const SECTIONS = [
  {
    href: '/settings/company',
    icon: Building2,
    title: 'Empresa',
    description: 'Datos generales, branding, prefijos de documentos',
  },
  {
    href: '/settings/team',
    icon: Users,
    title: 'Equipo',
    description: 'Usuarios, roles y permisos',
  },
  {
    href: '/settings/templates',
    icon: FileText,
    title: 'Plantillas',
    description: 'Plantillas de checklist por tipo de evento',
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <p className="section-label mb-2">Configuración</p>
        <h1 className="editorial-title">Ajustes</h1>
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

        <Card className="opacity-60">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cream text-charcoal/55">
                <Plug className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p className="font-serif text-xl text-charcoal">Integraciones</p>
                <p className="text-sm text-charcoal/55 mt-1">
                  Stripe, Wompi, Google Calendar, Resend, Cloudinary — se configuran en variables de entorno del deploy.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
