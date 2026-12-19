import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun Mini IT Helpdesk Anda untuk mengelola tiket IT.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Selamat Datang Kembali"
      subtitle="Masuk untuk mengirim keluhan IT atau memantau status tiket Anda."
      footerPrompt="Belum punya akun?"
      footerLinkLabel="Daftar sekarang"
      footerLinkHref="/register"
    >
      <LoginForm />
    </AuthShell>
  );
}
