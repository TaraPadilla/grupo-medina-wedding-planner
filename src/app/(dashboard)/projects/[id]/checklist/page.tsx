'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Check, Trash2, Calendar, AlertCircle } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { cn, formatDate } from '@/lib/utils';
import type { TaskPriority } from '@prisma/client';

const PRIORITY_VARIANT: Record<TaskPriority, 'default' | 'gold' | 'rose' | 'danger'> = {
  LOW: 'default',
  MEDIUM: 'gold',
  HIGH: 'rose',
  CRITICAL: 'danger',
};

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

export default function ChecklistPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const utils = api.useUtils();

  const { data: sections, isLoading } = api.checklist.byProject.useQuery({ projectId });
  const [addingToSection, setAddingToSection] = useState<string | null>(null);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [showNewSection, setShowNewSection] = useState(false);

  const toggleComplete = api.checklist.toggleComplete.useMutation({
    onSuccess: () => {
      utils.checklist.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const createSection = api.checklist.createSection.useMutation({
    onSuccess: () => {
      utils.checklist.byProject.invalidate({ projectId });
      setShowNewSection(false);
      setNewSectionTitle('');
    },
  });

  const createItem = api.checklist.createItem.useMutation({
    onSuccess: () => {
      utils.checklist.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
      setAddingToSection(null);
    },
  });

  const deleteItem = api.checklist.deleteItem.useMutation({
    onSuccess: () => {
      utils.checklist.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  const deleteSection = api.checklist.deleteSection.useMutation({
    onSuccess: () => {
      utils.checklist.byProject.invalidate({ projectId });
      utils.project.projectStats.invalidate({ id: projectId });
    },
  });

  if (isLoading) {
    return <div className="text-charcoal/50 text-sm">Cargando tareas...</div>;
  }

  const allTasks = sections?.flatMap((s) => s.items) ?? [];
  const completed = allTasks.filter((t) => t.status === 'COMPLETED').length;
  const total = allTasks.length;
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <p className="section-label">Tareas</p>
          <h1 className="font-serif text-3xl font-light text-charcoal">Checklist</h1>
          {total > 0 && (
            <p className="text-sm text-charcoal/60 mt-1">
              {completed} de {total} completadas · {progressPct}%
            </p>
          )}
        </div>
        <Button variant="outline" onClick={() => setShowNewSection(true)}>
          <Plus className="h-4 w-4" /> Nueva sección
        </Button>
      </div>

      {showNewSection && (
        <Card>
          <CardContent className="p-4 flex gap-2">
            <Input
              placeholder='Ej. "2 semanas antes"'
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              autoFocus
            />
            <Button
              onClick={() =>
                newSectionTitle.trim() &&
                createSection.mutate({ projectId, title: newSectionTitle.trim() })
              }
              disabled={createSection.isPending}
            >
              Crear
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setShowNewSection(false);
                setNewSectionTitle('');
              }}
            >
              Cancelar
            </Button>
          </CardContent>
        </Card>
      )}

      {!sections || sections.length === 0 ? (
        <Card>
          <EmptyState
            title="Sin tareas todavía"
            description="Crea tu primera sección para empezar a organizar."
            action={
              <Button onClick={() => setShowNewSection(true)}>
                <Plus className="h-4 w-4" /> Crear sección
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => (
            <Card key={section.id}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-serif text-xl text-charcoal">{section.title}</h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-charcoal/50">
                      {section.items.filter((i) => i.status === 'COMPLETED').length}/
                      {section.items.length}
                    </span>
                    <button
                      onClick={() => {
                        if (confirm(`¿Borrar la sección "${section.title}" y todas sus tareas?`)) {
                          deleteSection.mutate({ id: section.id });
                        }
                      }}
                      className="text-charcoal/40 hover:text-red-500 transition-colors p-1"
                      aria-label="Borrar sección"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  {section.items.map((item) => {
                    const overdue =
                      item.dueDate &&
                      item.status !== 'COMPLETED' &&
                      new Date(item.dueDate) < new Date();
                    return (
                      <div
                        key={item.id}
                        className="group flex items-start gap-3 py-2 border-b border-charcoal/5 last:border-0"
                      >
                        <button
                          onClick={() => toggleComplete.mutate({ id: item.id })}
                          className={cn(
                            'mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border transition-colors',
                            item.status === 'COMPLETED'
                              ? 'bg-sage-400 border-sage-400 text-white'
                              : 'border-charcoal/30 hover:border-rose-300 hover:bg-rose-50'
                          )}
                          aria-label="Marcar como completada"
                        >
                          {item.status === 'COMPLETED' && <Check className="h-3 w-3" strokeWidth={3} />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <p
                            className={cn(
                              'text-sm leading-snug',
                              item.status === 'COMPLETED'
                                ? 'line-through text-charcoal/45'
                                : 'text-charcoal'
                            )}
                          >
                            {item.title}
                          </p>
                          {item.description && (
                            <p className="text-xs text-charcoal/55 mt-0.5">{item.description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            {item.priority !== 'MEDIUM' && (
                              <Badge variant={PRIORITY_VARIANT[item.priority]}>
                                {PRIORITY_LABEL[item.priority]}
                              </Badge>
                            )}
                            {item.dueDate && (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 text-xs',
                                  overdue
                                    ? 'text-red-600 font-medium'
                                    : 'text-charcoal/55'
                                )}
                              >
                                {overdue && <AlertCircle className="h-3 w-3" />}
                                <Calendar className="h-3 w-3" />
                                {formatDate(item.dueDate, { day: '2-digit', month: 'short' })}
                              </span>
                            )}
                            {item.assignedTo && (
                              <span className="text-xs text-charcoal/55">
                                · {item.assignedTo.name}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (confirm('¿Borrar esta tarea?')) deleteItem.mutate({ id: item.id });
                          }}
                          className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1"
                          aria-label="Borrar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {addingToSection === section.id ? (
                  <NewItemForm
                    sectionId={section.id}
                    onCreate={(data) => createItem.mutate({ ...data, sectionId: section.id })}
                    onCancel={() => setAddingToSection(null)}
                    isPending={createItem.isPending}
                  />
                ) : (
                  <button
                    onClick={() => setAddingToSection(section.id)}
                    className="mt-3 flex items-center gap-2 text-sm text-charcoal/55 hover:text-rose-500 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" /> Agregar tarea
                  </button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function NewItemForm({
  onCreate,
  onCancel,
  isPending,
}: {
  sectionId: string;
  onCreate: (data: {
    title: string;
    description?: string;
    priority: TaskPriority;
    dueDate?: Date;
  }) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [dueDate, setDueDate] = useState('');

  return (
    <div className="mt-3 p-3 bg-cream rounded-lg space-y-2">
      <Input
        placeholder="Nombre de la tarea"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />
      <div className="flex gap-2">
        <Select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
          <option value="LOW">Prioridad baja</option>
          <option value="MEDIUM">Prioridad media</option>
          <option value="HIGH">Prioridad alta</option>
          <option value="CRITICAL">Crítica</option>
        </Select>
        <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          size="sm"
          onClick={() =>
            title.trim() &&
            onCreate({
              title: title.trim(),
              priority,
              dueDate: dueDate ? new Date(dueDate) : undefined,
            })
          }
          disabled={isPending}
        >
          Agregar
        </Button>
      </div>
    </div>
  );
}
