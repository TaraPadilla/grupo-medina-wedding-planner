import { z } from 'zod';
import { createTRPCRouter, plannerProcedure } from '@/server/api/trpc';
import { ContactType } from '@prisma/client';

export const contactRouter = createTRPCRouter({
  list: plannerProcedure
    .input(
      z.object({
        type: z.nativeEnum(ContactType).optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return ctx.prisma.contact.findMany({
        where: {
          deletedAt: null,
          type: input.type,
          ...(input.search && {
            OR: [
              { displayName: { contains: input.search, mode: 'insensitive' } },
              { email: { contains: input.search, mode: 'insensitive' } },
              { companyName: { contains: input.search, mode: 'insensitive' } },
            ],
          }),
        },
        orderBy: { displayName: 'asc' },
        include: {
          tags: true,
          _count: {
            select: { projectClients: true, projectVendors: true, leads: true },
          },
        },
      });
    }),

  byId: plannerProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.contact.findUnique({
        where: { id: input.id },
        include: {
          tags: true,
          interactions: { orderBy: { date: 'desc' }, take: 20 },
          projectClients: { include: { project: true } },
          projectVendors: { include: { project: true } },
        },
      });
    }),

  create: plannerProcedure
    .input(
      z.object({
        type: z.nativeEnum(ContactType),
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        companyName: z.string().optional(),
        displayName: z.string().min(1),
        email: z.string().email().optional().or(z.literal('')),
        phone: z.string().optional(),
        whatsapp: z.string().optional(),
        instagram: z.string().optional(),
        website: z.string().optional(),
        city: z.string().optional(),
        country: z.string().optional(),
        vendorCategory: z.string().optional(),
        internalNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.contact.create({
        data: { ...input, email: input.email || null },
      });
    }),

  update: plannerProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          displayName: z.string().min(1).optional(),
          firstName: z.string().nullable().optional(),
          lastName: z.string().nullable().optional(),
          companyName: z.string().nullable().optional(),
          email: z.string().email().nullable().optional().or(z.literal('')),
          phone: z.string().nullable().optional(),
          whatsapp: z.string().nullable().optional(),
          instagram: z.string().nullable().optional(),
          website: z.string().nullable().optional(),
          city: z.string().nullable().optional(),
          country: z.string().nullable().optional(),
          vendorCategory: z.string().nullable().optional(),
          vendorRating: z.number().int().min(1).max(5).nullable().optional(),
          internalNotes: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.contact.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  softDelete: plannerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.contact.update({
        where: { id: input.id },
        data: { deletedAt: new Date() },
      });
    }),

  /**
   * Vincular vendor a un proyecto
   */
  linkToProjectAsVendor: plannerProcedure
    .input(
      z.object({
        projectId: z.string(),
        contactId: z.string(),
        service: z.string().min(1),
        agreedAmount: z.number().nonnegative().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.projectVendor.create({ data: input });
    }),
});
