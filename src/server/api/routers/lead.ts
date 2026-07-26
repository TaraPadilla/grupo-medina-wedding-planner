import { z } from 'zod';
import { createTRPCRouter, plannerProcedure, publicProcedure } from '@/server/api/trpc';
import { LeadStatus, LeadSource, ProjectType, Currency } from '@prisma/client';

export const leadRouter = createTRPCRouter({
  list: plannerProcedure
    .input(z.object({ status: z.nativeEnum(LeadStatus).optional() }).optional())
    .query(async ({ ctx, input }) => {
      return ctx.prisma.lead.findMany({
        where: { status: input?.status },
        orderBy: { createdAt: 'desc' },
        include: {
          assignedTo: { select: { id: true, name: true, image: true } },
          contact: { select: { id: true, displayName: true } },
        },
      });
    }),

  byId: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.lead.findUnique({
        where: { id: input.id },
        include: {
          assignedTo: true,
          contact: true,
          proposals: true,
          convertedProject: true,
        },
      });
    }),

  /**
   * Endpoint público para captación desde formulario web
   */
  publicSubmit: publicProcedure
    .input(
      z.object({
        firstName: z.string().min(1),
        lastName: z.string().optional(),
        email: z.string().email(),
        phone: z.string().optional(),
        eventType: z.nativeEnum(ProjectType).optional(),
        estimatedDate: z.date().optional(),
        estimatedGuests: z.number().int().positive().optional(),
        estimatedBudget: z.number().nonnegative().optional(),
        budgetCurrency: z.nativeEnum(Currency).default('COP'),
        location: z.string().optional(),
        message: z.string().optional(),
        source: z.nativeEnum(LeadSource).default('WEBSITE'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.lead.create({ data: input });
    }),

  create: plannerProcedure
    .input(
      z.object({
        firstName: z.string().min(1),
        lastName: z.string().optional(),
        email: z.string().email(),
        phone: z.string().optional(),
        eventType: z.nativeEnum(ProjectType).optional(),
        estimatedDate: z.date().optional(),
        estimatedGuests: z.number().int().positive().optional(),
        estimatedBudget: z.number().nonnegative().optional(),
        budgetCurrency: z.nativeEnum(Currency).default('COP'),
        location: z.string().optional(),
        message: z.string().optional(),
        source: z.nativeEnum(LeadSource).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.lead.create({
        data: { ...input, assignedToId: ctx.session.user.id },
      });
    }),

  /**
   * Mover lead a otra columna del kanban
   */
  updateStatus: plannerProcedure
    .input(z.object({ id: z.string(), status: z.nativeEnum(LeadStatus) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.lead.update({
        where: { id: input.id },
        data: {
          status: input.status,
          ...(input.status === 'WON' || input.status === 'LOST'
            ? { closedAt: new Date() }
            : {}),
        },
      });
    }),

  update: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          notes: z.string().nullable().optional(),
          nextFollowUp: z.date().nullable().optional(),
          assignedToId: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.lead.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.lead.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  /**
   * Convertir lead a proyecto
   */
  convertToProject: plannerProcedure
    .input(
      z.object({
        leadId: z.string(),
        projectName: z.string().min(2),
        eventDate: z.date(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lead = await ctx.prisma.lead.findUnique({ where: { id: input.leadId } });
      if (!lead) throw new Error('Lead no encontrado');

      const project = await ctx.prisma.project.create({
        data: {
          name: input.projectName,
          type: lead.eventType ?? 'WEDDING',
          eventDate: input.eventDate,
          city: lead.location,
          estimatedGuests: lead.estimatedGuests,
          currency: lead.budgetCurrency,
          leadPlannerId: ctx.session.user.id,
        },
      });

      await ctx.prisma.lead.update({
        where: { id: input.leadId },
        data: {
          status: 'WON',
          closedAt: new Date(),
          convertedProjectId: project.id,
        },
      });

      return project;
    }),
});
