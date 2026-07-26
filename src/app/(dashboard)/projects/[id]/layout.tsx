import { notFound } from 'next/navigation';
import { getApi } from '@/lib/trpc/server';
import { ProjectSidebar } from '@/components/layout/ProjectSidebar';
import { formatDate } from '@/lib/utils';
import { MapPin } from 'lucide-react';

const TYPE_LABELS: Record<string, string> = {
  WEDDING: 'Boda',
  CORPORATE: 'Corporativo',
  BIRTHDAY: 'Cumpleaños',
  ANNIVERSARY: 'Aniversario',
  SOCIAL: 'Social',
  OTHER: 'Otro',
};

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const api = await getApi();
  let project;
  try {
    project = await api.project.byId({ id: params.id });
  } catch {
    notFound();
  }

  return (
    <div className="-mx-6 -my-8 lg:-mx-10 min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Hero del proyecto */}
      <div
        className="relative bg-gradient-to-br from-rose-100 via-cream to-gold-100 px-6 py-8 lg:px-10"
        style={
          project.coverImageUrl
            ? {
                backgroundImage: `linear-gradient(rgba(250,247,242,0.65), rgba(250,247,242,0.85)), url(${project.coverImageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
      >
        <div className="max-w-7xl mx-auto">
          <p className="section-label mb-2">
            {TYPE_LABELS[project.type] ?? project.type} · {formatDate(project.eventDate)}
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-light text-charcoal">
            {project.name}
          </h1>
          {project.venue && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-charcoal/65">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
              {project.venue}
              {project.city && `, ${project.city}`}
            </p>
          )}
        </div>
      </div>

      {/* Body con sidebar contextual + content */}
      <div className="flex flex-1 bg-cream">
        <ProjectSidebar projectId={project.id} projectName={project.name} />
        <div className="flex-1 px-6 py-8 lg:px-10 overflow-y-auto">
          <div className="max-w-6xl mx-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}
