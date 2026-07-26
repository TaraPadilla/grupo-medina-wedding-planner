import { redirect } from 'next/navigation';
import { auth } from '@/server/auth/config';

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    redirect('/dashboard');
  }
  redirect('/login');
}
