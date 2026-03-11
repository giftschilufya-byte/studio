import type {Metadata} from 'next';
import './globals.css';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import { AccessGuard } from '@/components/access-guard';

export const metadata: Metadata = {
  title: 'EDUGEN - AI Workspace for Educators',
  description: 'Streamline your curriculum, lesson planning, and assessment with AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <AccessGuard>
            <SidebarProvider>
              <div className="flex w-full print:block">
                <div className="print:hidden">
                  <AppSidebar />
                </div>
                <SidebarInset className="flex-1 print:m-0 print:p-0">
                  <main className="flex-1 overflow-y-auto print:overflow-visible print:p-0">
                    {children}
                  </main>
                </SidebarInset>
              </div>
              <Toaster />
            </SidebarProvider>
          </AccessGuard>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
