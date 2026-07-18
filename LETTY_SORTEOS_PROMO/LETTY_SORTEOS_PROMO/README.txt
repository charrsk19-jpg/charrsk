LETTY SORTEOS PROMO
====================

Esta es una plantilla PHP administrable para una página de sorteo promocional.
No procesa pagos, no vende boletos automáticamente y no valida transacciones.
Úsala únicamente para sorteos permitidos por la ley local y campañas promocionales.

REQUISITOS
----------
- Hosting con PHP 8 o superior.
- Permisos de escritura en la carpeta /data.
- No necesita base de datos.

CÓMO USAR LOCALMENTE
--------------------
1. Descomprime la carpeta LETTY_SORTEOS_PROMO.
2. Abre una terminal dentro de la carpeta.
3. Ejecuta:
   php -S localhost:8000
4. Abre en el navegador:
   http://localhost:8000

PANEL DE CONTROL
----------------
URL:
/admin/login.php

Credenciales por defecto:
Usuario: admin
Contraseña: admin123

IMPORTANTE: Cambia la contraseña antes de subirlo a internet.
Para cambiarla:
1. Genera un hash nuevo con PHP:
   php -r "echo password_hash('TU_NUEVA_CLAVE', PASSWORD_DEFAULT), PHP_EOL;"
2. Abre config.php.
3. Reemplaza el valor de ADMIN_PASS_HASH con el hash nuevo.

QUÉ PUEDES EDITAR EN EL PANEL
-----------------------------
- Nombre de la marca.
- Título del sorteo.
- Descripción del premio.
- Fecha del sorteo.
- Imagen del premio por URL.
- Botón principal.
- Total de cupos o meta.
- Registros/reservas actuales.
- Términos y condiciones.
- Métodos de participación/compra informativos:
  WhatsApp, transferencia bancaria, tarjeta/enlace externo, PayPal/enlace externo, efectivo/local u otro.

REVISIÓN DEL ARCHIVO ORIGINAL SUBIDO
------------------------------------
El archivo PAGINA SORTEO.rar parece ser una copia estática de una página creada con HTTrack.
Se detectaron rastros de:
- WordPress.
- WooCommerce.
- Elementor / Elementor Pro.
- Plugin de raffle: raffle-play-woo.
- WhatsApp JoinChat.
- WooCommerce PayPal Payments.
- Íconos de tarjetas: Visa, Mastercard, Diners, Amex, Discover, JCB, Maestro, etc.

Conclusión: la copia trae archivos visuales y rastros de plugins, pero no trae un panel WordPress funcional ni un checkout real funcionando. Para cobrar o procesar pagos legalmente haría falta instalar y configurar WordPress/WooCommerce real en un hosting, con pasarela autorizada y permisos legales.

SEGURIDAD
---------
- Esta plantilla no guarda claves de bancos ni datos de tarjetas.
- El login usa password_hash/password_verify.
- El panel usa token CSRF básico.
- No subas comprobantes o documentos sensibles sin implementar más seguridad.
