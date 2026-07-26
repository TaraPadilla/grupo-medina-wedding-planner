'use client';

import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';

const TYPE_LABEL: Record<string, string> = {
  WEDDING: 'Boda',
  CORPORATE: 'Corporativo',
  BIRTHDAY: 'Cumpleaños',
  ANNIVERSARY: 'Aniversario',
  SOCIAL: 'Social',
  OTHER: 'Otro',
};

export default function TemplatesSettingsPage() {
  const { data: templates, isLoading } = api.settings.listChecklistTemplates.useQuery();

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-charcoal mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Configuración
        </Link>
        <p className="section-label">Plantillas</p>
        <h1 className="editorial-title">Plantillas de checklist</h1>
        <p className="text-charcoal/60 mt-2 text-sm">
          Estas plantillas se aplican automáticamente al crear un proyecto del tipo correspondiente.
        </p>
      </div>

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando plantillas...</div>
      ) : !templates || templates.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin plantillas"
            description="Las plantillas se cargan inicialmente con el seed."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {templates.map((t) => {
            const totalItems = t.sections.reduce((sum, s) => sum + s._count.items, 0);
            return (
              <Card key={t.id}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-serif text-xl text-charcoal">{t.name}</p>
                      {t.description && (
                        <p className="text-sm text-charcoal/65 mt-0.5">{t.description}</p>
                      )}
                    </div>
                    <Badge variant="rose">{TYPE_LABEL[t.type] ?? t.type}</Badge>
                  </div>
                  <p className="text-xs text-charcoal/60">
                    {t.sections.length} secciones · {totalItems} tareas
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {t.sections.map((s) => (
                      <span
                        key={s.id}
                        className="text-xs px-2 py-0.5 rounded-full bg-cream text-charcoal/65"
                      >
                        {s.title} ({s._count.items})
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-xs text-charcoal/50">
        💡 La edición de plantillas desde la interfaz se implementará en una mejora posterior.
        Por ahora se modifican vía seed (`prisma/seed.ts`).
      </p>
    </div>
  );
}
