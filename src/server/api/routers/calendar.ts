import { z } from 'zod';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';

export const calendarRouter = createTRPCRouter({
  /**
   * Lista combinada: eventos manuales + fechas de proyectos en un rango
   */
  range: plannerProcedure
    .input(z.object({ from: z.date(), to: z.date() }))
    .query(async ({ ctx, input }) => {
      const [calendarEvents, projects] = await Promise.all([
        ctx.prisma.calendarEvent.findMany({
          where: { startAt: { gte: input.from, lte: input.to } },
          include: { project: { select: { id: true, name: true, type: true } } },
        }),
        ctx.prisma.project.findMany({
          where: {
            eventDate: { gte: input.from, lte: input.to },
            archivedAt: null,
          },
          select: { id: true, name: true, eventDate: true, venue: true, type: true },
        }),
      ]);

      // Eventos manuales
      const events = calendarEvents.map((e) => ({
        id: e.id,
        kind: 'EVENT' as const,
        title: e.title,
        startAt: e.startAt,
        endAt: e.endAt,
        allDay: e.allDay,
        color: e.color,
        location: e.location,
        projectId: e.projectId,
        projectName: e.project?.name,
      }));

      // Fechas de proyectos como eventos
      const projectEvents = projects.map((p) => ({
        id: `project-${p.id}`,
        kind: 'PROJECT' as const,
        title: p.name,
        startAt: p.eventDate,
        endAt: null,
        allDay: true,
        color: '#D49585',
        location: p.venue,
        projectId: p.id,
        projectName: p.name,
      }));

      return [...events, ...projectEvents].sort(
        (a, b) => a.startAt.getTime() - b.startAt.getTime()
      );
    }),

  create: plannerProcedure
    .input(
      z.object({
        title: z.string().min(1),
        startAt: z.date(),
        endAt: z.date(),
        allDay: z.boolean().default(false),
        location: z.string().optional(),
        description: z.string().optional(),
        color: z.string().optional(),
        projectId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.calendarEvent.create({ data: input });
    }),

  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.calendarEvent.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
