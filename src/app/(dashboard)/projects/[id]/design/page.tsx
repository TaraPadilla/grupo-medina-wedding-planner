'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Palette as PaletteIcon, Image as ImageIcon, Trash2, Grid3x3 } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/shared/EmptyState';

type Tab = 'moodboards' | 'palettes' | 'tables';

export default function DesignStudioPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const [tab, setTab] = useState<Tab>('moodboards');

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="section-label">Diseño</p>
        <h1 className="font-serif text-3xl font-light text-charcoal">Design Studio</h1>
      </div>

      <div className="flex gap-1 border-b border-charcoal/10">
        <TabButton active={tab === 'moodboards'} onClick={() => setTab('moodboards')}>
          Mood boards
        </TabButton>
        <TabButton active={tab === 'palettes'} onClick={() => setTab('palettes')}>
          Paletas
        </TabButton>
        <TabButton active={tab === 'tables'} onClick={() => setTab('tables')}>
          Mesas
        </TabButton>
      </div>

      {tab === 'moodboards' && <MoodBoardsTab projectId={projectId} />}
      {tab === 'palettes' && <PalettesTab projectId={projectId} />}
      {tab === 'tables' && <TablesTab projectId={projectId} />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm border-b-2 transition-colors ${
        active
          ? 'border-rose-400 text-rose-500 font-medium'
          : 'border-transparent text-charcoal/65 hover:text-charcoal'
      }`}
    >
      {children}
    </button>
  );
}

// ============ MOOD BOARDS ============
function MoodBoardsTab({ projectId }: { projectId: string }) {
  const utils = api.useUtils();
  const { data: boards } = api.design.moodBoardsByProject.useQuery({ projectId });
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState<Record<string, string>>({});

  const createBoard = api.design.createMoodBoard.useMutation({
    onSuccess: () => {
      utils.design.moodBoardsByProject.invalidate({ projectId });
      setShowNewBoard(false);
    },
  });

  const deleteBoard = api.design.deleteMoodBoard.useMutation({
    onSuccess: () => utils.design.moodBoardsByProject.invalidate({ projectId }),
  });

  const addImage = api.design.addImage.useMutation({
    onSuccess: () => utils.design.moodBoardsByProject.invalidate({ projectId }),
  });

  const removeImage = api.design.removeImage.useMutation({
    onSuccess: () => utils.design.moodBoardsByProject.invalidate({ projectId }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-charcoal/65">
          Crea boards con imágenes de inspiración. Pega URLs de imágenes (Pinterest, Instagram, etc.)
        </p>
        <Button size="sm" onClick={() => setShowNewBoard(true)}>
          <Plus className="h-4 w-4" /> Nuevo board
        </Button>
      </div>

      {showNewBoard && (
        <Card>
          <CardContent className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                createBoard.mutate({
                  projectId,
                  title: fd.get('title') as string,
                  description: (fd.get('description') as string) || undefined,
                });
              }}
              className="flex gap-2"
            >
              <Input name="title" placeholder="Nombre del board (Ej. Boho-elegante)" autoFocus required />
              <Button type="submit">Crear</Button>
              <Button type="button" variant="ghost" onClick={() => setShowNewBoard(false)}>
                Cancelar
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {!boards || boards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ImageIcon className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin mood boards"
            description="Crea uno para empezar a coleccionar inspiración visual."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {boards.map((board) => (
            <Card key={board.id}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-serif text-xl text-charcoal">{board.title}</h3>
                  <button
                    onClick={() => {
                      if (confirm(`¿Borrar el board "${board.title}"?`))
                        deleteBoard.mutate({ id: board.id });
                    }}
                    className="text-charcoal/40 hover:text-red-500 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {board.items.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
                    {board.items.map((item) => (
                      <div key={item.id} className="group relative aspect-square rounded-md overflow-hidden bg-cream">
                        <img
                          src={item.imageUrl}
                          alt={item.caption ?? ''}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <button
                          onClick={() => removeImage.mutate({ id: item.id })}
                          className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 bg-white/90 rounded-full p-1.5 hover:bg-red-50 hover:text-red-500 transition-all"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const url = newImageUrl[board.id]?.trim();
                    if (!url) return;
                    addImage.mutate({ moodBoardId: board.id, imageUrl: url });
                    setNewImageUrl((prev) => ({ ...prev, [board.id]: '' }));
                  }}
                  className="flex gap-2"
                >
                  <Input
                    placeholder="Pega URL de imagen (https://...)"
                    value={newImageUrl[board.id] ?? ''}
                    onChange={(e) =>
                      setNewImageUrl((prev) => ({ ...prev, [board.id]: e.target.value }))
                    }
                    className="text-xs"
                  />
                  <Button type="submit" size="sm" variant="outline">
                    + Agregar
                  </Button>
                </form>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <p className="text-xs text-charcoal/50">
        💡 La subida directa de imágenes desde el computador requiere conectar Cloudinary o S3. Por ahora se trabaja con URLs.
      </p>
    </div>
  );
}

// ============ PALETAS ============
function PalettesTab({ projectId }: { projectId: string }) {
  const utils = api.useUtils();
  const { data: palettes } = api.design.palettesByProject.useQuery({ projectId });
  const [showNew, setShowNew] = useState(false);
  const [colors, setColors] = useState<Array<{ hex: string; name: string }>>([
    { hex: '#FAF7F2', name: 'Crema' },
    { hex: '#D49585', name: 'Rosa palo' },
    { hex: '#B8954A', name: 'Dorado' },
  ]);

  const create = api.design.createPalette.useMutation({
    onSuccess: () => {
      utils.design.palettesByProject.invalidate({ projectId });
      setShowNew(false);
      setColors([
        { hex: '#FAF7F2', name: 'Crema' },
        { hex: '#D49585', name: 'Rosa palo' },
        { hex: '#B8954A', name: 'Dorado' },
      ]);
    },
  });

  const remove = api.design.deletePalette.useMutation({
    onSuccess: () => utils.design.palettesByProject.invalidate({ projectId }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-charcoal/65">Define paletas de colores para el evento.</p>
        <Button size="sm" onClick={() => setShowNew(true)}>
          <Plus className="h-4 w-4" /> Nueva paleta
        </Button>
      </div>

      {showNew && (
        <Card>
          <CardContent className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                create.mutate({
                  projectId,
                  name: fd.get('name') as string,
                  colors: colors.filter((c) => c.hex.trim()),
                });
              }}
              className="space-y-3"
            >
              <Input name="name" placeholder="Nombre de la paleta" required autoFocus />
              <Label>Colores</Label>
              <div className="space-y-2">
                {colors.map((c, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) => {
                        const next = [...colors];
                        next[idx].hex = e.target.value;
                        setColors(next);
                      }}
                      className="h-10 w-14 rounded cursor-pointer border border-charcoal/15"
                    />
                    <Input
                      value={c.hex}
                      onChange={(e) => {
                        const next = [...colors];
                        next[idx].hex = e.target.value;
                        setColors(next);
                      }}
                      className="font-mono text-xs w-28"
                    />
                    <Input
                      value={c.name}
                      onChange={(e) => {
                        const next = [...colors];
                        next[idx].name = e.target.value;
                        setColors(next);
                      }}
                      placeholder="Nombre del color"
                    />
                    <button
                      type="button"
                      onClick={() => setColors(colors.filter((_, i) => i !== idx))}
                      className="text-charcoal/40 hover:text-red-500"
                      disabled={colors.length === 1}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setColors([...colors, { hex: '#000000', name: '' }])}
              >
                + Agregar color
              </Button>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowNew(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={create.isPending}>
                  Crear paleta
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!palettes || palettes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PaletteIcon className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin paletas todavía"
            description="Crea una paleta de colores para definir el tono visual del evento."
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {palettes.map((p) => {
            const colors = (p.colors as Array<{ hex: string; name?: string }>) ?? [];
            return (
              <Card key={p.id} className="group">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-serif text-lg text-charcoal">{p.name}</h3>
                    <button
                      onClick={() => {
                        if (confirm(`¿Borrar la paleta "${p.name}"?`))
                          remove.mutate({ id: p.id });
                      }}
                      className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-1 rounded-md overflow-hidden h-20">
                    {colors.map((c, i) => (
                      <div
                        key={i}
                        className="flex-1 flex items-end p-2"
                        style={{ background: c.hex }}
                        title={`${c.name ?? ''} ${c.hex}`}
                      >
                        <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-white/85 text-charcoal">
                          {c.hex}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-charcoal/65">
                    {colors
                      .filter((c) => c.name)
                      .map((c, i) => (
                        <span key={i}>
                          {c.name}
                          {i < colors.filter((c) => c.name).length - 1 ? ' ·' : ''}
                        </span>
                      ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============ MESAS ============
function TablesTab({ projectId }: { projectId: string }) {
  const utils = api.useUtils();
  const { data: tables } = api.design.tablesByProject.useQuery({ projectId });
  const [showNew, setShowNew] = useState(false);

  const create = api.design.createTable.useMutation({
    onSuccess: () => {
      utils.design.tablesByProject.invalidate({ projectId });
      setShowNew(false);
    },
  });

  const remove = api.design.deleteTable.useMutation({
    onSuccess: () => utils.design.tablesByProject.invalidate({ projectId }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-charcoal/65">Crea las mesas del evento con su capacidad.</p>
        <Button size="sm" onClick={() => setShowNew(true)}>
          <Plus className="h-4 w-4" /> Nueva mesa
        </Button>
      </div>

      {showNew && (
        <Card>
          <CardContent className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                create.mutate({
                  projectId,
                  name: fd.get('name') as string,
                  capacity: Number(fd.get('capacity')),
                  shape: (fd.get('shape') as 'round' | 'rectangular' | 'square') ?? 'round',
                });
              }}
              className="grid grid-cols-3 gap-2"
            >
              <Input name="name" placeholder="Ej. Mesa 1" required />
              <Input name="capacity" type="number" min={1} placeholder="Capacidad" required />
              <select
                name="shape"
                defaultValue="round"
                className="h-10 rounded-md border border-charcoal/15 bg-white px-3 text-sm"
              >
                <option value="round">Redonda</option>
                <option value="rectangular">Rectangular</option>
                <option value="square">Cuadrada</option>
              </select>
              <div className="col-span-3 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowNew(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={create.isPending}>
                  Crear
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!tables || tables.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Grid3x3 className="h-6 w-6" strokeWidth={1.5} />}
            title="Sin mesas configuradas"
            description="Define las mesas del evento. Más adelante podrás asignar invitados a cada silla."
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {tables.map((t) => {
            const occupied = t.seats.filter((s) => s.guest).length;
            return (
              <Card key={t.id} className="group">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-serif text-lg text-charcoal">{t.name}</p>
                      <p className="text-xs text-charcoal/55 mt-0.5">
                        {t.shape === 'round'
                          ? 'Redonda'
                          : t.shape === 'square'
                            ? 'Cuadrada'
                            : 'Rectangular'}{' '}
                        · {t.capacity} sillas
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        if (confirm(`¿Borrar la mesa "${t.name}"?`))
                          remove.mutate({ id: t.id });
                      }}
                      className="opacity-0 group-hover:opacity-100 text-charcoal/40 hover:text-red-500 transition-all p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <div className="flex-1 h-1.5 bg-cream rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sage-400"
                        style={{ width: `${(occupied / t.capacity) * 100}%` }}
                      />
                    </div>
                    <span className="text-charcoal/65 font-mono">
                      {occupied}/{t.capacity}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-xs text-charcoal/50">
        💡 La asignación visual de invitados con drag & drop sobre un plano del salón es una mejora futura.
      </p>
    </div>
  );
}
