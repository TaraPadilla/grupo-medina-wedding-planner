'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, UserCircle } from 'lucide-react';
import { api } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import type { UserRole } from '@prisma/client';

const ROLE_LABEL: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  PLANNER: 'Planner',
  ASSISTANT: 'Asistente',
  CLIENT: 'Cliente',
  VENDOR: 'Proveedor',
};

const ROLE_VARIANT: Record<UserRole, 'rose' | 'gold' | 'sage' | 'default' | 'outline'> = {
  SUPER_ADMIN: 'rose',
  PLANNER: 'gold',
  ASSISTANT: 'sage',
  CLIENT: 'default',
  VENDOR: 'outline',
};

export default function TeamSettingsPage() {
  const utils = api.useUtils();
  const { data: users, isLoading } = api.settings.listUsers.useQuery();
  const [showInvite, setShowInvite] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invite = api.settings.inviteUser.useMutation({
    onSuccess: () => {
      utils.settings.listUsers.invalidate();
      setShowInvite(false);
      setError(null);
    },
    onError: (err) => setError(err.message),
  });

  const updateUser = api.settings.updateUser.useMutation({
    onSuccess: () => utils.settings.listUsers.invalidate(),
    onError: (err) => alert(err.message),
  });

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-charcoal mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Configuración
        </Link>
        <div className="flex items-end justify-between">
          <div>
            <p className="section-label">Equipo</p>
            <h1 className="editorial-title">Usuarios y roles</h1>
          </div>
          <Button onClick={() => setShowInvite(true)}>
            <Plus className="h-4 w-4" /> Invitar usuario
          </Button>
        </div>
      </div>

      {showInvite && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-serif text-lg mb-3">Invitar nuevo usuario</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                invite.mutate({
                  name: fd.get('name') as string,
                  email: fd.get('email') as string,
                  role: fd.get('role') as UserRole,
                  temporaryPassword: fd.get('password') as string,
                });
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="name">Nombre</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="role">Rol</Label>
                  <Select id="role" name="role" defaultValue="PLANNER">
                    <option value="PLANNER">Planner</option>
                    <option value="ASSISTANT">Asistente</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="password">Contraseña temporal</Label>
                  <Input id="password" name="password" type="text" minLength={8} required />
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <p className="text-xs text-charcoal/55">
                💡 Esta contraseña es temporal. El usuario debe cambiarla en su primer login. En producción, la invitación se enviaría por email automáticamente.
              </p>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowInvite(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={invite.isPending}>
                  Crear usuario
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-charcoal/50 text-sm">Cargando equipo...</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-charcoal/5">
              {users?.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-cream/40 transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-500">
                    {u.image ? (
                      <img
                        src={u.image}
                        alt=""
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <UserCircle className="h-6 w-6" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-charcoal">{u.name}</p>
                    <p className="text-xs text-charcoal/55">{u.email}</p>
                  </div>
                  <Badge variant={ROLE_VARIANT[u.role]}>{ROLE_LABEL[u.role]}</Badge>
                  <Select
                    value={u.role}
                    onChange={(e) =>
                      updateUser.mutate({
                        id: u.id,
                        data: { role: e.target.value as UserRole },
                      })
                    }
                    className="w-32 h-8 text-xs"
                  >
                    {(Object.keys(ROLE_LABEL) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </Select>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateUser.mutate({ id: u.id, data: { active: !u.active } })
                    }
                  >
                    {u.active ? 'Desactivar' : 'Activar'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
