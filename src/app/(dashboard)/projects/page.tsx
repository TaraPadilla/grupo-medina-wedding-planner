import Link from 'next/link';
import { getApi } from '@/lib/trpc/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Calendar, MapPin, Users } from 'lucide-react';
import { formatDate, daysUntil } from '@/lib/utils';

export default async function ProjectsPage() {
  const api = await getApi();
  const projects = await api.project.list();

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <p className="section-label mb-3">Proyectos</p>
          <h1 className="editorial-title">Tus eventos</h1>
        </div>
        <Button asChild>
          <Link href="/projects/new">
            <Plus className="h-4 w-4" />
            Nuevo proyecto
          </Link>
        </Button>
      </div>

      {projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <p className="font-serif text-2xl text-charcoal mb-2">Aún no hay proyectos</p>
            <p className="text-charcoal/60 mb-6">
              Crea tu primer evento para empezar a organizar.
            </p>
            <Button asChild>
              <Link href="/projects/new">
                <Plus className="h-4 w-4" />
                Crear proyecto
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const days = daysUntil(p.eventDate);
            return (
              <Link key={p.id} href={`/projects/${p.id}`}>
                <Card className="group overflow-hidden transition-all hover:shadow-md">
                  <div className="relative h-40 bg-gradient-to-br from-rose-100 via-cream to-gold-100">
                    {p.coverImageUrl && (
                      <img
                        src={p.coverImageUrl}
                        alt={p.name}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    {days > 0 && days <= 90 && (
                      <span className="absolute top-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-charcoal backdrop-blur">
                        {days} días
                      </span>
                    )}
                  </div>
                  <CardContent className="p-5">
                    <p className="text-xs uppercase tracking-wider text-charcoal/50 mb-1">
                      {p.type.toLowerCase()}
                    </p>
                    <h3 className="font-serif text-xl text-charcoal group-hover:text-rose-500 transition-colors">
                      {p.name}
                    </h3>

                    <div className="mt-4 space-y-1.5 text-sm text-charcoal/60">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>{formatDate(p.eventDate)}</span>
                      </div>
                      {p.venue && (
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>{p.venue}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>{p._count.guests} invitados</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
