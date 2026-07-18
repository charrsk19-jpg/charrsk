import { getRuntimeEnv } from "@/lib/runtime-env";

export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const runtime = getRuntimeEnv();
  if (!runtime.BUCKET) return new Response("No disponible", { status: 503 });
  const { key } = await context.params;
  const object = await runtime.BUCKET.get(decodeURIComponent(key));
  if (!object) return new Response("No encontrada", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=86400");
  return new Response(object.body, { headers });
}
