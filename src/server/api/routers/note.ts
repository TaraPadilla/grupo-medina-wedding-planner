import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, protectedProcedure } from '@/server/api/trpc';

export const noteRouter = createTRPCRouter({
  byProject: protectedProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.note.findMany({
        where: {
          projectId: input.projectId,
          OR: [{ isPrivate: false }, { authorId: ctx.session.user.id }],
        },
        orderBy: [{ pinned: 'desc' }, { updatedAt: 'desc' }],
        include: {
          author: { select: { id: true, name: true, image: true } },
        },
      });
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const note = await ctx.prisma.note.findUnique({
        where: { id: input.id },
        include: { author: true },
      });
      if (!note) throw new TRPCError({ code: 'NOT_FOUND' });
      // Verificar acceso
      if (note.isPrivate && note.authorId !== ctx.session.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }
      return note;
    }),

  create: protectedProcedure
    .input(
      z.object({
        projectId: z.string().optional(),
        title: z.string().min(1),
        content: z.string().default(''),
        isPrivate: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.note.create({
        data: {
          projectId: input.projectId,
          title: input.title,
          content: { text: input.content },
          isPrivate: input.isPrivate,
          authorId: ctx.session.user.id,
        },
      });
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          title: z.string().min(1).optional(),
          content: z.string().optional(),
          isPrivate: z.boolean().optional(),
          pinned: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const note = await ctx.prisma.note.findUnique({ where: { id: input.id } });
      if (!note) throw new TRPCError({ code: 'NOT_FOUND' });
      if (note.authorId !== ctx.session.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Solo el autor puede editar' });
      }

      const data: any = {};
      if (input.data.title !== undefined) data.title = input.data.title;
      if (input.data.content !== undefined) data.content = { text: input.data.content };
      if (input.data.isPrivate !== undefined) data.isPrivate = input.data.isPrivate;
      if (input.data.pinned !== undefined) data.pinned = input.data.pinned;

      return ctx.prisma.note.update({ where: { id: input.id }, data });
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const note = await ctx.prisma.note.findUnique({ where: { id: input.id } });
      if (!note) throw new TRPCError({ code: 'NOT_FOUND' });
      if (note.authorId !== ctx.session.user.id) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }
      await ctx.prisma.note.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
