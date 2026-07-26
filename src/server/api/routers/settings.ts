import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { TRPCError } from '@trpc/server';
import {
  createTRPCRouter,
  protectedProcedure,
  adminProcedure,
} from '@/server/api/trpc';
import { Currency, UserRole } from '@prisma/client';

export const settingsRouter = createTRPCRouter({
  // ============ PERFIL DE EMPRESA ============
  getCompany: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.companyProfile.findFirst();
  }),

  updateCompany: adminProcedure
    .input(
      z.object({
        name: z.string().min(1).optional(),
        legalName: z.string().nullable().optional(),
        taxId: z.string().nullable().optional(),
        email: z.string().email().optional(),
        phone: z.string().nullable().optional(),
        whatsapp: z.string().nullable().optional(),
        website: z.string().nullable().optional(),
        address: z.string().nullable().optional(),
        city: z.string().nullable().optional(),
        country: z.string().optional(),
        defaultCurrency: z.nativeEnum(Currency).optional(),
        proposalPrefix: z.string().optional(),
        contractPrefix: z.string().optional(),
        invoicePrefix: z.string().optional(),
        termsAndConditions: z.string().nullable().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.companyProfile.findFirst();
      if (existing) {
        return ctx.prisma.companyProfile.update({
          where: { id: existing.id },
          data: input,
        });
      }
      return ctx.prisma.companyProfile.create({
        data: { ...input, name: input.name ?? 'Grupo Medina', email: input.email ?? '' },
      });
    }),

  // ============ EQUIPO ============
  listUsers: adminProcedure.query(async ({ ctx }) => {
    return ctx.prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        image: true,
        lastLoginAt: true,
      },
    });
  }),

  inviteUser: adminProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(2),
        role: z.nativeEnum(UserRole),
        temporaryPassword: z.string().min(8),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.user.findUnique({ where: { email: input.email } });
      if (existing) {
        throw new TRPCError({ code: 'CONFLICT', message: 'Ya existe un usuario con ese email' });
      }
      const hashed = await bcrypt.hash(input.temporaryPassword, 12);
      return ctx.prisma.user.create({
        data: {
          email: input.email,
          name: input.name,
          role: input.role,
          password: hashed,
          active: true,
        },
        select: { id: true, email: true, name: true, role: true },
      });
    }),

  updateUser: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          role: z.nativeEnum(UserRole).optional(),
          active: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // No permitir desactivar al último super admin
      if (input.data.active === false || input.data.role) {
        const target = await ctx.prisma.user.findUnique({
          where: { id: input.id },
          select: { role: true, active: true },
        });
        if (target?.role === 'SUPER_ADMIN') {
          const otherAdmins = await ctx.prisma.user.count({
            where: { role: 'SUPER_ADMIN', active: true, id: { not: input.id } },
          });
          if (otherAdmins === 0) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'No puedes desactivar al último super admin',
            });
          }
        }
      }

      return ctx.prisma.user.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  // ============ PLANTILLAS DE CHECKLIST ============
  listChecklistTemplates: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.checklistTemplate.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { sections: true } },
        sections: {
          include: { _count: { select: { items: true } } },
        },
      },
    });
  }),
});
