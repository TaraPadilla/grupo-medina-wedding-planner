import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { InvoiceStatus, Currency, PaymentMethod } from '@prisma/client';

async function nextInvoiceNumber(prisma: any, prefix: string) {
  const year = new Date().getFullYear();
  const last = await prisma.invoice.findFirst({
    where: { number: { startsWith: `${prefix}-${year}-` } },
    orderBy: { number: 'desc' },
    select: { number: true },
  });
  const seq = last ? Number(last.number.split('-').pop()) + 1 : 1;
  return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
}

export const invoiceRouter = createTRPCRouter({
  list: plannerProcedure
    .input(z.object({ status: z.nativeEnum(InvoiceStatus).optional() }).optional())
    .query(async ({ ctx, input }) => {
      return ctx.prisma.invoice.findMany({
        where: { status: input?.status },
        orderBy: { dueDate: 'asc' },
        include: {
          contact: { select: { id: true, displayName: true } },
          project: { select: { id: true, name: true } },
          _count: { select: { payments: true } },
        },
      });
    }),

  byId: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const inv = await ctx.prisma.invoice.findUnique({
        where: { id: input.id },
        include: {
          items: { orderBy: { order: 'asc' } },
          payments: { orderBy: { paidAt: 'desc' } },
          contact: true,
          project: true,
        },
      });
      if (!inv) throw new TRPCError({ code: 'NOT_FOUND' });
      return inv;
    }),

  create: plannerProcedure
    .input(
      z.object({
        contactId: z.string(),
        projectId: z.string().optional(),
        currency: z.nativeEnum(Currency).default('COP'),
        taxRate: z.number().min(0).max(100).default(0),
        dueDate: z.date(),
        notes: z.string().optional(),
        items: z
          .array(
            z.object({
              description: z.string().min(1),
              quantity: z.number().positive().default(1),
              unitPrice: z.number().nonnegative(),
            })
          )
          .min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { items, taxRate, ...rest } = input;

      const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
      const taxAmount = (subtotal * taxRate) / 100;
      const total = subtotal + taxAmount;

      const company = await ctx.prisma.companyProfile.findFirst();
      const prefix = company?.invoicePrefix ?? 'INV';
      const number = await nextInvoiceNumber(ctx.prisma, prefix);

      return ctx.prisma.invoice.create({
        data: {
          ...rest,
          number,
          subtotal,
          taxRate,
          taxAmount,
          total,
          items: {
            create: items.map((item, idx) => ({
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.quantity * item.unitPrice,
              order: idx,
            })),
          },
        },
      });
    }),

  updateStatus: plannerProcedure
    .input(z.object({ id: z.string(), status: z.nativeEnum(InvoiceStatus) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.invoice.update({
        where: { id: input.id },
        data: { status: input.status },
      });
    }),

  /**
   * Registrar pago a una factura
   */
  addPayment: plannerProcedure
    .input(
      z.object({
        invoiceId: z.string(),
        amount: z.number().positive(),
        currency: z.nativeEnum(Currency).default('COP'),
        method: z.nativeEnum(PaymentMethod),
        paidAt: z.date().default(() => new Date()),
        reference: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const payment = await ctx.prisma.payment.create({ data: input });

      // Actualizar amountPaid y status
      const inv = await ctx.prisma.invoice.findUnique({
        where: { id: input.invoiceId },
        include: { payments: true },
      });
      if (!inv) return payment;

      const totalPaid = inv.payments.reduce((sum, p) => sum + Number(p.amount), 0);
      const total = Number(inv.total);
      let newStatus: InvoiceStatus = inv.status;
      if (totalPaid >= total) newStatus = 'PAID';
      else if (totalPaid > 0) newStatus = 'PARTIALLY_PAID';

      await ctx.prisma.invoice.update({
        where: { id: input.invoiceId },
        data: { amountPaid: totalPaid, status: newStatus },
      });

      return payment;
    }),

  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.invoice.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
