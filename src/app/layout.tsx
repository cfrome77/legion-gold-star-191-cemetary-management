import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "American Legion Veterans Cemetery Portal",
  description: "Honoring our veterans by maintaining and documenting local final resting places.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased bg-slate-50 text-slate-900">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
