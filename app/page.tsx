"use client";

import { useEffect, useState } from "react";

const DEFAULT_RAFFLE = {
  id: "raffle-suv-2026",
  title: "Sorteo SUV de lujo",
  prize: "SUV de lujo + $10.000",
  description: "Un SUV de lujo y $10.000 pueden ser tuyos. Compra tus números, recibe la confirmación en tu correo y participa con total transparencia.",
  totalNumbers: 99_999,
  numbersPerPackage: 10,
  packagePrice: 10,
  soldCount: 66_999,
  lotteryName: "Lotería oficial de fin de semana",
  drawRule: "Al llegar al 100%, se usa el siguiente sorteo oficial de fin de semana.",
  accentColor: "#d7b15b",
  backgroundColor: "#07111f",
};

const DEFAULT_GALLERY = [
  { src: "/images/suv-principal.png", alt: "SUV negro de lujo, premio principal" },
  { src: "/images/detalle-faro.png", alt: "Detalle del faro del SUV" },
  { src: "/images/detalle-rueda.png", alt: "Detalle de la rueda deportiva" },
  { src: "/images/premio-efectivo.png", alt: "Premio adicional de diez mil dólares" },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-EC").format(value);
}

function formatTicket(value: number) {
  return value.toString().padStart(5, "0");
}

type PaymentMethod = { id: string; type: string; name: string; instructions: string; checkoutUrl: string | null };
type CheckoutResult = { order: { id: string; status: string; total: number }; numbers: number[]; payment: PaymentMethod; emailStatus: string };

