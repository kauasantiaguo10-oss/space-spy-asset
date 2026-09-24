import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";

type AdminSession = { unlocked?: boolean };

function config() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "admin-gate",
    maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  };
}

function matches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const session = await useSession<AdminSession>(config());
  return { unlocked: session.data.unlocked === true };
});

export const unlockAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => data)
  .handler(async ({ data }) => {
    const expected = process.env["ADMIN_PASSWORD"];
    if (!expected) throw new Error("ADMIN_PASSWORD não configurada");
    if (typeof data.password !== "string" || !matches(data.password, expected)) {
      return { ok: false as const };
    }
    const session = await useSession<AdminSession>(config());
    await session.update({ unlocked: true });
    return { ok: true as const };
  });

export const lockAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const session = await useSession<AdminSession>(config());
  await session.clear();
  return { ok: true as const };
});

/** Publica as alterações do administrador para todos os acessos. */
export const salvarEstado = createServerFn({ method: "POST" })
  .inputValidator((data: { overrides: unknown; extras: unknown }) => {
    if (typeof data !== "object" || data === null) throw new Error("dados inválidos");
    if (typeof data.overrides !== "object" || data.overrides === null) throw new Error("overrides inválido");
    if (!Array.isArray(data.extras)) throw new Error("extras inválido");
    return data as { overrides: Record<string, unknown>; extras: unknown[] };
  })
  .handler(async ({ data }) => {
    const session = await useSession<AdminSession>(config());
    if (session.data.unlocked !== true) return { ok: false as const, erro: "Não autorizado" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("app_state").upsert({
      key: "patrimonio",
      value: { overrides: data.overrides, extras: data.extras } as never,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false as const, erro: error.message };
    return { ok: true as const };
  });
