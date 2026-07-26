import { z } from 'zod';
import { randomBytes } from 'crypto';
import { createTRPCRouter, plannerProcedure, publicProcedure } from '@/server/api/trpc';
import { RsvpStatus } from '@prisma/client';

function generateRsvpToken() {
  return randomBytes(16).toString('hex');
}

export const guestRouter = createTRPCRouter({
  /**
   * Listar invitados con grupos
   */
  byProject: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        status: z.nativeEnum(RsvpStatus).optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return ctx.prisma.guest.findMany({
        where: {
          projectId: input.projectId,
          rsvpStatus: input.status,
          ...(input.search && {
            OR: [
              { firstName: { contains: input.search, mode: 'insensitive' } },
              { lastName: { contains: input.search, mode: 'insensitive' } },
              { email: { contains: input.search, mode: 'insensitive' } },
            ],
          }),
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        include: {
          group: { select: { id: true, name: true } },
        },
      });
    }),

  /**
   * Listar grupos
   */
  groups: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.guestGroup.findMany({
        where: { projectId: input.projectId },
        orderBy: { name: 'asc' },
        include: { _count: { select: { guests: true } } },
      });
    }),

  /**
   * Crear grupo
   */
  createGroup: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        name: z.string().min(1),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.guestGroup.create({ data: input });
    }),

  /**
   * Crear invitado
   */
  create: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        firstName: z.string().min(1),
        lastName: z.string().optional(),
        email: z.string().email().optional().or(z.literal('')),
        phone: z.string().optional(),
        groupId: z.string().optional(),
        isChild: z.boolean().default(false),
        dietary: z.string().optional(),
        allergies: z.string().optional(),
        plusOneAllowed: z.boolean().default(false),
        attendingCeremony: z.boolean().default(true),
        attendingCocktail: z.boolean().default(true),
        attendingReception: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.guest.create({
        data: {
          ...input,
          email: input.email || null,
          rsvpToken: generateRsvpToken(),
        },
      });
    }),

  /**
   * Importación masiva de invitados (formato simple)
   */
  bulkCreate: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        guests: z
          .array(
            z.object({
              firstName: z.string().min(1),
              lastName: z.string().optional(),
              email: z.string().email().optional().or(z.literal('')),
              phone: z.string().optional(),
              groupName: z.string().optional(),
            })
          )
          .min(1)
          .max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Resolver grupos
      const groupNames = [
        ...new Set(input.guests.map((g) => g.groupName).filter((n): n is string => !!n)),
      ];

      const existingGroups = await ctx.prisma.guestGroup.findMany({
        where: { projectId: input.projectId, name: { in: groupNames } },
      });
      const groupMap = new Map(existingGroups.map((g) => [g.name, g.id]));

      for (const name of groupNames) {
        if (!groupMap.has(name)) {
          const created = await ctx.prisma.guestGroup.create({
            data: { projectId: input.projectId, name },
          });
          groupMap.set(name, created.id);
        }
      }

      const created = await ctx.prisma.guest.createMany({
        data: input.guests.map((g) => ({
          projectId: input.projectId,
          firstName: g.firstName,
          lastName: g.lastName,
          email: g.email || null,
          phone: g.phone,
          groupId: g.groupName ? groupMap.get(g.groupName) : null,
          rsvpToken: generateRsvpToken(),
        })),
      });

      return { created: created.count };
    }),

  /**
   * Actualizar invitado
   */
  update: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          firstName: z.string().min(1).optional(),
          lastName: z.string().optional(),
          email: z.string().email().nullable().optional().or(z.literal('')),
          phone: z.string().nullable().optional(),
          rsvpStatus: z.nativeEnum(RsvpStatus).optional(),
          dietary: z.string().nullable().optional(),
          allergies: z.string().nullable().optional(),
          groupId: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.guest.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  /**
   * Borrar invitado
   */
  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.guest.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  /**
   * Endpoint público para que el invitado responda RSVP por su link único
   */
  publicRsvpByToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      const guest = await ctx.prisma.guest.findUnique({
        where: { rsvpToken: input.token },
        include: {
          project: { select: { name: true, eventDate: true, venue: true, city: true } },
        },
      });
      if (!guest) return null;
      return guest;
    }),

  publicRsvpRespond: publicProcedure
    .input(
      z.object({
        token: z.string(),
        status: z.nativeEnum(RsvpStatus),
        notes: z.string().optional(),
        dietary: z.string().optional(),
        plusOneName: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.guest.update({
        where: { rsvpToken: input.token },
        data: {
          rsvpStatus: input.status,
          rsvpRespondedAt: new Date(),
          rsvpNotes: input.notes,
          dietary: input.dietary,
          plusOneName: input.plusOneName,
        },
      });
    }),
});
