# Abella Joias — sistema unificado

- `index.html` + `js/home.js`: nova home (visual Luary, dados de `abella/*`)
- `institucional.html`: antigo abellajoias.com.br
- `catalogo/`: catálogo, carrinho, checkout e painel (`catalogo/modulo/`)

## Antes de publicar
1. Teste em um endereço provisório e adicione-o em Firebase → Authentication → Domínios autorizados.
2. Faça um pedido de teste completo (ele grava na base real).
3. As tags canonical/SEO do catálogo ainda apontam para catalogo.abellajoias.com.br. Ajuste só quando mudar o domínio, com redirecionamento 301.
4. Sitemap de produtos, Merchant Feed e a automação do GitHub não foram incluídos. Mantenha o repositório antigo.
5. O carrinho fica no navegador por domínio: quem tiver itens no subdomínio não os verá no novo endereço.
