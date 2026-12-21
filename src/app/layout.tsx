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

const THEME_INIT_SCRIPT = `try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute("content",s);}}catch(e){}`;

export const metadata: Metadata = {
  applicationName: "Mini IT Helpdesk",
  title: {
    default: "Mini IT Helpdesk",
    template: "%s | Mini IT Helpdesk",
  },
  description:
    "Aplikasi IT Helpdesk untuk mengirim keluhan, memantau progres tiket, dan berdiskusi langsung bersama teknisi.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Mini IT Helpdesk",
    title: "Mini IT Helpdesk",
    description:
      "Aplikasi IT Helpdesk untuk mengirim keluhan, memantau progres tiket, dan berdiskusi langsung bersama teknisi.",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4f8" },
    { media: "(prefers-color-scheme: dark)", color: "#101820" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script>{THEME_INIT_SCRIPT}</script>
      </head>
      <body className="min-h-dvh flex flex-col font-sans text-foreground selection:bg-accent/35 selection:text-foreground">
        {children}
      </body>
    </html>
  );
}
