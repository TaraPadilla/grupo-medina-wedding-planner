'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FolderHeart,
  Calendar,
  Users,
  TrendingUp,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Inicio', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Proyectos', href: '/projects', icon: FolderHeart },
  { name: 'Calendario', href: '/calendar', icon: Calendar },
  { name: 'Contactos', href: '/contacts', icon: Users },
  { name: 'Ventas', href: '/sales', icon: TrendingUp },
  { name: 'Configuración', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 flex-shrink-0 border-r border-charcoal/10 bg-white lg:block">
      <div className="flex h-16 items-center border-b border-charcoal/10 px-6">
        <Link href="/dashboard" className="font-serif text-xl tracking-tight text-charcoal">
          Grupo Medina
        </Link>
      </div>

      <nav className="space-y-1 p-3">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                isActive
                  ? 'bg-rose-50 text-rose-500 font-medium'
                  : 'text-charcoal/70 hover:bg-cream hover:text-charcoal'
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
