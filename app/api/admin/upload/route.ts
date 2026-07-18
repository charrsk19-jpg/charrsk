import { requireAdmin } from "@/app/admin-auth";
import { getDb } from "@/db";
import { raffleImages } from "@/db/schema";
import { getRuntimeEnv } from "@/lib/runtime-env";

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status });
  const runtime = getRuntimeEnv();
  if (!runtime.BUCKET) return Response.json({ error: "El almacenamiento de imágenes no está disponible." }, { status: 503 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    const raffleId = String(form.get("raffleId") ?? "");
    const alt = String(form.get("alt") ?? "Imagen del premio").slice(0, 180);
    if (!(file instanceof File) || !raffleId) return Response.json({ error: "Selecciona una imagen válida." }, { status: 400 });
    if (!new Set(["image/png", "image/jpeg", "image/webp"]).has(file.type)) return Response.json({ error: "Usa una imagen PNG, JPG o WEBP." }, { status: 400 });
    if (file.size > 8 * 1024 * 1024) return Response.json({ error: "La imagen debe pesar menos de 8 MB." }, { status: 400 });

    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const key = `raffles/${raffleId}/${crypto.randomUUID()}.${extension}`;
    await runtime.BUCKET.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    const id = crypto.randomUUID();
    await getDb().insert(raffleImages).values({ id, raffleId, url: `/api/media/${encodeURIComponent(key)}`, storageKey: key, alt, sortOrder: Date.now() });
    return Response.json({ ok: true, image: { id, url: `/api/media/${encodeURIComponent(key)}`, alt } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo subir la imagen." }, { status: 500 });
  }
}
