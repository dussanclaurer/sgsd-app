import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext"; 
import './globals.css';

// ✅ SEGURIDAD: Validar variables de entorno al iniciar
import '@/lib/init';

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SISDEF",
  description: "Sistema Departamental de Fiscalización",
  icons: {
    icon: "/images/logo.png",},
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={inter.className}>
        <AuthProvider>
          {children}
          <Toaster richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
