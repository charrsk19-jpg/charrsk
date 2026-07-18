<?php
require_once __DIR__ . '/../src/functions.php';
require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('dashboard.php');
verify_csrf();
$settings = [
    'brand' => trim($_POST['brand'] ?? 'LETTY'),
    'title' => trim($_POST['title'] ?? ''),
    'subtitle' => trim($_POST['subtitle'] ?? ''),
    'prize' => trim($_POST['prize'] ?? ''),
    'description' => trim($_POST['description'] ?? ''),
    'draw_date' => trim($_POST['draw_date'] ?? ''),
    'hero_image' => trim($_POST['hero_image'] ?? ''),
    'cta_text' => trim($_POST['cta_text'] ?? 'Consultar'),
    'cta_url' => trim($_POST['cta_url'] ?? '#'),
    'goal' => (string)max(1, (int)($_POST['goal'] ?? 1)),
    'reserved' => (string)max(0, (int)($_POST['reserved'] ?? 0)),
    'terms' => trim($_POST['terms'] ?? '')
];
if ($settings['draw_date'] === '') {
    $settings['draw_date'] = date('Y-m-d', strtotime('+30 days'));
}
write_json('settings.json', $settings);
redirect('dashboard.php?msg=' . urlencode('Contenido guardado correctamente.'));
