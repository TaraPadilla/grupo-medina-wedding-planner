import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { ProjectType, ProjectStatus, Currency, RsvpStatus } from '@prisma/client';

export const projectRouter = createTRPCRouter({
  list: plannerProcedure
    .input(
      z
        .object({
          status: z.nativeEnum(ProjectStatus).optional(),
          type: z.nativeEnum(ProjectType).optional(),
          search: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      return ctx.prisma.project.findMany({
        where: {
          status: input?.status,
          type: input?.type,
          ...(input?.search && {
            OR: [
              { name: { contains: input.search, mode: 'insensitive' } },
              { venue: { contains: input.search, mode: 'insensitive' } },
            ],
          }),
          archivedAt: null,
        },
        orderBy: { eventDate: 'asc' },
        include: {
          leadPlanner: { select: { id: true, name: true, image: true } },
          clients: { include: { contact: true } },
          _count: {
            select: { guests: true, vendors: true, checklist: true },
          },
        },
      });
    }),

  byId: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const project = await ctx.prisma.project.findUnique({
        where: { id: input.id },
        include: {
          leadPlanner: true,
          members: { include: { user: true } },
          clients: { include: { contact: true } },
          vendors: { include: { contact: true } },
        },
      });

      if (!project) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proyecto no encontrado' });
      }

      return project;
    }),

  /**
   * Stats agregadas para el dashboard del proyecto
   */
  projectStats: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const project = await ctx.prisma.project.findUnique({
        where: { id: input.id },
        select: { eventDate: true, currency: true },
      });

      if (!project) throw new TRPCError({ code: 'NOT_FOUND' });

      const [totalTasks, completedTasks, guestsByStatus, budgetCategories, vendorCount] =
        await Promise.all([
          ctx.prisma.checklistItem.count({
            where: { section: { projectId: input.id } },
          }),
          ctx.prisma.checklistItem.count({
            where: { section: { projectId: input.id }, status: 'COMPLETED' },
          }),
          ctx.prisma.guest.groupBy({
            by: ['rsvpStatus'],
            where: { projectId: input.id },
            _count: true,
          }),
          ctx.prisma.budgetCategory.findMany({
            where: { projectId: input.id },
            include: {
              items: {
                select: {
                  estimated: true,
                  actual: true,
                  payments: { select: { amount: true } },
                },
              },
            },
          }),
          ctx.prisma.projectVendor.count({ where: { projectId: input.id } }),
        ]);

      const now = new Date();
      const eventDate = new Date(project.eventDate);
      const daysUntilEvent = Math.ceil(
        (eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      const progressPct =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const guestStats = {
        confirmed: 0,
        pending: 0,
        declined: 0,
        waitlist: 0,
        tentative: 0,
        total: 0,
      };
      for (const g of guestsByStatus) {
        const n = g._count;
        guestStats.total += n;
        if (g.rsvpStatus === RsvpStatus.CONFIRMED) guestStats.confirmed = n;
        if (g.rsvpStatus === RsvpStatus.PENDING) guestStats.pending = n;
        if (g.rsvpStatus === RsvpStatus.DECLINED) guestStats.declined = n;
        if (g.rsvpStatus === RsvpStatus.WAITLIST) guestStats.waitlist = n;
        if (g.rsvpStatus === RsvpStatus.TENTATIVE) guestStats.tentative = n;
      }

      let estimatedTotal = 0;
      let actualTotal = 0;
      let paidTotal = 0;
      for (const cat of budgetCategories) {
        for (const item of cat.items) {
          estimatedTotal += Number(item.estimated);
          actualTotal += Number(item.actual);
          for (const p of item.payments) paidTotal += Number(p.amount);
        }
      }
      const paidPct = actualTotal > 0 ? Math.round((paidTotal / actualTotal) * 100) : 0;

      return {
        daysUntilEvent,
        eventDate: project.eventDate,
        currency: project.currency,
        tasks: { total: totalTasks, completed: completedTasks, progressPct },
        guests: guestStats,
        budget: {
          estimated: estimatedTotal,
          actual: actualTotal,
          paid: paidTotal,
          paidPct,
        },
        vendorCount,
      };
    }),

  stats: plannerProcedure.query(async ({ ctx }) => {
    const [active, upcoming, total] = await Promise.all([
      ctx.prisma.project.count({
        where: { status: { in: ['PLANNING', 'ACTIVE'] }, archivedAt: null },
      }),
      ctx.prisma.project.count({
        where: {
          eventDate: {
            gte: new Date(),
            lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
          archivedAt: null,
        },
      }),
      ctx.prisma.project.count({ where: { archivedAt: null } }),
    ]);

    return { active, upcoming, total };
  }),

  create: plannerProcedure
    .input(
      z.object({
        name: z.string().min(2, 'Mínimo 2 caracteres'),
        type: z.nativeEnum(ProjectType),
        eventDate: z.date(),
        startTime: z.string().optional(),
        endTime: z.string().optional(),
        venue: z.string().optional(),
        venueAddress: z.string().optional(),
        city: z.string().optional(),
        country: z.string().default('Colombia'),
        estimatedGuests: z.number().int().positive().optional(),
        currency: z.nativeEnum(Currency).default('COP'),
        description: z.string().optional(),
        applyChecklistTemplate: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { applyChecklistTemplate, ...data } = input;

      const project = await ctx.prisma.project.create({
        data: { ...data, leadPlannerId: ctx.session.user.id },
      });

      // Aplicar plantilla de checklist según el tipo de evento
      if (applyChecklistTemplate) {
        const template = await ctx.prisma.checklistTemplate.findFirst({
          where: { type: input.type },
          include: {
            sections: {
              orderBy: { order: 'asc' },
              include: { items: { orderBy: { order: 'asc' } } },
            },
          },
        });

        if (template) {
          for (const section of template.sections) {
            await ctx.prisma.checklistSection.create({
              data: {
                projectId: project.id,
                title: section.title,
                order: section.order,
                items: {
                  create: section.items.map((item) => {
                    let dueDate: Date | undefined;
                    if (item.daysBeforeEvent) {
                      dueDate = new Date(input.eventDate);
                      dueDate.setDate(dueDate.getDate() - item.daysBeforeEvent);
                    }
                    return {
                      title: item.title,
                      description: item.description,
                      priority: item.priority,
                      dueDate,
                      order: item.order,
                      createdById: ctx.session.user.id,
                    };
                  }),
                },
              },
            });
          }
        }
      }

      return project;
    }),

  update: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          name: z.string().min(2).optional(),
          status: z.nativeEnum(ProjectStatus).optional(),
          eventDate: z.date().optional(),
          venue: z.string().optional(),
          venueAddress: z.string().optional(),
          city: z.string().optional(),
          country: z.string().optional(),
          estimatedGuests: z.number().int().positive().optional(),
          description: z.string().optional(),
          coverImageUrl: z.string().url().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.project.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  archive: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.project.update({
        where: { id: input.id },
        data: { archivedAt: new Date(), status: 'ARCHIVED' },
      });
    }),
});
