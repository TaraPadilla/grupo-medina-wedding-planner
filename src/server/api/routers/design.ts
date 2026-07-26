import { z } from 'zod';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';

export const designRouter = createTRPCRouter({
  // ============ MOOD BOARDS ============
  moodBoardsByProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.moodBoard.findMany({
        where: { projectId: input.projectId },
        orderBy: { createdAt: 'desc' },
        include: { items: { orderBy: { zIndex: 'asc' } } },
      });
    }),

  createMoodBoard: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        title: z.string().min(1),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.moodBoard.create({ data: input });
    }),

  deleteMoodBoard: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.moodBoard.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  addImage: plannerProcedure
    .input(
      z.object({
        moodBoardId: z.string(),
        imageUrl: z.string().url(),
        caption: z.string().optional(),
        sourceUrl: z.string().url().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.moodBoardItem.create({ data: input });
    }),

  removeImage: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.moodBoardItem.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  // ============ PALETAS DE COLOR ============
  palettesByProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.colorPalette.findMany({
        where: { projectId: input.projectId },
        orderBy: { createdAt: 'desc' },
      });
    }),

  createPalette: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        name: z.string().min(1),
        colors: z.array(z.object({ hex: z.string(), name: z.string().optional() })),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.colorPalette.create({
        data: {
          projectId: input.projectId,
          name: input.name,
          colors: input.colors,
        },
      });
    }),

  deletePalette: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.colorPalette.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  // ============ MESAS ============
  tablesByProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.eventTable.findMany({
        where: { projectId: input.projectId },
        orderBy: { name: 'asc' },
        include: {
          seats: {
            include: { guest: { select: { id: true, firstName: true, lastName: true } } },
          },
        },
      });
    }),

  createTable: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        name: z.string().min(1),
        capacity: z.number().int().positive(),
        shape: z.enum(['round', 'rectangular', 'square']).default('round'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const table = await ctx.prisma.eventTable.create({
        data: {
          projectId: input.projectId,
          name: input.name,
          capacity: input.capacity,
          shape: input.shape,
          seats: {
            create: Array.from({ length: input.capacity }, (_, i) => ({
              seatNumber: i + 1,
            })),
          },
        },
      });
      return table;
    }),

  deleteTable: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.eventTable.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  /**
   * Asignar invitado a una silla
   */
  assignGuestToSeat: plannerProcedure
    .input(z.object({ guestId: z.string(), seatId: z.string().nullable() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.guest.update({
        where: { id: input.guestId },
        data: { tableSeatId: input.seatId },
      });
    }),
});
