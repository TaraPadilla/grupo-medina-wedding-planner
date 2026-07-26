import { auth } from '@/server/auth/config';
import { getApi } from '@/lib/trpc/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, FolderHeart, Sparkles } from 'lucide-react';

export default async function DashboardPage() {
  const session = await auth();
  const api = await getApi();
  const stats = await api.project.stats();
  const upcoming = await api.project.list({ status: 'ACTIVE' });

  const firstName = session?.user?.name?.split(' ')[0] ?? 'allá';

  return (
    <div className="space-y-10 animate-fade-in">
      <div>
        <p className="section-label mb-3">Inicio</p>
        <h1 className="editorial-title">Hola, {firstName}.</h1>
        <p className="mt-2 text-charcoal/60">
          Esto es lo que está pasando hoy en Grupo Medina.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          icon={<FolderHeart className="h-5 w-5" strokeWidth={1.5} />}
          label="Proyectos activos"
          value={stats.active}
        />
        <StatCard
          icon={<Calendar className="h-5 w-5" strokeWidth={1.5} />}
          label="Próximos 30 días"
          value={stats.upcoming}
        />
        <StatCard
          icon={<Sparkles className="h-5 w-5" strokeWidth={1.5} />}
          label="Total proyectos"
          value={stats.total}
        />
      </div>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl font-light text-charcoal">Próximos eventos</h2>
          <a href="/projects" className="text-sm text-rose-500 hover:underline">
            Ver todos →
          </a>
        </div>

        {upcoming.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-charcoal/50">
              Aún no hay eventos activos. Crea tu primer proyecto desde la sección de Proyectos.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.slice(0, 6).map((p) => (
              <Card key={p.id} className="overflow-hidden">
                <div className="h-32 bg-gradient-to-br from-rose-100 to-gold-100" />
                <CardContent className="p-5">
                  <p className="text-xs uppercase tracking-wider text-charcoal/50">
                    {p.type.toLowerCase()}
                  </p>
                  <h3 className="mt-1 font-serif text-xl text-charcoal">{p.name}</h3>
                  <p className="mt-2 text-sm text-charcoal/60">
                    {new Date(p.eventDate).toLocaleDateString('es-CO', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  {p.venue && (
                    <p className="text-sm text-charcoal/50">{p.venue}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-sans font-normal text-charcoal/60">
          {label}
        </CardTitle>
        <div className="text-rose-400">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="font-serif text-4xl font-light text-charcoal">{value}</div>
      </CardContent>
    </Card>
  );
}
