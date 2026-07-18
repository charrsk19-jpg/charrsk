<?php
// LETTY Sorteos Promo - Configuración básica
// Credenciales por defecto: admin / admin123
// Cambia esta contraseña antes de subir a hosting.

define('APP_NAME', 'LETTY Sorteos Promo');
define('ADMIN_USER', 'admin');
define('ADMIN_PASS_HASH', '$2y$12$HZ7nzqWxCrJNz6f9kxLbQOnPVZrCdoJV/b1Z/k6LRQ3oIjbkF3Fva');
define('SESSION_NAME', 'letty_sorteos_admin');
define('DATA_DIR', __DIR__ . '/data');

// Por seguridad, esta plantilla no procesa pagos ni vende boletos automáticamente.
// Use el sitio únicamente para sorteos promocionales o campañas permitidas por la ley local.
