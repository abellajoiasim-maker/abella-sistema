(() => {
  const rapida = new URLSearchParams(location.search).get('modo') === 'rapida';
  const atual = rapida ? 'rapida' : /(index|subcategorias|produtos)\.html$|\/$/.test(location.pathname) ? 'completa' : '';
  document.querySelector(`.aurora-header [data-modo="${atual}"]`)?.setAttribute('aria-current', 'page');
  const marca = document.querySelector('.aurora-header .brand');
  if (marca) marca.onclick = () => { location.href = '../'; };
})();
