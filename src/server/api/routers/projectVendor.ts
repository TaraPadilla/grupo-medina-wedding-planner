import { z } from 'zod';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { Currency, VendorBookingStatus } from '@prisma/client';

export const projectVendorRouter = createTRPCRouter({
  byProject: plannerProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.projectVendor.findMany({
        where: { projectId: input.projectId },
        orderBy: { createdAt: 'desc' },
        include: {
          contact: {
            select: {
              id: true,
              displayName: true,
              vendorCategory: true,
              email: true,
              phone: true,
              instagram: true,
            },
          },
        },
      });
    }),

  link: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        contactId: z.string(),
        service: z.string().min(1),
        agreedAmount: z.number().nonnegative().optional(),
        currency: z.nativeEnum(Currency).default('COP'),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.projectVendor.create({ data: input });
    }),

  updateStatus: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.nativeEnum(VendorBookingStatus),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.projectVendor.update({
        where: { id: input.id },
        data: { status: input.status },
      });
    }),

  unlink: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.projectVendor.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
