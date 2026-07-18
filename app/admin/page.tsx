import { requireChatGPTUser, chatGPTSignOutPath } from "../chatgpt-auth";
import AdminPanel from "./panel";
import { getRuntimeEnv } from "@/lib/runtime-env";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await requireChatGPTUser("/admin");
  const runtime = getRuntimeEnv();
  const allowed = runtime.ADMIN_EMAIL?.trim().toLowerCase();
  if (!allowed || user.email.toLowerCase() !== allowed) {
    return (
      <main className="access-page">
        <div className="access-card"><span>Acceso restringido</span><h1>Panel exclusivo del administrador</h1><p>La cuenta {user.email} no está autorizada para modificar este sitio.</p><a className="button button-ghost" href={chatGPTSignOutPath("/")}>Cerrar sesión</a></div>
      </main>
    );
  }
  return <AdminPanel adminName={user.displayName} />;
}
