import type { Metadata } from 'next';
import { AuthAndPhaseProvider } from '@/context/AuthAndPhaseContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import './globals.css';

export const metadata: Metadata = {
  title: 'SEC Hostel — Serverless RTDB Booking',
  description: 'High-concurrency 2-phase hostel room allocation powered by Firebase RTDB',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col">
        <AuthAndPhaseProvider>
          <Navbar />
          <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">{children}</main>
          <Footer />
        </AuthAndPhaseProvider>
      </body>
    </html>
  );
}
