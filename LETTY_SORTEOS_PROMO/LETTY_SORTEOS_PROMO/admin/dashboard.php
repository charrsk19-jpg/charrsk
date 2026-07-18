<?php
require_once __DIR__ . '/../src/functions.php';
require_login();
$settings = get_settings();
$methods = get_methods();
$msg = $_GET['msg'] ?? '';
$editId = $_GET['edit'] ?? '';
$editMethod = null;
foreach ($methods as $m) {
    if (($m['id'] ?? '') === $editId) $editMethod = $m;
}
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dashboard | LETTY</title><link rel="stylesheet" href="../assets/style.css">
</head>
<body>
<div class="admin-layout">
  <aside class="sidebar">
    <div class="brand"><span class="brand-mark">★</span><span>LETTY</span></div>
    <nav>
      <a class="active" href="dashboard.php">Panel</a>
      <a href="../index.php" target="_blank">Ver página</a>
      <a href="logout.php">Cerrar sesión</a>
    </nav>
    <p class="muted" style="margin-top:24px;font-size:13px">Plantilla segura: no procesa pagos automáticamente.</p>
  </aside>
  <main class="main">
    <div class="admin-head">
      <div><h1>Panel de control</h1><p class="muted">Edita contenido principal y métodos de participación / compra.</p></div>
      <a class="btn btn-primary" href="../index.php" target="_blank">Ver sitio</a>
    </div>
    <?php if ($msg): ?><div class="alert"><?= h($msg) ?></div><?php endif; ?>

    <section class="admin-grid">
      <div class="card">
        <h2>Contenido del sorteo</h2>
        <form action="save_settings.php" method="post">
          <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>">
          <div class="form-row"><label>Marca</label><input class="input" name="brand" value="<?= h($settings['brand']) ?>"></div>
          <div class="form-row"><label>Título principal</label><input class="input" name="title" value="<?= h($settings['title']) ?>"></div>
          <div class="form-row"><label>Subtítulo</label><textarea name="subtitle"><?= h($settings['subtitle']) ?></textarea></div>
          <div class="form-row"><label>Premio</label><input class="input" name="prize" value="<?= h($settings['prize']) ?>"></div>
          <div class="form-row"><label>Descripción</label><textarea name="description"><?= h($settings['description']) ?></textarea></div>
          <div class="form-row"><label>Fecha del sorteo</label><input class="input" type="date" name="draw_date" value="<?= h($settings['draw_date']) ?>"></div>
          <div class="form-row"><label>Imagen del premio URL opcional</label><input class="input" name="hero_image" value="<?= h($settings['hero_image']) ?>" placeholder="https://...jpg"></div>
          <div class="form-row"><label>Botón principal texto</label><input class="input" name="cta_text" value="<?= h($settings['cta_text']) ?>"></div>
          <div class="form-row"><label>Botón principal enlace</label><input class="input" name="cta_url" value="<?= h($settings['cta_url']) ?>"></div>
          <div class="form-row"><label>Total objetivo / cupos</label><input class="input" type="number" min="1" name="goal" value="<?= h($settings['goal']) ?>"></div>
          <div class="form-row"><label>Registros o reservas actuales</label><input class="input" type="number" min="0" name="reserved" value="<?= h($settings['reserved']) ?>"></div>
          <div class="form-row"><label>Términos</label><textarea name="terms"><?= h($settings['terms']) ?></textarea></div>
          <button class="btn btn-success">Guardar contenido</button>
        </form>
      </div>

      <div class="card">
        <h2><?= $editMethod ? 'Editar método' : 'Agregar método' ?></h2>
        <form action="save_method.php" method="post">
          <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>">
          <input type="hidden" name="id" value="<?= h($editMethod['id'] ?? '') ?>">
          <div class="form-row"><label>Nombre</label><input class="input" name="name" required value="<?= h($editMethod['name'] ?? '') ?>" placeholder="Ej: Transferencia Banco Pichincha"></div>
          <div class="form-row"><label>Tipo</label>
            <select name="type">
              <?php foreach(['whatsapp'=>'WhatsApp','transferencia'=>'Transferencia bancaria','tarjeta'=>'Tarjeta / pasarela externa','paypal'=>'PayPal / enlace externo','efectivo'=>'Efectivo / local','otro'=>'Otro'] as $k=>$v): ?>
                <option value="<?= h($k) ?>" <?= (($editMethod['type'] ?? '')===$k?'selected':'') ?>><?= h($v) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div class="form-row"><label>Detalles / instrucciones</label><textarea name="details" required placeholder="Datos que verá el visitante"><?= h($editMethod['details'] ?? '') ?></textarea></div>
          <div class="form-row"><label>Link opcional</label><input class="input" name="link" value="<?= h($editMethod['link'] ?? '') ?>" placeholder="https://wa.me/... o link externo"></div>
          <div class="form-row"><label><input type="checkbox" name="active" value="1" <?= (!isset($editMethod) || !empty($editMethod['active']))?'checked':'' ?>> Método activo</label></div>
          <button class="btn btn-primary"><?= $editMethod ? 'Actualizar método' : 'Agregar método' ?></button>
          <?php if ($editMethod): ?><a class="btn btn-outline" href="dashboard.php">Cancelar</a><?php endif; ?>
        </form>
      </div>
    </section>

    <section class="card" style="margin-top:18px">
      <h2>Métodos configurados</h2>
      <table class="table">
        <thead><tr><th>Estado</th><th>Método</th><th>Detalles</th><th>Acciones</th></tr></thead>
        <tbody>
        <?php foreach ($methods as $m): ?>
          <tr>
            <td><span class="pill"><?= !empty($m['active']) ? 'Activo' : 'Oculto' ?></span></td>
            <td><?= method_icon($m['type'] ?? '') ?> <strong><?= h($m['name'] ?? '') ?></strong><br><small class="muted"><?= h($m['type'] ?? '') ?></small></td>
            <td><?= nl2br(h($m['details'] ?? '')) ?><?php if(!empty($m['link'])): ?><br><small class="muted"><?= h($m['link']) ?></small><?php endif; ?></td>
            <td class="actions">
              <a class="btn btn-outline" href="dashboard.php?edit=<?= urlencode($m['id'] ?? '') ?>">Editar</a>
              <form action="delete_method.php" method="post" onsubmit="return confirm('¿Eliminar este método?')">
                <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>">
                <input type="hidden" name="id" value="<?= h($m['id'] ?? '') ?>">
                <button class="btn btn-danger">Eliminar</button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </section>
  </main>
</div>
</body>
</html>
