// ======================================================================
// js/services/descontoService.js
// Abella Joias - DescontoService v8.2 (Edição Exclusiva e Estática)
// Autoridade Suprema Exclusiva sobre: Cálculos de Ofertas, PIX e Categorias
// Arquitetura Homologada PMA V8 - Arquivo Completo e Selado
// ======================================================================

(function () {
    'use strict';

    // ==========================================================
    // Métodos Auxiliares Internos (Isolados no Escopo)
    // ==========================================================

    function safeNumber(valor, fallback = 0) {
        if (valor === null || valor === undefined) {
            return fallback;
        }

        if (typeof valor === 'number') {
            return Number.isFinite(valor) ? valor : fallback;
        }

        // Saneamento robusto focado em Moeda BR (Ex: "R$ 1.250,50" -> 1250.50)
        let str = String(valor).trim();
        
        // Se contiver pontos e vírgulas, remove os pontos de milhar e converte a vírgula em ponto
        if (str.includes(',') && str.includes('.')) {
            str = str.replace(/\./g, '');
        }
        str = str.replace(',', '.');
        
        // Remove qualquer caractere que não seja número, ponto ou sinal de menos
        const numero = parseFloat(str.replace(/[^\d.-]/g, ''));

        return Number.isFinite(numero) ? numero : fallback;
    }

    function round(valor) {
        return Math.round((valor + Number.EPSILON) * 100) / 100;
    }

    // Mesma normalização usada pelo painel de ofertas ao gravar a chave da campanha.
    function chave(valor) {
        return String(valor || '').trim().toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '-');
    }

    function dataExpirada(validoAte) {
        if (!validoAte) return false;
        const limite = new Date(String(validoAte).slice(0, 10) + 'T23:59:59');
        return Number.isFinite(limite.getTime()) && Date.now() > limite.getTime();
    }

    // O cache do ConfigService é preenchido por ConfigService.getSettings().
    function obterConfig() {
        const cs = window.ConfigService;
        if (!cs) return null;
        return cs._cache || (typeof cs.getCachedSettings === 'function' ? cs.getCachedSettings() : null);
    }

    // ==========================================================
    // Definição do Serviço da API Pública
    // ==========================================================

    const descontoService = {

        /**
         * Resolve o percentual de desconto aplicável a um produto com base na sua categoria
         * cruzando os dados em tempo real com o ConfigService corporativo da Abella Joias.
         * Respeita a validade (validoAte) das campanhas: antes só o painel de ofertas
         * desligava campanhas vencidas, e só quando alguém o abria.
         */
        obterPercentualPromocao: function (produto) {
            if (!produto || typeof produto !== 'object') return 0;

            try {
                const config = obterConfig();
                if (!config || !config.descontos) return 0;

                const categoriaProd = chave(produto.category || produto.categoria || produto.categoriaId);
                const subcategoriaProd = chave(produto.subcategory || produto.subcategoria || produto.subcategoriaId);
                const regras = config.descontos.regrasCategoria || {};

                const regraValida = (r) => r && r.ativo && !dataExpirada(r.validoAte);
                const percentual = (r) => Math.min(100, Math.max(0, safeNumber(r.porcentagem)));
                const achar = (k) => {
                    if (!k) return null;
                    if (regras[k]) return regras[k];
                    const par = Object.entries(regras).find(([rk]) => chave(rk) === k);
                    return par ? par[1] : null;
                };

                // 1º Lugar: categoria + subcategoria (chave composta "categoria__subcategoria")
                if (subcategoriaProd) {
                    const r = achar(`${categoriaProd}__${subcategoriaProd}`);
                    if (regraValida(r)) return percentual(r);
                }

                // 2º Lugar: só categoria (vale mesmo com o desconto global desligado)
                const rCat = achar(categoriaProd);
                if (regraValida(rCat)) return percentual(rCat);

                // 3º Lugar: desconto global, só se ativo e dentro da validade
                if (config.descontos.ativo && !dataExpirada(config.descontos.validoAte)) {
                    return Math.min(100, Math.max(0, safeNumber(config.descontos.porcentagem)));
                }

                return 0;
            } catch (error) {
                console.error('[PMA V8] [descontoService] Erro ao obter regras do ConfigService:', error);
                return 0;
            }
        },

        /**
         * Faixas de desconto por valor realmente em vigor (ativas), da menor para a maior.
         */
        listarFaixasValor: function () {
            try {
                const config = obterConfig();
                const bruto = config && config.descontos && config.descontos.faixasValor;
                const lista = Array.isArray(bruto) ? bruto : (bruto && typeof bruto === 'object' ? Object.values(bruto) : []);
                return lista
                    .filter(f => f && f.ativo !== false && safeNumber(f.valorMinimo) > 0 && safeNumber(f.percentual) > 0)
                    .map(f => ({ ...f, valorMinimo: safeNumber(f.valorMinimo), percentual: safeNumber(f.percentual) }))
                    .sort((a, b) => a.valorMinimo - b.valorMinimo);
            } catch (error) {
                console.error('[PMA V8] [descontoService] Erro ao listar faixas:', error);
                return [];
            }
        },

        /**
         * Retorna a melhor faixa de desconto automático por valor de compra que um
         * subtotal atinge (a de maior valor mínimo entre as que o subtotal cobre).
         * Não soma faixas — é sempre uma só, a mais vantajosa que a compra alcançar.
         */
        obterMelhorFaixaValor: function (subtotal) {
            const elegiveis = this.listarFaixasValor().filter(f => safeNumber(subtotal) >= f.valorMinimo);
            return elegiveis.length ? elegiveis[elegiveis.length - 1] : null;
        },

        /**
         * Progresso até a próxima faixa. Antes esta função não existia, então o
         * aviso "faltam R$ X para ganhar Y%" nunca aparecia no carrinho/checkout.
         */
        obterProgressoFaixaValor: function (subtotal) {
            const faixas = this.listarFaixasValor();
            if (!faixas.length) return { temFaixas: false, mensagem: '' };

            const atual = safeNumber(subtotal);
            const faixaAtual = this.obterMelhorFaixaValor(atual);
            const proxima = faixas.find(f => f.valorMinimo > atual) || null;
            const moeda = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

            let mensagem = '';
            if (proxima) {
                const faltam = round(proxima.valorMinimo - atual);
                mensagem = `Faltam <strong>${moeda(faltam)}</strong> para ganhar <strong>${proxima.percentual}% de desconto</strong> (compras acima de ${moeda(proxima.valorMinimo)}).`;
            } else if (faixaAtual) {
                mensagem = `🎉 Você alcançou a maior faixa: <strong>${faixaAtual.percentual}% de desconto</strong>.`;
            }

            return { temFaixas: true, faixaAtual, proximaFaixa: proxima, mensagem };
        },

        /**
         * Calcula o preço final de um produto aplicando o desconto de categoria/campanha global se houver.
         */
        calcularPrecoComDesconto: function (produto) {
            if (!produto || typeof produto !== 'object') {
                return 0;
            }

            const precoOriginal = safeNumber(produto.price ?? produto.precoFinal ?? produto.preco ?? produto.valor);
            const percentualPromo = this.obterPercentualPromocao(produto);

            if (percentualPromo > 0) {
                return round(precoOriginal * (1 - percentualPromo / 100));
            }

            return precoOriginal;
        },

        /**
         * Retorna um objeto contendo o subtotal, valor deduzido e total final com PIX
         */
        obterResumoPix: function (subtotal, percentual = 0) {
            const total = safeNumber(subtotal);
            const desconto = this.calcularDescontoPix(total, percentual);

            return {
                subtotal: total,
                desconto,
                totalPix: round(total - desconto)
            };
        },

        /**
         * Calcula o valor absoluto do desconto aplicado via PIX
         */
        calcularDescontoPix: function (subtotal, porcentagem = 0) {
            const total = safeNumber(subtotal);
            const taxa = Math.min(100, Math.max(0, safeNumber(porcentagem)));

            return round(total * (taxa / 100));
        },

        /**
         * Calcula o valor líquido final após a aplicação do desconto PIX
         */
        calcularTotalPix: function (subtotal, porcentagem = 0) {
            const total = safeNumber(subtotal);
            const desconto = this.calcularDescontoPix(total, porcentagem);

            return Math.max(0, round(total - desconto));
        },

        /**
         * Calcula a diferença exata em reais entre o preço de tabela/antigo e o preço de venda atual
         */
        calcularEconomia: function (precoAtual, precoAnterior) {
            const atual = safeNumber(precoAtual);
            const antigo = safeNumber(precoAnterior);

            if (antigo <= 0 || atual >= antigo) {
                return 0;
            }

            return round(antigo - atual);
        },

        /**
         * Retorna a porcentagem inteira de desconto obtida entre dois preços
         */
        calcularPercentualDesconto: function (precoAtual, precoAnterior) {
            const atual = safeNumber(precoAtual);
            const antigo = safeNumber(precoAnterior);

            if (antigo <= 0 || atual >= antigo) {
                return 0;
            }

            return Math.round(((antigo - atual) / antigo) * 100);
        },

        /**
         * Gera a string descritiva da etiqueta de oferta (ex: "-15% OFF") priorizando descontos de painel
         */
        obterEtiquetaOferta: function (produto) {
            if (!produto || typeof produto !== 'object') {
                return null;
            }

            const precoOriginal = safeNumber(produto.price ?? produto.precoFinal ?? produto.preco ?? produto.valor);
            const percentualPromo = this.obterPercentualPromocao(produto);

            // Se houver desconto ativo via painel administrativo por categoria/global
            if (percentualPromo >= 1) {
                return `-${percentualPromo}% OFF`;
            }

            // Fallback: Verifica se o produto veio com "oldPrice" fixo direto do banco de dados
            const precoAnterior = safeNumber(produto.oldPrice ?? produto.precoAntigo ?? produto.precoOriginal);

            if (precoAnterior <= 0 || precoOriginal >= precoAnterior) {
                return null;
            }

            const percentualDePara = this.calcularPercentualDesconto(precoOriginal, precoAnterior);
            return percentualDePara >= 1 ? `-${percentualDePara}% OFF` : null;
        },

        /**
         * Valida se um determinado produto possui regras de desconto ou ofertas ativas
         */
        produtoEmOferta: function (produto) {
            if (!produto || typeof produto !== 'object') {
                return false;
            }

            if (this.obterPercentualPromocao(produto) > 0) {
                return true;
            }

            const precoAtual = safeNumber(produto.price ?? produto.precoFinal ?? produto.preco ?? produto.valor);
            const precoAnterior = safeNumber(produto.oldPrice ?? produto.precoAntigo ?? produto.precoOriginal);

            return (precoAnterior > 0 && precoAtual < precoAnterior);
        },

        /**
         * Formata uma string elegante exibindo o valor poupado em reais (R$)
         */
        formatarEconomia: function (precoAtual, precoAnterior) {
            const economia = this.calcularEconomia(precoAtual, precoAnterior);
            return economia > 0 ? `Economize R$ ${economia.toFixed(2).replace('.', ',')}` : null;
        }
    };

    // Imutabilidade de Runtime total sob o escopo PMA V8 para Abella Joias
    Object.defineProperty(window, 'descontoService', {
        value: Object.freeze(descontoService),
        writable: false,
        configurable: false
    });

    console.info('[PMA V8] 🏷️ DescontoService v8.2 integrado de forma síncrona com o painel Abella Joias.');

})();
