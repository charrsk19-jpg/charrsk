<?php
require_once __DIR__ . '/../config.php';

function app_start_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_name(SESSION_NAME);
        session_start();
    }
}

function h(?string $value): string {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

function data_path(string $file): string {
    $safe = basename($file);
    return DATA_DIR . '/' . $safe;
}

function read_json(string $file, $default = []) {
    $path = data_path($file);
    if (!file_exists($path)) {
        return $default;
    }
    $raw = file_get_contents($path);
    $json = json_decode($raw, true);
    return is_array($json) ? $json : $default;
}

function write_json(string $file, $data): bool {
    if (!is_dir(DATA_DIR)) {
        mkdir(DATA_DIR, 0755, true);
    }
    $path = data_path($file);
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    return file_put_contents($path, $json, LOCK_EX) !== false;
}

function is_logged_in(): bool {
    app_start_session();
    return !empty($_SESSION['admin_logged']) && $_SESSION['admin_logged'] === true;
}

function require_login(): void {
    if (!is_logged_in()) {
        header('Location: login.php');
        exit;
    }
}

function csrf_token(): string {
    app_start_session();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function verify_csrf(): void {
    app_start_session();
    $token = $_POST['csrf'] ?? '';
    if (!hash_equals($_SESSION['csrf'] ?? '', $token)) {
        http_response_code(403);
        exit('Solicitud no válida. Vuelva a intentarlo.');
    }
}

function redirect(string $url): void {
    header('Location: ' . $url);
    exit;
}

function default_settings(): array {
    return [
        'brand' => 'LETTY',
        'title' => 'Sorteo promocional especial',
        'subtitle' => 'Participa de forma segura siguiendo las instrucciones oficiales.',
        'prize' => 'Premio principal editable',
        'description' => 'Configura aquí la descripción del premio, fecha, términos y métodos de participación desde el panel de control.',
        'draw_date' => date('Y-m-d', strtotime('+30 days')),
        'whatsapp' => '593999999999',
        'cta_text' => 'Consultar por WhatsApp',
        'cta_url' => 'https://wa.me/593999999999',
        'hero_image' => '',
        'terms' => 'Promoción sujeta a términos y condiciones. Verifique la normativa local antes de publicar un sorteo. Esta web no procesa pagos automáticamente.',
        'goal' => '1000',
        'reserved' => '320'
    ];
}

function default_methods(): array {
    return [
        [
            'id' => 'm_' . bin2hex(random_bytes(4)),
            'name' => 'WhatsApp oficial',
            'type' => 'whatsapp',
            'details' => 'Escríbenos para recibir instrucciones de participación.',
            'link' => 'https://wa.me/593999999999',
            'active' => true
        ],
        [
            'id' => 'm_' . bin2hex(random_bytes(4)),
            'name' => 'Transferencia bancaria',
            'type' => 'transferencia',
            'details' => 'Banco / cuenta / titular: edítalo desde el panel.',
            'link' => '',
            'active' => true
        ]
    ];
}

function get_settings(): array {
    return array_merge(default_settings(), read_json('settings.json', []));
}

function get_methods(): array {
    $methods = read_json('methods.json', []);
    if (!$methods) {
        $methods = default_methods();
        write_json('methods.json', $methods);
    }
    return $methods;
}

function active_methods(): array {
    return array_values(array_filter(get_methods(), fn($m) => !empty($m['active'])));
}

function method_icon(string $type): string {
    return match ($type) {
        'transferencia' => '🏦',
        'tarjeta' => '💳',
        'paypal' => '🅿️',
        'efectivo' => '💵',
        'whatsapp' => '🟢',
        default => '✅',
    };
}
