<?php
require_once __DIR__ . '/../src/functions.php';
require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('dashboard.php');
verify_csrf();
$id = trim($_POST['id'] ?? '');
$methods = array_values(array_filter(get_methods(), fn($m) => ($m['id'] ?? '') !== $id));
write_json('methods.json', $methods);
redirect('dashboard.php?msg=' . urlencode('Método eliminado.'));
