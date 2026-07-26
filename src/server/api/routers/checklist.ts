import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { TaskStatus, TaskPriority } from '@prisma/client';

export const checklistRouter = createTRPCRouter({
  /**
   * Obtener todas las secciones con sus items para un proyecto
   */
  byProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.checklistSection.findMany({
        where: { projectId: input.projectId },
        orderBy: { order: 'asc' },
        include: {
          items: {
            where: { parentId: null },
            orderBy: [{ order: 'asc' }, { dueDate: 'asc' }],
            include: {
              assignedTo: { select: { id: true, name: true, image: true } },
              subtasks: { orderBy: { order: 'asc' } },
              _count: { select: { comments: true } },
            },
          },
        },
      });
    }),

  /**
   * Crear una sección nueva
   */
  createSection: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        title: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const max = await ctx.prisma.checklistSection.aggregate({
        where: { projectId: input.projectId },
        _max: { order: true },
      });
      return ctx.prisma.checklistSection.create({
        data: {
          projectId: input.projectId,
          title: input.title,
          order: (max._max.order ?? -1) + 1,
        },
      });
    }),

  /**
   * Crear un item nuevo
   */
  createItem: plannerProcedure
    .input(
      z.object({
        sectionId: z.string(),
        title: z.string().min(1),
        description: z.string().optional(),
        priority: z.nativeEnum(TaskPriority).default('MEDIUM'),
        dueDate: z.date().optional(),
        assignedToId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const max = await ctx.prisma.checklistItem.aggregate({
        where: { sectionId: input.sectionId },
        _max: { order: true },
      });
      return ctx.prisma.checklistItem.create({
        data: {
          ...input,
          order: (max._max.order ?? -1) + 1,
          createdById: ctx.session.user.id,
        },
      });
    }),

  /**
   * Toggle de completado
   */
  toggleComplete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.prisma.checklistItem.findUnique({
        where: { id: input.id },
        select: { status: true },
      });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const completed = item.status === 'COMPLETED';
      return ctx.prisma.checklistItem.update({
        where: { id: input.id },
        data: {
          status: completed ? TaskStatus.PENDING : TaskStatus.COMPLETED,
          completedAt: completed ? null : new Date(),
        },
      });
    }),

  /**
   * Actualizar item
   */
  updateItem: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          title: z.string().min(1).optional(),
          description: z.string().optional(),
          status: z.nativeEnum(TaskStatus).optional(),
          priority: z.nativeEnum(TaskPriority).optional(),
          dueDate: z.date().nullable().optional(),
          assignedToId: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.checklistItem.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  /**
   * Borrar item
   */
  deleteItem: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.checklistItem.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  /**
   * Borrar sección (y sus items en cascada)
   */
  deleteSection: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.checklistSection.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
