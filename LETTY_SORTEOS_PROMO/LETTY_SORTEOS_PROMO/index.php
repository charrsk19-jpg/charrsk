<?php
require_once __DIR__ . '/src/functions.php';
$settings = get_settings();
$methods = active_methods();
$goal = max(1, (int)($settings['goal'] ?? 1000));
$reserved = max(0, min($goal, (int)($settings['reserved'] ?? 0)));
$percent = (int)round(($reserved / $goal) * 100);
$heroImg = trim($settings['hero_image'] ?? '');
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= h($settings['title']) ?> | <?= h($settings['brand']) ?></title>
  <meta name="description" content="<?= h($settings['subtitle']) ?>">
  <link rel="stylesheet" href="assets/style.css">
</head>
<body data-draw-date="<?= h($settings['draw_date']) ?>">
<header class="topbar">
  <div class="container nav">
    <a class="brand" href="index.php"><span class="brand-mark">★</span><span><?= h($settings['brand']) ?></span></a>
    <div class="nav-links">
      <a href="#metodos">Métodos</a>
      <a href="#pasos">Cómo participar</a>
      <a href="#terminos">Términos</a>
      <a class="btn btn-outline" href="admin/login.php">Admin</a>
    </div>
  </div>
</header>

<main>
  <section class="container hero">
    <div>
      <span class="eyebrow">SORTEO PROMOCIONAL</span>
      <h1><?= h($settings['title']) ?></h1>
      <p><?= h($settings['subtitle']) ?></p>
      <p><?= h($settings['description']) ?></p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="<?= h($settings['cta_url']) ?>" target="_blank" rel="noopener"><?= h($settings['cta_text']) ?></a>
        <a class="btn btn-outline" href="#metodos">Ver métodos</a>
      </div>
    </div>
    <div class="hero-card">
      <div class="prize-box <?= $heroImg ? 'has-img' : '' ?>">
        <?php if ($heroImg): ?><img src="<?= h($heroImg) ?>" alt="Imagen del premio"><?php endif; ?>
        <div class="prize-content">
          <span class="badge">Premio principal</span>
          <h2><?= h($settings['prize']) ?></h2>
          <p id="countdown" style="font-weight:900;font-size:22px;margin:0"></p>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><strong><?= h($settings['draw_date']) ?></strong><span>Fecha del sorteo</span></div>
        <div class="stat"><strong><?= $reserved ?></strong><span>Registros/reservas</span></div>
        <div class="stat"><strong><?= $percent ?>%</strong><span>Avance</span></div>
      </div>
      <div style="margin-top:14px" class="progress-wrap"><div class="progress" style="width:<?= $percent ?>%"></div></div>
    </div>
  </section>

  <section class="container section" id="metodos">
    <h2>Métodos de participación / compra</h2>
    <div class="grid">
      <?php foreach ($methods as $method): ?>
        <article class="card">
          <div class="icon"><?= method_icon($method['type'] ?? '') ?></div>
          <h3><?= h($method['name'] ?? '') ?></h3>
          <p><?= nl2br(h($method['details'] ?? '')) ?></p>
          <?php if (!empty($method['link'])): ?>
            <a class="btn btn-primary" target="_blank" rel="noopener" href="<?= h($method['link']) ?>">Abrir método</a>
          <?php endif; ?>
        </article>
      <?php endforeach; ?>
      <?php if (!$methods): ?>
        <article class="card"><h3>Sin métodos activos</h3><p>Activa o agrega métodos desde el panel de control.</p></article>
      <?php endif; ?>
    </div>
  </section>

  <section class="container section" id="pasos">
    <h2>Cómo participar</h2>
    <div class="grid steps">
      <article class="card step"><h3>Lee las condiciones</h3><p>Revisa fecha, premio, restricciones y datos oficiales antes de participar.</p></article>
      <article class="card step"><h3>Usa un canal oficial</h3><p>Comunícate únicamente por los métodos publicados en esta página.</p></article>
      <article class="card step"><h3>Guarda tu comprobante</h3><p>Conserva la confirmación o mensaje de registro que te envíe el organizador.</p></article>
    </div>
  </section>

  <section class="container section" id="terminos">
    <h2>Términos importantes</h2>
    <div class="card">
      <p><?= nl2br(h($settings['terms'])) ?></p>
      <small>Esta plantilla no procesa pagos, no valida transacciones y no genera boletos automáticamente. Verifique permisos, impuestos y normativa local antes de operar cualquier sorteo.</small>
    </div>
  </section>
</main>

<footer class="footer">
  <div class="container">© <?= date('Y') ?> <?= h($settings['brand']) ?> · Sitio administrable.</div>
</footer>
<script src="assets/app.js"></script>
</body>
</html>
