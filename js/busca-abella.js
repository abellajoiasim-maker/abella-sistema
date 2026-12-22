// Busca única do site: acha por parte do nome, parte da referência (SKU), descrição, categoria, medidas etc.
(() => {
  const normalizar = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  const PULAR = /img|imagem|image|foto|url|link|thumb|banner|^id$|criado|atualizado|created|updated|timestamp/i;
  function coletar(v, saida, prof) {
    if (v == null || prof > 3) return;
    if (typeof v === 'string' || typeof v === 'number') { saida.push(String(v)); return; }
    if (Array.isArray(v)) { v.forEach(x => coletar(x, saida, prof + 1)); return; }
    if (typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (!PULAR.test(k)) { if (prof > 0 && isNaN(k)) saida.push(k); coletar(x, saida, prof + 1); } });
  }
  // Monta o texto pesquisável de um produto. "extras" = nomes de categoria/subcategoria etc.
  function indexar(produto, extras) {
    const partes = [];
    coletar(produto, partes, 0);
    (extras || []).forEach(e => e && partes.push(e));
    const texto = normalizar(partes.join(' '));
    return texto + ' ' + texto.replace(/ /g, ''); // o 2º pedaço permite achar "ab123" em "AB-123"
  }
  function casa(indice, termo) {
    const tokens = normalizar(termo).split(' ').filter(Boolean);
    const alvo = String(indice || '');
    return tokens.every(t => alvo.includes(t));
  }
  const cache = new WeakMap();
  // Versão com cache: o texto de cada produto é montado uma vez só (listas grandes continuam rápidas)
  function casaProduto(produto, termo, extras) {
    if (!produto || typeof produto !== 'object') return false;
    if (!cache.has(produto)) cache.set(produto, indexar(produto, extras));
    return casa(cache.get(produto), termo);
  }
  window.AbellaBusca = { normalizar, indexar, casa, casaProduto };
})();