export default function Home() {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mode, setMode] = useState<"random" | "manual">("random");
  const [packages, setPackages] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [raffle, setRaffle] = useState(DEFAULT_RAFFLE);
  const [gallery, setGallery] = useState(DEFAULT_GALLERY);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    { id: "method-card", type: "card", name: "Tarjeta de crédito o débito", instructions: "Pago mediante enlace seguro.", checkoutUrl: null },
    { id: "method-transfer", type: "transfer", name: "Transferencia bancaria", instructions: "Los datos se muestran al confirmar.", checkoutUrl: null },
  ]);
  const [paymentMethodId, setPaymentMethodId] = useState("method-card");
  const [availableNumbers, setAvailableNumbers] = useState<number[]>(Array.from({ length: 120 }, (_, index) => index + 1));
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const soldPercent = Math.min(100, Math.round((raffle.soldCount / raffle.totalNumbers) * 100));
  const requiredNumbers = packages * raffle.numbersPerPackage;

  useEffect(() => {
    void fetch("/api/raffle", { cache: "no-store" }).then((response) => response.json()).then((payload) => {
      if (payload.raffle) setRaffle(payload.raffle);
      if (Array.isArray(payload.images) && payload.images.length) setGallery(payload.images.map((image: { url: string; alt: string }) => ({ src: image.url, alt: image.alt })));
      if (Array.isArray(payload.paymentMethods) && payload.paymentMethods.length) {
        setPaymentMethods(payload.paymentMethods);
        setPaymentMethodId(payload.paymentMethods[0].id);
      }
    }).catch(() => undefined);
    queueMicrotask(() => {
      const saved = sessionStorage.getItem("letty-pending-cart");
      if (!saved) return;
      try {
        const cart = JSON.parse(saved) as { mode?: "random" | "manual"; packages?: number; selected?: number[]; paymentMethodId?: string };
        setMode(cart.mode ?? "random"); setPackages(cart.packages ?? 1); setSelected(cart.selected ?? []); setPaymentMethodId(cart.paymentMethodId ?? "method-card"); setPurchaseOpen(true);
      } catch { sessionStorage.removeItem("letty-pending-cart"); }
    });
  }, []);

  useEffect(() => {
    if (!purchaseOpen || mode !== "manual") return;
    void fetch("/api/numbers?start=1&limit=120", { cache: "no-store" }).then((response) => response.json()).then((payload) => {
      if (Array.isArray(payload.numbers) && payload.numbers.length) setAvailableNumbers(payload.numbers);
    }).catch(() => undefined);
  }, [purchaseOpen, mode]);

  const completePurchase = async () => {
    setCheckoutError("");
    if (mode === "manual" && selected.length !== requiredNumbers) {
      setCheckoutError(`Selecciona exactamente ${requiredNumbers} números disponibles.`); return;
    }
    setSubmitting(true);
    const response = await fetch("/api/orders", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, packages, numbers: selected, paymentMethodId }),
    });
    const payload = await response.json() as CheckoutResult & { error?: string; signIn?: string };
    setSubmitting(false);
    if (response.status === 401 && payload.signIn) {
      sessionStorage.setItem("letty-pending-cart", JSON.stringify({ mode, packages, selected, paymentMethodId }));
      window.location.href = payload.signIn; return;
    }
    if (!response.ok) { setCheckoutError(payload.error ?? "No se pudo completar el pedido."); return; }
    sessionStorage.removeItem("letty-pending-cart");
    setCheckoutResult(payload);
  };

  const toggleNumber = (number: number) => {
    setSelected((current) => {
      if (current.includes(number)) return current.filter((item) => item !== number);
      if (current.length >= requiredNumbers) return current;
      return [...current, number];
    });
  };

  const changePackages = (next: number) => {
    const safe = Math.min(10, Math.max(1, next));
    setPackages(safe);
    setSelected((current) => current.slice(0, safe * raffle.numbersPerPackage));
  };

  const prizeParts = raffle.prize.split("+");

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="Letty Sorteos, inicio">
          Letty Sorteos<span aria-hidden="true">✦</span>
        </a>
        <nav className="desktop-nav" aria-label="Navegación principal">
          <a href="#sorteos">Sorteos</a>
          <a href="#como-jugar">Cómo jugar</a>
          <a href="#ganadores">Ganadores</a>
        </nav>
        <div className="header-actions">
          <button className="button button-ghost" onClick={() => setAccountOpen(true)}>
            Ingresar
          </button>
          <button className="button button-gold compact" onClick={() => setAccountOpen(true)}>
            Crear cuenta
          </button>
        </div>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <div className="eyebrow"><span /> Sorteo activo <span /></div>
          <h1>{prizeParts[0].trim()} {prizeParts[1] && <strong>+ {prizeParts.slice(1).join("+").trim()}</strong>}</h1>
          <p className="hero-description">{raffle.description}</p>

          <div className="purchase-card">
            <div className="price-row">
              <span>Paquete de {raffle.numbersPerPackage} números</span>
              <strong>${raffle.packagePrice.toFixed(2).replace(".", ",")}</strong>
            </div>
            <button className="button button-gold buy-button" onClick={() => setPurchaseOpen(true)}>
              Comprar {raffle.numbersPerPackage} números <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="progress-card" aria-label={`${soldPercent}% de números vendidos`}>
            <div className="ticket-icon" aria-hidden="true">◇</div>
            <div className="progress-content">
              <div className="progress-title"><strong>{soldPercent}%</strong> vendido</div>
              <p>{formatNumber(raffle.soldCount)} de {formatNumber(raffle.totalNumbers)} números vendidos</p>
              <div className="progress-track"><span style={{ width: `${soldPercent}%` }} /></div>
            </div>
          </div>
        </div>

        <div className="hero-gallery" aria-label="Galería del premio">
          <button className="gallery-main" onClick={() => setGalleryIndex((galleryIndex + 1) % gallery.length)}>
            <img src={gallery[galleryIndex].src} alt={gallery[galleryIndex].alt} />
            <span className="image-label">Premio principal</span>
          </button>
          <div className="gallery-thumbs">
            {gallery.slice(1).map((image, index) => {
              const realIndex = index + 1;
              return (
                <button
                  key={image.src}
                  className={galleryIndex === realIndex ? "active" : ""}
                  onClick={() => setGalleryIndex(realIndex)}
                  aria-label={`Ver imagen ${realIndex + 1}`}
                >
                  <img src={image.src} alt={image.alt} />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Beneficios de compra">
        <div><span>✓</span><strong>Números únicos</strong><small>Nunca se repiten</small></div>
        <div><span>✉</span><strong>Confirmación inmediata</strong><small>Directo a tu correo</small></div>
        <div><span>▣</span><strong>Pago seguro</strong><small>Tarjeta o transferencia</small></div>
        <div><span>★</span><strong>Sorteo verificable</strong><small>Con lotería publicada</small></div>
      </section>

      <section className="section" id="sorteos">
        <div className="section-heading">
          <div><span className="section-kicker">Tu próxima oportunidad</span><h2>Sorteos disponibles</h2></div>
          <p>Elige tu paquete, revisa el avance y asegura tus números antes de que se complete la venta.</p>
        </div>
        <div className="raffle-grid">
          <article className="raffle-card featured">
            <img src="/images/suv-principal.png" alt="SUV negro de lujo" />
            <div className="raffle-card-body">
              <span className="live-pill">● En venta</span>
              <h3>{raffle.prize}</h3>
              <div className="mini-progress"><span style={{ width: `${soldPercent}%` }} /></div>
              <div className="raffle-meta"><span>{soldPercent}% vendido</span><strong>${raffle.packagePrice} / {raffle.numbersPerPackage} números</strong></div>
              <button className="button button-gold" onClick={() => setPurchaseOpen(true)}>Participar ahora</button>
            </div>
          </article>
          <article className="raffle-card coming-soon">
            <div className="coming-art"><span>PRÓXIMAMENTE</span><strong>Una nueva sorpresa</strong></div>
            <div className="raffle-card-body">
              <span className="soon-pill">Próximo sorteo</span>
              <h3>Nuevo premio en preparación</h3>
              <p>Regístrate para recibir el anuncio antes que nadie.</p>
              <button className="button button-ghost" onClick={() => setAccountOpen(true)}>Avísame por correo</button>
            </div>
          </article>
        </div>
      </section>

      <section className="section how" id="como-jugar">
        <div className="section-heading centered"><div><span className="section-kicker">Fácil y transparente</span><h2>¿Cómo participar?</h2></div></div>
        <div className="steps-grid">
          <article><span>01</span><h3>Crea tu cuenta</h3><p>Regístrate con tu correo para guardar tus compras y boletos.</p></article>
          <article><span>02</span><h3>Elige 10 números</h3><p>Selecciona números disponibles o deja que el sistema los genere al azar.</p></article>
          <article><span>03</span><h3>Realiza el pago</h3><p>Escoge tarjeta, transferencia u otro método habilitado.</p></article>
          <article><span>04</span><h3>Recibe tus boletos</h3><p>Los números quedan bloqueados y llegan a tu correo electrónico.</p></article>
        </div>
      </section>

      <section className="section winners" id="ganadores">
        <div className="winner-panel">
          <div>
            <span className="section-kicker">Reglas claras</span>
            <h2>El sorteo se activa al llegar al 100%</h2>
            <p>
              Cuando se vendan los {formatNumber(raffle.totalNumbers)} números, se anunciará {raffle.lotteryName}{" "}
              como referencia para determinar al ganador. {raffle.drawRule}
            </p>
          </div>
          <div className="draw-rule"><span>100%</span><strong>Venta completa</strong><small>Activa la fecha oficial del sorteo</small></div>
        </div>
      </section>

      <footer>
        <a className="brand" href="#inicio">Letty Sorteos<span>✦</span></a>
        <p>Participa con responsabilidad. Consulta términos y condiciones antes de comprar.</p>
        <div><a href="#como-jugar">Cómo jugar</a><a href="#">Términos</a><a href="/admin">Administración</a></div>
      </footer>

      {purchaseOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setPurchaseOpen(false)}>
          <section className="modal purchase-modal" role="dialog" aria-modal="true" aria-labelledby="purchase-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setPurchaseOpen(false)} aria-label="Cerrar">×</button>
            <span className="section-kicker">Compra protegida</span>
            <h2 id="purchase-title">Elige tus números</h2>
            {checkoutResult ? (
              <div className="checkout-success">
                <div className="success-mark">✓</div>
                <h3>¡Números reservados!</h3>
                <p>Pedido <strong>{checkoutResult.order.id.slice(0, 8).toUpperCase()}</strong>. Completa el pago para confirmar tus boletos.</p>
                <div className="result-numbers">{checkoutResult.numbers.map((number) => <span key={number}>{formatTicket(number)}</span>)}</div>
                <div className="payment-instructions"><strong>{checkoutResult.payment.name}</strong><p>{checkoutResult.payment.instructions}</p></div>
                {checkoutResult.payment.checkoutUrl && <a className="button button-gold buy-button" href={checkoutResult.payment.checkoutUrl} target="_blank" rel="noreferrer">Ir al pago seguro <span>→</span></a>}
                <a className="button button-ghost buy-button" href="/cuenta">Ver mis boletos</a>
              </div>
            ) : (
              <>
                <p>Los números reservados desaparecen de la lista para evitar compras duplicadas.</p>
                <div className="mode-tabs" role="tablist">
                  <button className={mode === "random" ? "active" : ""} onClick={() => { setMode("random"); setSelected([]); }}>Aleatorios</button>
                  <button className={mode === "manual" ? "active" : ""} onClick={() => setMode("manual")}>Elegir mis números</button>
                </div>
                <div className="package-control">
                  <div><span>Paquetes</span><small>{raffle.numbersPerPackage} números por paquete</small></div>
                  <div><button onClick={() => changePackages(packages - 1)}>−</button><strong>{packages}</strong><button onClick={() => changePackages(packages + 1)}>+</button></div>
                </div>
                {mode === "random" ? (
                  <div className="random-box"><span>✦</span><strong>{requiredNumbers} números disponibles</strong><p>Se asignarán de forma segura al confirmar el pedido.</p></div>
                ) : (
                  <>
                    <div className="selection-count"><span>Seleccionados</span><strong>{selected.length} / {requiredNumbers}</strong></div>
                    <div className="numbers-grid">
                      {availableNumbers.slice(0, 120).map((number) => (
                        <button key={number} className={selected.includes(number) ? "selected" : ""} onClick={() => toggleNumber(number)}>{formatTicket(number)}</button>
                      ))}
                    </div>
                  </>
                )}
                <div className="payment-choice"><span>Método de pago</span><div>{paymentMethods.map((item) => <button key={item.id} className={paymentMethodId === item.id ? "active" : ""} onClick={() => setPaymentMethodId(item.id)}><strong>{item.type === "card" ? "▣" : item.type === "transfer" ? "↗" : "$"} {item.name}</strong><small>{item.instructions}</small></button>)}</div></div>
                {checkoutError && <div className="checkout-error">{checkoutError}</div>}
                <div className="checkout-total"><span>Total</span><strong>${(packages * raffle.packagePrice).toFixed(2)}</strong></div>
                <button className="button button-gold buy-button" disabled={submitting} onClick={() => void completePurchase()}>{submitting ? "Reservando números..." : "Continuar y pagar"} <span>→</span></button>
              </>
            )}
          </section>
        </div>
      )}

      {accountOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setAccountOpen(false)}>
          <section className="modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setAccountOpen(false)} aria-label="Cerrar">×</button>
            <div className="account-mark">L<span>✦</span></div>
            <h2 id="account-title">Tu cuenta Letty</h2>
            <p>Ingresa de forma segura para comprar, consultar tus boletos y recibir confirmaciones.</p>
            <a className="button button-gold buy-button" href="/cuenta">Ingresar o crear cuenta <span>→</span></a>
            <small>Tu contraseña y los datos de tu tarjeta nunca se muestran al organizador.</small>
          </section>
        </div>
      )}
    </main>
  );
}
