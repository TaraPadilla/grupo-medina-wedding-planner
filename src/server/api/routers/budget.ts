import { z } from 'zod';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { Currency, PaymentMethod } from '@prisma/client';

export const budgetRouter = createTRPCRouter({
  /**
   * Lista de categorías con sus items y totales
   */
  byProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      const categories = await ctx.prisma.budgetCategory.findMany({
        where: { projectId: input.projectId },
        orderBy: { order: 'asc' },
        include: {
          items: {
            orderBy: { createdAt: 'asc' },
            include: {
              vendorContact: { select: { id: true, displayName: true } },
              payments: { select: { amount: true, paidAt: true } },
            },
          },
        },
      });

      // Computar totales por categoría
      return categories.map((cat) => {
        let estimated = 0;
        let actual = 0;
        let paid = 0;
        for (const item of cat.items) {
          estimated += Number(item.estimated);
          actual += Number(item.actual);
          for (const p of item.payments) paid += Number(p.amount);
        }
        return { ...cat, totals: { estimated, actual, paid } };
      });
    }),

  createCategory: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        name: z.string().min(1),
        estimated: z.number().nonnegative().default(0),
        currency: z.nativeEnum(Currency).default('COP'),
        color: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const max = await ctx.prisma.budgetCategory.aggregate({
        where: { projectId: input.projectId },
        _max: { order: true },
      });
      return ctx.prisma.budgetCategory.create({
        data: { ...input, order: (max._max.order ?? -1) + 1 },
      });
    }),

  updateCategory: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          name: z.string().min(1).optional(),
          estimated: z.number().nonnegative().optional(),
          color: z.string().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.budgetCategory.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  deleteCategory: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.budgetCategory.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  createItem: plannerProcedure
    .input(
      z.object({
        categoryId: z.string(),
        description: z.string().min(1),
        estimated: z.number().nonnegative().default(0),
        actual: z.number().nonnegative().default(0),
        currency: z.nativeEnum(Currency).default('COP'),
        vendorContactId: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.budgetItem.create({ data: input });
    }),

  updateItem: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          description: z.string().min(1).optional(),
          estimated: z.number().nonnegative().optional(),
          actual: z.number().nonnegative().optional(),
          vendorContactId: z.string().nullable().optional(),
          notes: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.budgetItem.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  deleteItem: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.budgetItem.delete({ where: { id: input.id } });
      return { ok: true };
    }),

  /**
   * Registrar pago a un item de presupuesto
   */
  addPayment: plannerProcedure
    .input(
      z.object({
        budgetItemId: z.string(),
        amount: z.number().positive(),
        currency: z.nativeEnum(Currency).default('COP'),
        method: z.nativeEnum(PaymentMethod),
        paidAt: z.date().default(() => new Date()),
        reference: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.payment.create({ data: input });
    }),
});
