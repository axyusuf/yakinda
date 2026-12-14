"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDict } from "@/lib/i18n/client";
import { api } from "./business-picker";
import { Button, Card, ErrorText, Input, Label, Spinner } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const d = useDict();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const isReg = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(isReg ? { name, email, password } : { email, password }),
      });
      router.push(isReg ? "/panel/yeni" : "/panel");
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card className="p-7">
      <h1 className="text-2xl font-bold tracking-tight">{isReg ? d.auth.registerTitle : d.auth.loginTitle}</h1>
      {isReg && <p className="mt-1 text-sm text-muted">{d.auth.registerSub}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        {isReg && (
          <div>
            <Label htmlFor="name">{d.common.name}</Label>
            <Input id="name" autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        <div>
          <Label htmlFor="email">{d.common.email}</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="password">{d.common.password}</Label>
          <Input
            id="password"
            type="password"
            autoComplete={isReg ? "new-password" : "current-password"}
            required
            minLength={isReg ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {isReg && <p className="mt-1 text-xs text-muted">{d.auth.pwHint}</p>}
        </div>
        <ErrorText>{err}</ErrorText>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy && <Spinner />}
          {isReg ? d.common.register : d.common.login}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        {isReg ? d.auth.haveAccount : d.auth.noAccount}{" "}
        <Link href={isReg ? "/giris" : "/kayit"} className="font-semibold text-brand-dark hover:underline">
          {isReg ? d.common.login : d.common.register}
        </Link>
      </p>
    </Card>
  );
}
