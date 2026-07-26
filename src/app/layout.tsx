import type { Metadata } from 'next';
import { Inter, Cormorant_Garamond } from 'next/font/google';
import { TrpcProvider } from '@/components/providers/TrpcProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Grupo Medina · Plataforma',
  description: 'Gestión integral de eventos y bodas',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${cormorant.variable}`}>
      <body className="font-sans">
        <TrpcProvider>{children}</TrpcProvider>
      </body>
    </html>
  );
}
