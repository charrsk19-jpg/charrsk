<?php
require_once __DIR__ . '/../src/functions.php';
require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('dashboard.php');
verify_csrf();
$methods = get_methods();
$id = trim($_POST['id'] ?? '');
$method = [
    'id' => $id ?: ('m_' . bin2hex(random_bytes(6))),
    'name' => trim($_POST['name'] ?? ''),
    'type' => trim($_POST['type'] ?? 'otro'),
    'details' => trim($_POST['details'] ?? ''),
    'link' => trim($_POST['link'] ?? ''),
    'active' => !empty($_POST['active'])
];
if ($method['name'] === '' || $method['details'] === '') {
    redirect('dashboard.php?msg=' . urlencode('Debe completar nombre y detalles del método.'));
}
$found = false;
foreach ($methods as $i => $m) {
    if (($m['id'] ?? '') === $method['id']) {
        $methods[$i] = $method;
        $found = true;
        break;
    }
}
if (!$found) $methods[] = $method;
write_json('methods.json', $methods);
redirect('dashboard.php?msg=' . urlencode($found ? 'Método actualizado.' : 'Método agregado.'));
