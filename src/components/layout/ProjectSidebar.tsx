'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  CheckSquare,
  Clock,
  Users,
  Wallet,
  Palette,
  UsersRound,
  StickyNote,
  Folder,
  ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProjectSidebarProps {
  projectId: string;
  projectName: string;
}

export function ProjectSidebar({ projectId, projectName }: ProjectSidebarProps) {
  const pathname = usePathname();
  const base = `/projects/${projectId}`;

  const sections = [
    { name: 'Resumen', href: base, icon: LayoutDashboard },
    { name: 'Tareas', href: `${base}/checklist`, icon: CheckSquare },
    { name: 'Cronograma', href: `${base}/timeline`, icon: Clock },
    { name: 'Invitados', href: `${base}/guests`, icon: Users },
    { name: 'Presupuesto', href: `${base}/budget`, icon: Wallet },
    { name: 'Diseño', href: `${base}/design`, icon: Palette },
    { name: 'Proveedores', href: `${base}/vendors`, icon: UsersRound },
    { name: 'Notas', href: `${base}/notes`, icon: StickyNote },
    { name: 'Archivos', href: `${base}/files`, icon: Folder },
  ];

  return (
    <aside className="hidden w-56 flex-shrink-0 border-r border-charcoal/10 bg-white lg:block">
      <div className="border-b border-charcoal/10 px-5 py-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1 text-xs text-charcoal/55 hover:text-charcoal mb-2"
        >
          <ArrowLeft className="h-3 w-3" /> Proyectos
        </Link>
        <p className="font-serif text-base text-charcoal leading-snug truncate" title={projectName}>
          {projectName}
        </p>
      </div>

      <nav className="space-y-0.5 p-3">
        {sections.map((s) => {
          const isActive = pathname === s.href;
          const Icon = s.icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-rose-50 text-rose-500 font-medium'
                  : 'text-charcoal/70 hover:bg-cream hover:text-charcoal'
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              {s.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
