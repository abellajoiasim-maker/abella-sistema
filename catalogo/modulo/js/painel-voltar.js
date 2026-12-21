if (!/\/(index|login)\.html$|\/modulo\/$/.test(location.pathname)) {
  const a = document.createElement('a');
  a.href = 'index.html'; a.textContent = '☰ Painel';
  a.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;background:#caa85c;color:#000;font:700 12px system-ui;padding:10px 16px;border-radius:30px;text-decoration:none;box-shadow:0 4px 14px #0008';
  a.className = 'no-print'; document.body.append(a);
  document.head.insertAdjacentHTML('beforeend', '<style>@media print{.no-print{display:none!important}}</style>');
}
