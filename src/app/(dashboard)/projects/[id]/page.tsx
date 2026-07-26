import Link from 'next/link';
import { getApi } from '@/lib/trpc/server';
import { Card, CardContent } from '@/components/ui/card';
import { formatMoney } from '@/lib/utils';
import { ArrowRight, Calendar, Users, Wallet, CheckSquare } from 'lucide-react';

export default async function ProjectDashboard({ params }: { params: { id: string } }) {
  const api = await getApi();
  const stats = await api.project.projectStats({ id: params.id });

  const days = stats.daysUntilEvent;
  const dayLabel =
    days < 0 ? 'evento finalizado' : days === 0 ? 'es hoy' : 'días para el evento';
  const dayCount = days < 0 ? Math.abs(days) : days;

  return (
    <div className="space-y-6 animate-fade-in">
      <p className="section-label">Resumen</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Countdown + Progreso */}
        <Card>
          <CardContent className="p-6">
            <p className="text-xs uppercase tracking-wider text-charcoal/55 mb-2">
              {days < 0 ? 'Hace' : 'Faltan'}
            </p>
            <div className="font-serif text-6xl font-light text-charcoal leading-none">
              {dayCount}
            </div>
            <p className="mt-2 text-sm text-charcoal/60">{dayLabel}</p>

            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-charcoal/60 mb-2">
                <span>Progreso de planificación</span>
                <span className="font-medium text-charcoal">{stats.tasks.progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-cream overflow-hidden">
                <div
                  className="h-full bg-rose-400 transition-all duration-500"
                  style={{ width: `${stats.tasks.progressPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-charcoal/55">
                {stats.tasks.completed} de {stats.tasks.total} tareas completadas
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Invitados */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs uppercase tracking-wider text-charcoal/55">Invitados</p>
              <Link
                href={`/projects/${params.id}/guests`}
                className="text-xs text-rose-500 hover:underline flex items-center gap-1"
              >
                Ver todos <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <GuestStat label="Confirmados" value={stats.guests.confirmed} color="text-sage-500" />
              <GuestStat label="Pendientes" value={stats.guests.pending} color="text-gold-500" />
              <GuestStat label="Declinaron" value={stats.guests.declined} color="text-charcoal/40" />
              <GuestStat label="Total" value={stats.guests.total} color="text-charcoal" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Presupuesto */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs uppercase tracking-wider text-charcoal/55">Presupuesto</p>
            <Link
              href={`/projects/${params.id}/budget`}
              className="text-xs text-rose-500 hover:underline flex items-center gap-1"
            >
              Ver detalle <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {stats.budget.estimated === 0 && stats.budget.actual === 0 ? (
            <p className="text-sm text-charcoal/55 py-4">
              Aún no hay presupuesto configurado.{' '}
              <Link
                href={`/projects/${params.id}/budget`}
                className="text-rose-500 hover:underline"
              >
                Configurar
              </Link>
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-serif text-3xl font-light text-charcoal">
                    {formatMoney(stats.budget.estimated, stats.currency)}
                  </p>
                  <p className="text-xs text-charcoal/55 mt-1">Presupuesto estimado</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-charcoal/55">Pagado</p>
                  <p className="font-serif text-xl text-charcoal mt-1">
                    {formatMoney(stats.budget.paid, stats.currency)}
                    <span className="ml-2 text-xs text-charcoal/50">
                      ({stats.budget.paidPct}%)
                    </span>
                  </p>
                </div>
              </div>
              <div className="mt-4 h-1.5 rounded-full bg-cream overflow-hidden">
                <div
                  className="h-full bg-gold-400 transition-all duration-500"
                  style={{ width: `${Math.min(stats.budget.paidPct, 100)}%` }}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Accesos rápidos */}
      <div>
        <h2 className="font-serif text-xl text-charcoal mb-3">Accesos rápidos</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <QuickLink
            href={`/projects/${params.id}/checklist`}
            icon={<CheckSquare className="h-4 w-4" strokeWidth={1.5} />}
            label="Tareas"
            badge={stats.tasks.total - stats.tasks.completed > 0 ? `${stats.tasks.total - stats.tasks.completed} pendientes` : undefined}
          />
          <QuickLink
            href={`/projects/${params.id}/timeline`}
            icon={<Calendar className="h-4 w-4" strokeWidth={1.5} />}
            label="Cronograma"
          />
          <QuickLink
            href={`/projects/${params.id}/guests`}
            icon={<Users className="h-4 w-4" strokeWidth={1.5} />}
            label="Invitados"
            badge={stats.guests.total > 0 ? `${stats.guests.total}` : undefined}
          />
          <QuickLink
            href={`/projects/${params.id}/budget`}
            icon={<Wallet className="h-4 w-4" strokeWidth={1.5} />}
            label="Presupuesto"
          />
        </div>
      </div>
    </div>
  );
}

function GuestStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <p className={`font-serif text-2xl ${color}`}>{value}</p>
      <p className="text-xs text-charcoal/60 mt-0.5">{label}</p>
    </div>
  );
}

function QuickLink({
  href,
  icon,
  label,
  badge,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  badge?: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-charcoal/10 bg-white p-4 hover:border-rose-200 hover:shadow-[0_2px_6px_rgba(44,40,37,0.04)] transition-all group"
    >
      <div className="flex items-center justify-between mb-2 text-rose-400">
        {icon}
        <ArrowRight className="h-3 w-3 text-charcoal/30 group-hover:text-rose-400 transition-colors" />
      </div>
      <p className="text-sm font-medium text-charcoal">{label}</p>
      {badge && <p className="text-xs text-charcoal/55 mt-0.5">{badge}</p>}
    </Link>
  );
}
