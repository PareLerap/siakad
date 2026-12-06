import "./globals.css";
import Shell from "@/components/layout/Shell";

export const metadata = {
  title: "SIAKAD - Sistem Informasi Akademik",
  description: "Sistem Informasi Akademik Universitas Hasanuddin",
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
