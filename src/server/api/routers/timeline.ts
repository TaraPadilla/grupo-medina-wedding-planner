import { z } from 'zod';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';

export const timelineRouter = createTRPCRouter({
  byProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.timelineItem.findMany({
        where: { projectId: input.projectId },
        orderBy: [{ startTime: 'asc' }, { order: 'asc' }],
        include: {
          assignees: {
            include: {
              contact: { select: { id: true, displayName: true } },
              user: { select: { id: true, name: true } },
            },
          },
        },
      });
    }),

  create: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        title: z.string().min(1),
        startTime: z.date(),
        endTime: z.date().optional(),
        location: z.string().optional(),
        category: z.string().optional(),
        description: z.string().optional(),
        color: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      let duration: number | undefined;
      if (input.endTime) {
        duration = Math.round(
          (input.endTime.getTime() - input.startTime.getTime()) / (1000 * 60)
        );
      }
      return ctx.prisma.timelineItem.create({
        data: { ...input, duration },
      });
    }),

  update: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          title: z.string().min(1).optional(),
          startTime: z.date().optional(),
          endTime: z.date().nullable().optional(),
          location: z.string().nullable().optional(),
          category: z.string().nullable().optional(),
          description: z.string().nullable().optional(),
          color: z.string().nullable().optional(),
          notify: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.timelineItem.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.timelineItem.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
