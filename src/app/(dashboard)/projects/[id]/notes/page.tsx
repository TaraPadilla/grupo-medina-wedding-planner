'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, StickyNote, Trash2, Pin, Lock, Globe } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatDate } from '@/lib/utils';

export default function NotesPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const utils = api.useUtils();

  const { data: notes, isLoading } = api.note.byProject.useQuery({ projectId });
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const create = api.note.create.useMutation({
    onSuccess: () => {
      utils.note.byProject.invalidate({ projectId });
      setShowAdd(false);
    },
  });

  const update = api.note.update.useMutation({
    onSuccess: () => {
      utils.note.byProject.invalidate({ projectId });
      setEditingId(null);
    },
  });

  const remove = api.note.delete.useMutation({
    onSuccess: () => utils.note.byProject.invalidate({ projectId }),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <p className="section-label">Notas</p>
          <h1 className="font-serif text-3xl font-light text-charcoal">Notas del proyecto</h1>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" /> Nueva nota
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="p-5">
            <NoteForm
              onSubmit={(data) => create.mutate({ projectId, ...data })}
              onCancel={() => setShowAdd(false)}
              isPending={create.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando notas...</div>
      ) : !notes || notes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<StickyNote className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin notas todavía"
            description="Las notas son útiles para guardar ideas, observaciones del cliente, recordatorios..."
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {notes.map((note) => {
            const content = (note.content as { text?: string })?.text ?? '';
            return (
              <Card key={note.id} className="group">
                <CardContent className="p-5">
                  {editingId === note.id ? (
                    <NoteForm
                      defaultTitle={note.title}
                      defaultContent={content}
                      defaultIsPrivate={note.isPrivate}
                      onSubmit={(data) => update.mutate({ id: note.id, data })}
                      onCancel={() => setEditingId(null)}
                      isPending={update.isPending}
                    />
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {note.pinned && <Pin className="h-3 w-3 text-rose-400" />}
                            {note.isPrivate ? (
                              <Lock className="h-3 w-3 text-charcoal/50" />
                            ) : (
                              <Globe className="h-3 w-3 text-charcoal/50" />
                            )}
                            <p className="font-serif text-lg text-charcoal truncate">
                              {note.title}
                            </p>
                          </div>
                          <p className="text-xs text-charcoal/50 mt-0.5">
                            {note.author.name} · {formatDate(note.updatedAt)}
                          </p>
                        </div>
                      </div>
                      {content && (
                        <p className="text-sm text-charcoal/75 whitespace-pre-wrap line-clamp-6">
                          {content}
                        </p>
                      )}
                      <div className="flex gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditingId(note.id)}
                          className="text-xs text-rose-500 hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() =>
                            update.mutate({ id: note.id, data: { pinned: !note.pinned } })
                          }
                          className="text-xs text-charcoal/55 hover:text-charcoal"
                        >
                          {note.pinned ? 'Despinear' : 'Fijar'}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`¿Borrar la nota "${note.title}"?`))
                              remove.mutate({ id: note.id });
                          }}
                          className="ml-auto text-charcoal/40 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NoteForm({
  defaultTitle = '',
  defaultContent = '',
  defaultIsPrivate = false,
  onSubmit,
  onCancel,
  isPending,
}: {
  defaultTitle?: string;
  defaultContent?: string;
  defaultIsPrivate?: boolean;
  onSubmit: (data: { title: string; content: string; isPrivate: boolean }) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [content, setContent] = useState(defaultContent);
  const [isPrivate, setIsPrivate] = useState(defaultIsPrivate);

  return (
    <div className="space-y-3">
      <Input
        placeholder="Título de la nota"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />
      <Textarea
        placeholder="Escribe aquí..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={6}
      />
      <label className="flex items-center gap-2 text-sm text-charcoal/65 cursor-pointer">
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
          className="h-4 w-4 rounded border-charcoal/30 text-rose-400"
        />
        <Lock className="h-3 w-3" /> Nota privada (solo yo la veo)
      </label>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          size="sm"
          onClick={() => title.trim() && onSubmit({ title: title.trim(), content, isPrivate })}
          disabled={isPending}
        >
          Guardar
        </Button>
      </div>
    </div>
  );
}
