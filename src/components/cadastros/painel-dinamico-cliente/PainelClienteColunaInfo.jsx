import React from "react";
import {
  MapPin,
  Phone,
  Mail,
  DollarSign,
  TrendingUp,
  MessageCircle,
} from "lucide-react";

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value) || 0);
}

function formatDateSP(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export default function PainelClienteColunaInfo({ cliente = {}, totalEmAberto = 0 }) {
  const abcClass =
    cliente.classificacao_abc === "A"
      ? "bg-green-600 text-white"
      : cliente.classificacao_abc === "B"
      ? "bg-blue-600 text-white"
      : "bg-slate-600 text-white";

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="px-4 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-slate-700">Informações Gerais</h3>
        </div>
        <div className="px-4 pb-4 space-y-3">
          {cliente.vendedor_responsavel && (
            <div>
              <p className="text-xs text-slate-500">Vendedor Responsável</p>
              <p className="font-medium text-sm text-slate-800">
                {cliente.vendedor_responsavel}
              </p>
            </div>
          )}

          {cliente.regiao_atendimento && (
            <div>
              <p className="text-xs text-slate-500">Região</p>
              <span className="inline-block rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700">
                {cliente.regiao_atendimento}
              </span>
            </div>
          )}

          {cliente.endereco_principal?.cidade && (
            <div>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                Endereço Principal
              </p>
              <p className="text-sm font-medium text-slate-800">
                {cliente.endereco_principal.cidade}, {cliente.endereco_principal.estado}
              </p>
              <p className="text-xs text-slate-600">
                {cliente.endereco_principal.logradouro}, {cliente.endereco_principal.numero}
              </p>
            </div>
          )}

          {Array.isArray(cliente.contatos) && cliente.contatos.length > 0 && (
            <div>
              <p className="text-xs text-slate-500 flex items-center gap-1 mb-2">
                <Phone className="w-3 h-3" />
                Contatos
              </p>
              <div className="space-y-1">
                {cliente.contatos.slice(0, 3).map((contato, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    {contato.tipo === "WhatsApp" && (
                      <MessageCircle className="w-3 h-3 text-green-600" />
                    )}
                    {contato.tipo === "E-mail" && (
                      <Mail className="w-3 h-3 text-blue-600" />
                    )}
                    {contato.tipo === "Telefone" && (
                      <Phone className="w-3 h-3 text-slate-600" />
                    )}
                    <p className="text-xs text-slate-700">{contato.valor}</p>
                    {contato.principal && (
                      <span className="rounded bg-green-600 text-white text-xs px-1.5 py-0.5">
                        Principal
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="px-4 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-green-600" />
            Financeiro
          </h3>
        </div>
        <div className="px-4 pb-4 space-y-3">
          <div>
            <p className="text-xs text-slate-500">Limite de Crédito</p>
            <p className="text-xl font-bold text-green-600">
              {formatBRL(cliente.condicao_comercial?.limite_credito || 0)}
            </p>
            {(cliente.condicao_comercial?.limite_credito_utilizado || 0) > 0 && (
              <p className="text-xs text-slate-600">
                Utilizado: {formatBRL(cliente.condicao_comercial.limite_credito_utilizado)}
              </p>
            )}
          </div>

          <div>
            <p className="text-xs text-slate-500">Em Aberto</p>
            <p
              className={`text-lg font-semibold ${
                totalEmAberto > 0 ? "text-orange-600" : "text-slate-600"
              }`}
            >
              {formatBRL(totalEmAberto)}
            </p>
          </div>

          {cliente.condicao_comercial?.tabela_preco_nome && (
            <div>
              <p className="text-xs text-slate-500">Tabela de Preço</p>
              <span className="inline-block rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700">
                {cliente.condicao_comercial.tabela_preco_nome}
              </span>
            </div>
          )}

          {cliente.condicao_comercial?.condicao_pagamento && (
            <div>
              <p className="text-xs text-slate-500">Condição de Pagamento</p>
              <p className="text-sm font-medium text-slate-800">
                {cliente.condicao_comercial.condicao_pagamento}
              </p>
            </div>
          )}

          {cliente.score_pagamento && (
            <div>
              <p className="text-xs text-slate-500">Score de Pagamento</p>
              <p className="text-2xl font-bold text-blue-600">{cliente.score_pagamento}</p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="px-4 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-600" />
            Performance
          </h3>
        </div>
        <div className="px-4 pb-4 space-y-3">
          <div>
            <p className="text-xs text-slate-500">Total em Vendas (12 meses)</p>
            <p className="text-xl font-bold text-purple-600">
              {formatBRL(cliente.valor_compras_12meses || 0)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-500">Pedidos</p>
              <p className="text-lg font-semibold text-slate-800">
                {cliente.quantidade_pedidos || 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ticket Médio</p>
              <p className="text-lg font-semibold text-slate-800">
                {formatBRL(cliente.ticket_medio || 0)}
              </p>
            </div>
          </div>

          {cliente.classificacao_abc && (
            <div>
              <p className="text-xs text-slate-500">Classificação</p>
              <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${abcClass}`}>
                Classe {cliente.classificacao_abc}
              </span>
            </div>
          )}

          {cliente.data_ultima_compra && (
            <div>
              <p className="text-xs text-slate-500">Última Compra</p>
              <p className="text-sm font-medium text-slate-800">
                {formatDateSP(cliente.data_ultima_compra)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
