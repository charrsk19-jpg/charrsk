"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Raffle = { id: string; title: string; subtitle: string; prize: string; description: string; totalNumbers: number; numbersPerPackage: number; packagePrice: number; soldCount: number; lotteryName: string; drawRule: string; drawDate: string | null; accentColor: string; backgroundColor: string };
type Method = { id: string; type: "card" | "transfer" | "cash" | "other"; name: string; instructions: string; checkoutUrl: string | null; active: boolean; sortOrder: number };
type ImageItem = { id: string; url: string; alt: string; storageKey?: string | null };
type Order = { id: string; status: string; total: number; packages: number; createdAt: string; customerName: string | null; customerEmail: string | null; paymentMethod: string | null };
type Customer = { id: string; name: string; email: string; createdAt: string };
type AdminData = { raffle: Raffle; images: ImageItem[]; methods: Method[]; orders: Order[]; users: Customer[] };

const emptyMethod: Method = { id: "", type: "card", name: "", instructions: "", checkoutUrl: "", active: true, sortOrder: 9 };

export default function AdminPanel({ adminName }: { adminName: string }) {
  const [tab, setTab] = useState("resumen");
  const [data, setData] = useState<AdminData | null>(null);
  const [method, setMethod] = useState<Method>(emptyMethod);
  const [message, setMessage] = useState("Cargando panel...");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin", { cache: "no-store" });
    const payload = await response.json() as AdminData & { error?: string };
    if (!response.ok) { setMessage(payload.error ?? "No se pudo cargar."); return; }
    setData(payload); setMessage("");
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function post(payload: Record<string, unknown>, success: string) {
    setMessage("Guardando...");
    const response = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const result = await response.json() as { error?: string };
    setMessage(response.ok ? success : result.error ?? "No se pudo guardar.");
    if (response.ok) await load();
  }

  async function saveRaffle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const form = new FormData(event.currentTarget);
    await post({ action: "updateRaffle", id: data.raffle.id, ...Object.fromEntries(form.entries()) }, "Sorteo actualizado correctamente.");
  }

  async function saveMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await post({ action: "saveMethod", ...method }, "Método de pago guardado.");
    setMethod(emptyMethod);
  }

  async function uploadImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const form = new FormData(event.currentTarget);
    form.set("raffleId", data.raffle.id);
    setMessage("Subiendo imagen...");
    const response = await fetch("/api/admin/upload", { method: "POST", body: form });
    const result = await response.json() as { error?: string };
    setMessage(response.ok ? "Imagen agregada al mosaico." : result.error ?? "No se pudo subir.");
    if (response.ok) { event.currentTarget.reset(); await load(); }
  }

  const progress = data ? Math.min(100, Math.round((data.raffle.soldCount / data.raffle.totalNumbers) * 100)) : 0;

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand" href="/">Letty Sorteos<span>✦</span></Link>
        <div className="admin-user"><span>Administrador</span><strong>{adminName}</strong></div>
        <nav>
          {[["resumen","Resumen"],["sorteo","Sorteo"],["imagenes","Imágenes"],["pagos","Pagos"],["ordenes","Compras"],["clientes","Clientes"]].map(([id,label]) => <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>)}
        </nav>
        <Link className="button button-ghost" href="/">Ver página pública</Link>
      </aside>
      <section className="admin-main">
        <header><div><span>Panel protegido</span><h1>Control de Letty Sorteos</h1></div><a href="/signout-with-chatgpt?return_to=%2F">Cerrar sesión</a></header>
        {message && <div className="admin-alert">{message}</div>}
        {!data ? <div className="admin-card"><p>Preparando la información del sorteo...</p></div> : (
          <>
            {tab === "resumen" && <div className="admin-content">
              <div className="admin-stats"><article><span>Avance</span><strong>{progress}%</strong><small>{data.raffle.soldCount.toLocaleString("es-EC")} números bloqueados</small></article><article><span>Compras</span><strong>{data.orders.length}</strong><small>Pedidos registrados</small></article><article><span>Clientes</span><strong>{data.users.length}</strong><small>Usuarios registrados</small></article><article><span>Imágenes</span><strong>{data.images.length}</strong><small>Fotos publicadas</small></article></div>
              <div className="admin-card"><div className="card-title"><div><span>Sorteo activo</span><h2>{data.raffle.prize}</h2></div><button className="button button-gold" onClick={() => setTab("sorteo")}>Editar sorteo</button></div><div className="admin-progress"><span style={{ width: `${progress}%` }} /></div></div>
            </div>}
            {tab === "sorteo" && <form className="admin-card admin-form" onSubmit={saveRaffle}>
              <div className="card-title"><div><span>Contenido y dinámica</span><h2>Configuración del sorteo</h2></div><button className="button button-gold">Guardar cambios</button></div>
              <div className="form-grid"><label>Título<input name="title" defaultValue={data.raffle.title} required /></label><label>Subtítulo<input name="subtitle" defaultValue={data.raffle.subtitle} /></label><label className="wide">Premio principal<input name="prize" defaultValue={data.raffle.prize} required /></label><label className="wide">Descripción<textarea name="description" defaultValue={data.raffle.description} /></label><label>Total de números<input name="totalNumbers" type="number" min="10" defaultValue={data.raffle.totalNumbers} /></label><label>Números por paquete<input name="numbersPerPackage" type="number" min="1" defaultValue={data.raffle.numbersPerPackage} /></label><label>Precio por paquete<input name="packagePrice" type="number" min="0.01" step="0.01" defaultValue={data.raffle.packagePrice} /></label><label>Fecha del sorteo<input name="drawDate" type="date" defaultValue={data.raffle.drawDate ?? ""} /></label><label className="wide">Lotería de referencia<input name="lotteryName" defaultValue={data.raffle.lotteryName} /></label><label className="wide">Regla del sorteo<textarea name="drawRule" defaultValue={data.raffle.drawRule} /></label><label>Color principal<input name="accentColor" type="color" defaultValue={data.raffle.accentColor} /></label><label>Color del fondo<input name="backgroundColor" type="color" defaultValue={data.raffle.backgroundColor} /></label></div>
            </form>}
            {tab === "imagenes" && <div className="admin-content"><form className="admin-card upload-form" onSubmit={uploadImage}><div><span>Cuadro de imágenes</span><h2>Agregar fotografía</h2><p>PNG, JPG o WEBP de hasta 8 MB.</p></div><label>Descripción<input name="alt" placeholder="Ej. Interior del premio" /></label><label>Archivo<input name="file" type="file" accept="image/png,image/jpeg,image/webp" required /></label><button className="button button-gold">Subir imagen</button></form><div className="admin-gallery">{data.images.map((image) => <article key={image.id}><img src={image.url} alt={image.alt} /><div><span>{image.alt}</span><button onClick={() => void post({ action: "deleteImage", id: image.id }, "Imagen eliminada.")}>Eliminar</button></div></article>)}</div></div>}
            {tab === "pagos" && <div className="admin-content"><form className="admin-card admin-form" onSubmit={saveMethod}><div className="card-title"><div><span>Tarjetas, transferencias y otros</span><h2>{method.id ? "Editar método" : "Nuevo método"}</h2></div><button className="button button-gold">Guardar método</button></div><div className="form-grid"><label>Tipo<select value={method.type} onChange={(e) => setMethod({ ...method, type: e.target.value as Method["type"] })}><option value="card">Tarjeta</option><option value="transfer">Transferencia</option><option value="cash">Efectivo</option><option value="other">Otro</option></select></label><label>Nombre<input value={method.name} onChange={(e) => setMethod({ ...method, name: e.target.value })} required /></label><label className="wide">Instrucciones<textarea value={method.instructions} onChange={(e) => setMethod({ ...method, instructions: e.target.value })} /></label><label className="wide">Enlace seguro de cobro<input type="url" value={method.checkoutUrl ?? ""} onChange={(e) => setMethod({ ...method, checkoutUrl: e.target.value })} placeholder="https://pasarela-segura.com/..." /></label><label className="check"><input type="checkbox" checked={method.active} onChange={(e) => setMethod({ ...method, active: e.target.checked })} /> Método activo</label></div></form><div className="method-list">{data.methods.map((item) => <article key={item.id}><div><span>{item.active ? "Activo" : "Oculto"}</span><h3>{item.name}</h3><p>{item.instructions}</p></div><button className="button button-ghost" onClick={() => setMethod(item)}>Editar</button></article>)}</div></div>}
            {tab === "ordenes" && <div className="admin-card table-wrap"><div className="card-title"><div><span>Control de pagos</span><h2>Compras y boletos</h2></div></div><table><thead><tr><th>Cliente</th><th>Pago</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{data.orders.map((order) => <tr key={order.id}><td><strong>{order.customerName}</strong><small>{order.customerEmail}</small></td><td>{order.paymentMethod}</td><td>${order.total.toFixed(2)}</td><td><span className={`status ${order.status}`}>{order.status.replaceAll("_"," ")}</span></td><td><button onClick={() => void post({ action: "updateOrder", id: order.id, status: "paid" }, "Compra aprobada y números vendidos.")}>Aprobar</button><button onClick={() => void post({ action: "updateOrder", id: order.id, status: "cancelled" }, "Compra cancelada.")}>Cancelar</button></td></tr>)}</tbody></table></div>}
            {tab === "clientes" && <div className="admin-card table-wrap"><div className="card-title"><div><span>Usuarios registrados</span><h2>Clientes</h2></div></div><table><thead><tr><th>Nombre</th><th>Correo</th><th>Registro</th></tr></thead><tbody>{data.users.map((user) => <tr key={user.id}><td><strong>{user.name}</strong></td><td>{user.email}</td><td>{new Date(user.createdAt).toLocaleDateString("es-EC")}</td></tr>)}</tbody></table></div>}
          </>
        )}
      </section>
    </main>
  );
}
