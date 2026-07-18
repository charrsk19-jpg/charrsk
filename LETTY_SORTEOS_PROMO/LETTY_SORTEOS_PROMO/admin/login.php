<?php
require_once __DIR__ . '/../src/functions.php';
app_start_session();
$error = '';
if (is_logged_in()) {
    redirect('dashboard.php');
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $user = trim($_POST['user'] ?? '');
    $pass = $_POST['pass'] ?? '';
    if (hash_equals(ADMIN_USER, $user) && password_verify($pass, ADMIN_PASS_HASH)) {
        session_regenerate_id(true);
        $_SESSION['admin_logged'] = true;
        redirect('dashboard.php');
    }
    $error = 'Usuario o contraseña incorrectos.';
}
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Acceso admin</title><link rel="stylesheet" href="../assets/style.css">
</head>
<body class="admin-body">
  <form class="login-card" method="post">
    <div class="brand"><span class="brand-mark">★</span><span>LETTY ADMIN</span></div>
    <h1>Panel de control</h1>
    <p class="muted">Ingresa con usuario y contraseña para editar la página.</p>
    <?php if ($error): ?><div class="alert error"><?= h($error) ?></div><?php endif; ?>
    <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>">
    <div class="form-row"><label>Usuario</label><input class="input" name="user" required autocomplete="username"></div>
    <div class="form-row"><label>Contraseña</label><input class="input" type="password" name="pass" required autocomplete="current-password"></div>
    <button class="btn btn-primary" style="width:100%">Entrar</button>
    <p class="muted" style="font-size:13px">Por defecto: admin / admin123. Cambia la contraseña antes de publicar.</p>
    <a class="muted" href="../index.php">← Volver a la página</a>
  </form>
</body>
</html>
