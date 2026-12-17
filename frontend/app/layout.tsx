import type { Metadata } from 'next';
import { AuthProvider } from '@/hooks/use-auth';
import { ToastProvider } from '@/components/shared/toast-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'CloudOps Manager | Infrastructure & Monitoring Console',
  description:
    'Centralized cloud infrastructure management, monitoring, and incident alerting platform.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
