import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Mini IT Helpdesk",
    template: "%s | Mini IT Helpdesk",
  },
  description:
    "Aplikasi IT Helpdesk untuk mengirim keluhan, memantau progres tiket, dan berdiskusi langsung bersama teknisi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col font-sans text-slate-900 selection:bg-brand/15 selection:text-brand">
        {children}
      </body>
    </html>
  );
}
