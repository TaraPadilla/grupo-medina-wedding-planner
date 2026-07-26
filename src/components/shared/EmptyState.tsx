import { type ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cream text-rose-400">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-2xl font-light text-charcoal">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm text-charcoal/60">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
