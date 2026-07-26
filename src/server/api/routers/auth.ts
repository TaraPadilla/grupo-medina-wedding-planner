import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '@/server/api/trpc';

export const authRouter = createTRPCRouter({
  /**
   * Sesión actual
   */
  me: protectedProcedure.query(({ ctx }) => {
    return ctx.session.user;
  }),

  /**
   * Registro inicial — solo SUPER_ADMIN puede crear usuarios después
   * Por ahora público para crear el primer admin durante setup
   */
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(8, 'Mínimo 8 caracteres'),
        name: z.string().min(2),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.user.findUnique({
        where: { email: input.email },
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Ya existe un usuario con este email',
        });
      }

      // El primer usuario es SUPER_ADMIN, los demás PLANNER por defecto
      const userCount = await ctx.prisma.user.count();
      const role = userCount === 0 ? 'SUPER_ADMIN' : 'PLANNER';

      const hashed = await bcrypt.hash(input.password, 12);

      const user = await ctx.prisma.user.create({
        data: {
          email: input.email,
          name: input.name,
          password: hashed,
          role,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      });

      return user;
    }),
});
