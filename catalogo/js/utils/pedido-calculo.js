// ======================================================================
// js/utils/pedido-calculo.js
// Abella Joias — cálculo ÚNICO do resumo financeiro de um pedido gravado.
// Usado pelo romaneio (modulo/impressao-pedido.html) e pelo painel
// (modulo/pedidos.html), para que ambos fechem exatamente com o checkout.
//
// Convenção dos itens gravados pelo checkout:
//   item.precoOriginal = preço de tabela        (antes de ofertas)
//   item.precoFinal    = preço unitário vendido  (JÁ com oferta de categoria)
// Portanto "Σ precoFinal × qtd" é o subtotal COM ofertas. Subtrair
// p.descontoOfertas desse valor de novo (como era feito) descontava a oferta
// duas vezes e o total do romaneio saía menor que o do checkout.
// ======================================================================
(function (root) {
    'use strict';

    const n = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };
    const r2 = (v) => Math.round((n(v) + Number.EPSILON) * 100) / 100;

    function listaItens(p) {
        let itens = (p && (p.itens || p.produtos)) || [];
        if (itens && typeof itens === 'object' && !Array.isArray(itens)) itens = Object.values(itens);
        return Array.isArray(itens) ? itens : [];
    }

    function resumo(p, itensOpcional) {
        p = p || {};
        const itens = Array.isArray(itensOpcional) ? itensOpcional : listaItens(p);

        let subtotal = 0, bruto = 0, pecas = 0, peso = 0;
        itens.forEach(it => {
            const unit = n(it.precoFinal || it.price || it.preco);
            const orig = n(it.precoOriginal);
            const qtd = parseInt(it.quantidade || 1, 10) || 1;
            subtotal += unit * qtd;
            bruto += (orig > unit ? orig : unit) * qtd;
            pecas += qtd;
            peso += n(it.peso || it.weight) * qtd;
        });
        subtotal = r2(subtotal);
        bruto = r2(bruto);

        const descontoOfertas = Math.max(0, r2(bruto - subtotal));

        // Faixa por valor: se o pedido guardou o percentual, acompanha edição de itens
        const pctFaixa = n(p.percentualDescontoFaixa || (p.descontoFaixa && p.descontoFaixa.percentual));
        const descontoFaixa = pctFaixa > 0
            ? r2(subtotal * pctFaixa / 100)
            : r2(n(p.descontoFaixaValor || (p.descontoFaixa && p.descontoFaixa.desconto)));

        const descontoCupom = Math.min(subtotal, r2(n(p.descontoCupom)));
        const descontoPeso = r2(n(p.descontoPeso));

        // PIX/modalidade: percentual recalcula sobre o subtotal; senão usa o valor gravado.
        const pctPix = n(p.percentualDescontoPix || p.percentualDesconto);
        const gravado = (p.desconto !== undefined && p.desconto !== null && p.desconto !== '') ? p.desconto : p.descontoPix;
        const descontoPix = pctPix > 0 ? r2(subtotal * pctPix / 100) : r2(n(gravado));

        const frete = r2(n(p.frete));
        const total = Math.max(0, r2(subtotal - descontoFaixa - descontoCupom - descontoPeso - descontoPix + frete));

        return {
            itens, totalPecas: pecas, pesoTotal: peso,
            subtotalBruto: bruto, subtotal, descontoOfertas,
            descontoFaixa, percentualFaixa: pctFaixa,
            descontoCupom, descontoPeso,
            descontoPix, percentualPix: pctPix,
            frete, total
        };
    }

    // Escapa texto para uso em innerHTML (nomes de produto/variação/cliente vêm do banco)
    function esc(v) {
        return String(v === null || v === undefined ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    const api = { resumo, listaItens, esc, r2 };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.PedidoCalculo = api;
})(typeof window !== 'undefined' ? window : null);
