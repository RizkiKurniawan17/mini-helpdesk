import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Daftar Akun",
  description:
    "Buat akun baru di Mini IT Helpdesk untuk mulai mengirim dan melacak tiket IT.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Buat Akun Baru"
      subtitle="Lengkapi data diri Anda untuk mulai menggunakan layanan IT Helpdesk."
      footerPrompt="Sudah punya akun?"
      footerLinkLabel="Masuk di sini"
      footerLinkHref="/login"
    >
      <RegisterForm />
    </AuthShell>
  );
}
