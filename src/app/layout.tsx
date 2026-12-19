import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Mini IT Helpdesk",
    template: "%s | Mini IT Helpdesk",
  },
  description:
    "Aplikasi IT Helpdesk untuk mengirim keluhan, memantau progres tiket, dan berdiskusi langsung bersama teknisi.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#101820",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col font-sans text-foreground selection:bg-accent/35 selection:text-foreground">
        {children}
      </body>
    </html>
  );
}
