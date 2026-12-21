// Fotos adicionais do produto (campo "fotos": lista de links)
window.fotosAbella = p => [p.imagem || p.image, ...Object.values(p.fotos || {})].filter(Boolean)
  .map(u => window.resolverImagemFirebase ? window.resolverImagemFirebase(u) : u)
  .map(u => String(u).replace(/["'<>]/g, c => encodeURIComponent(c).replace("'", '%27')));
window.fotoExtraCard = p => { const f = window.fotosAbella(p); return f.length > 1
  ? `<img class="foto-extra" src="${f[1]}" alt="" loading="lazy"><span class="foto-qtd">${f.length} fotos</span>` : ''; };
window.miniaturasAbella = p => { const f = window.fotosAbella(p); return f.length > 1
  ? `<div class="foto-thumbs">${f.map((u, i) => `<img src="${u}" alt="Foto ${i + 1}" onclick="document.getElementById('modalFoto').src=this.src">`).join('')}</div>` : ''; };
