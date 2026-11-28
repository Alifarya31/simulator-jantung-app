import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sonivalva",
  description: "Aplikasi pembelajaran auskultasi jantung Sonivalva",
  icons: {
    icon: "/sonivalva-logo.png",
    shortcut: "/sonivalva-logo.png",
    apple: "/sonivalva-logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
