import { getChatGPTUser } from "./chatgpt-auth";
import { getRuntimeEnv } from "@/lib/runtime-env";

export async function requireAdmin() {
  const user = await getChatGPTUser();
  if (!user) return { ok: false as const, status: 401, message: "Debes iniciar sesión." };

  const runtime = getRuntimeEnv();
  const configuredEmail = typeof runtime.ADMIN_EMAIL === "string" ? runtime.ADMIN_EMAIL.trim().toLowerCase() : "";
  if (!configuredEmail || user.email.toLowerCase() !== configuredEmail) {
    return { ok: false as const, status: 403, message: "Esta cuenta no tiene acceso al panel administrativo." };
  }

  return { ok: true as const, user };
}
