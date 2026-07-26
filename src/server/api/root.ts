import { createCallerFactory, createTRPCRouter } from '@/server/api/trpc';
import { authRouter } from '@/server/api/routers/auth';
import { projectRouter } from '@/server/api/routers/project';
import { checklistRouter } from '@/server/api/routers/checklist';
import { timelineRouter } from '@/server/api/routers/timeline';
import { guestRouter } from '@/server/api/routers/guest';
import { budgetRouter } from '@/server/api/routers/budget';
import { contactRouter } from '@/server/api/routers/contact';
import { leadRouter } from '@/server/api/routers/lead';
import { proposalRouter } from '@/server/api/routers/proposal';
import { contractRouter } from '@/server/api/routers/contract';
import { invoiceRouter } from '@/server/api/routers/invoice';
import { noteRouter } from '@/server/api/routers/note';
import { calendarRouter } from '@/server/api/routers/calendar';
import { designRouter } from '@/server/api/routers/design';
import { projectVendorRouter } from '@/server/api/routers/projectVendor';
import { settingsRouter } from '@/server/api/routers/settings';
import { notificationRouter } from '@/server/api/routers/notification';

export const appRouter = createTRPCRouter({
  auth: authRouter,
  project: projectRouter,
  checklist: checklistRouter,
  timeline: timelineRouter,
  guest: guestRouter,
  budget: budgetRouter,
  contact: contactRouter,
  lead: leadRouter,
  proposal: proposalRouter,
  contract: contractRouter,
  invoice: invoiceRouter,
  note: noteRouter,
  calendar: calendarRouter,
  design: designRouter,
  projectVendor: projectVendorRouter,
  settings: settingsRouter,
  notification: notificationRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
