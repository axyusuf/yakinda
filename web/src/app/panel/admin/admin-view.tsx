"use client";

import { useState } from "react";
import type { PublicUser } from "@/lib/auth-core";
import { api } from "@/components/business-picker";
import { Badge, Card, ErrorText, Select } from "@/components/ui";

export function AdminView({ initial }: { initial: PublicUser[] }) {
  const [users, setUsers] = useState(initial);
  const [err, setErr] = useState("");
  return (
    <Card>
      <h2 className="font-semibold">Kullanıcılar ({users.length})</h2>
      <ErrorText>{err}</ErrorText>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted">
              <th className="pb-2 font-medium">Ad / e-posta</th>
              <th className="pb-2 font-medium">Durum</th>
              <th className="pb-2 font-medium">Plan ata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-2">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-muted">{u.email}</div>
                </td>
                <td className="py-2">
                  <Badge tone={u.plan === "free" ? "red" : "green"}>{u.plan}</Badge> {u.trial && <Badge tone="amber">deneme</Badge>}
                </td>
                <td className="py-2">
                  <Select
                    aria-label={`${u.email} planı`}
                    value={u.trial ? "trial" : u.plan}
                    onChange={async (e) => {
                      setErr("");
                      const v = e.target.value;
                      try {
                        const r = await api<{ user: PublicUser }>(`/api/admin/users/${u.id}`, {
                          method: "PATCH",
                          body: JSON.stringify(v === "extend" ? { extendTrialDays: 14 } : { plan: v }),
                        });
                        setUsers(users.map((x) => (x.id === u.id ? r.user : x)));
                      } catch (e) {
                        setErr((e as Error).message);
                      }
                    }}
                    className="h-8 w-40"
                  >
                    {u.trial && (
                      <option value="trial" disabled>
                        deneme sürüyor
                      </option>
                    )}
                    <option value="extend">+14 gün deneme</option>
                    <option value="free">free</option>
                    <option value="esnaf">esnaf (ücretli)</option>
                    <option value="pro">pro</option>
                    <option value="ajans">ajans</option>
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
