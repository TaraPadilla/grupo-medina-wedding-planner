import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { ProposalStatus, Currency } from '@prisma/client';

async function nextNumber(prisma: any, prefix: string) {
  const year = new Date().getFullYear();
  const last = await prisma.proposal.findFirst({
    where: { number: { startsWith: `${prefix}-${year}-` } },
    orderBy: { number: 'desc' },
    select: { number: true },
  });
  const seq = last ? Number(last.number.split('-').pop()) + 1 : 1;
  return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
}

export const proposalRouter = createTRPCRouter({
  list: plannerProcedure
    .input(z.object({ status: z.nativeEnum(ProposalStatus).optional() }).optional())
    .query(async ({ ctx, input }) => {
      return ctx.prisma.proposal.findMany({
        where: { status: input?.status },
        orderBy: { createdAt: 'desc' },
        include: {
          contact: { select: { id: true, displayName: true } },
          project: { select: { id: true, name: true } },
          _count: { select: { items: true } },
        },
      });
    }),

  byId: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const proposal = await ctx.prisma.proposal.findUnique({
        where: { id: input.id },
        include: {
          items: { orderBy: { order: 'asc' } },
          contact: true,
          project: true,
          lead: true,
        },
      });
      if (!proposal) throw new TRPCError({ code: 'NOT_FOUND' });
      return proposal;
    }),

  create: plannerProcedure
    .input(
      z.object({
        title: z.string().min(1),
        contactId: z.string().optional(),
        projectId: z.string().optional(),
        leadId: z.string().optional(),
        currency: z.nativeEnum(Currency).default('COP'),
        taxRate: z.number().min(0).max(100).default(0),
        notes: z.string().optional(),
        validUntil: z.date().optional(),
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
      const prefix = company?.proposalPrefix ?? 'PROP';
      const number = await nextNumber(ctx.prisma, prefix);

      return ctx.prisma.proposal.create({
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
    .input(z.object({ id: z.string(), status: z.nativeEnum(ProposalStatus) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.proposal.update({
        where: { id: input.id },
        data: {
          status: input.status,
          ...(input.status === 'SENT' ? { sentAt: new Date() } : {}),
          ...(input.status === 'ACCEPTED' || input.status === 'REJECTED'
            ? { respondedAt: new Date() }
            : {}),
        },
      });
    }),

  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.proposal.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
