import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { ContractStatus } from '@prisma/client';

async function nextContractNumber(prisma: any, prefix: string) {
  const year = new Date().getFullYear();
  const last = await prisma.contract.findFirst({
    where: { number: { startsWith: `${prefix}-${year}-` } },
    orderBy: { number: 'desc' },
    select: { number: true },
  });
  const seq = last ? Number(last.number.split('-').pop()) + 1 : 1;
  return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
}

export const contractRouter = createTRPCRouter({
  list: plannerProcedure
    .input(z.object({ status: z.nativeEnum(ContractStatus).optional() }).optional())
    .query(async ({ ctx, input }) => {
      return ctx.prisma.contract.findMany({
        where: { status: input?.status },
        orderBy: { createdAt: 'desc' },
        include: {
          contact: { select: { id: true, displayName: true } },
          project: { select: { id: true, name: true } },
        },
      });
    }),

  byId: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const contract = await ctx.prisma.contract.findUnique({
        where: { id: input.id },
        include: { contact: true, project: true },
      });
      if (!contract) throw new TRPCError({ code: 'NOT_FOUND' });
      return contract;
    }),

  create: plannerProcedure
    .input(
      z.object({
        title: z.string().min(1),
        contactId: z.string(),
        projectId: z.string().optional(),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const company = await ctx.prisma.companyProfile.findFirst();
      const prefix = company?.contractPrefix ?? 'CONT';
      const number = await nextContractNumber(ctx.prisma, prefix);

      return ctx.prisma.contract.create({
        data: { ...input, number },
      });
    }),

  updateStatus: plannerProcedure
    .input(z.object({ id: z.string(), status: z.nativeEnum(ContractStatus) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.contract.update({
        where: { id: input.id },
        data: {
          status: input.status,
        },
      });
    }),

  /**
   * Marcar como firmado manualmente (sin firma electrónica real por ahora)
   */
  markSigned: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        signedByName: z.string().min(1),
        signedByEmail: z.string().email(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.contract.update({
        where: { id: input.id },
        data: {
          status: 'SIGNED',
          signedAt: new Date(),
          signedByName: input.signedByName,
          signedByEmail: input.signedByEmail,
        },
      });
    }),

  delete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.contract.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
