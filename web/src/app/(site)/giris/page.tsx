import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Giriş" };

export default async function GirisPage() {
  if (await currentUser()) redirect("/panel");
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <AuthForm mode="login" />
    </div>
  );
}
