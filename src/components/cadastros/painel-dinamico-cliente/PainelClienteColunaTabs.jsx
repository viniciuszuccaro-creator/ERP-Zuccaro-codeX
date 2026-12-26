import React, { useState } from "react";
import {
  MapPin,
  Package,
  Activity,
  ExternalLink,
  Route,
  ShoppingBag,
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import Top10ProdutosCliente from "@/components/comercial/Top10ProdutosCliente";
import HistoricoOrigemCliente from "@/components/comercial/HistoricoOrigemCliente";
import HistoricoProdutosCliente from "@/components/comercial/HistoricoProdutosCliente";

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

const TABS = [
  { id: "enderecos", label: "Endereços", Icon: MapPin },
  { id: "produtos", label: "Produtos", Icon: Package },
  { id: "canais", label: "Canais", Icon: Activity },
  { id: "historico_produtos", label: "Histórico Produtos", Icon: Package },
];

export default function PainelClienteColunaTabs({ cliente = {}, pedidos = [] }) {
  const [activeTab, setActiveTab] = useState("enderecos");

  return (
    <div className="space-y-4">
      <div className="grid w-full grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="w-3 h-3 mr-1" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "enderecos" && (
        <div className="mt-4 space-y-2">
          {Array.isArray(cliente.locais_entrega) && cliente.locais_entrega.length > 0 ? (
            cliente.locais_entrega.map((endereco, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-white shadow-sm p-3">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-blue-600 mt-1" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-sm text-slate-800">
                        {endereco.apelido || `Local ${idx + 1}`}
                      </p>
                      {endereco.principal && (
                        <span className="rounded bg-green-600 text-white text-xs px-1.5 py-0.5">
                          Principal
                        </span>
                      )}
                      {endereco.tipo_endereco && (
                        <span className="rounded border border-slate-300 text-xs px-1.5 py-0.5 text-slate-700">
                          {endereco.tipo_endereco}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      {endereco.logradouro}, {endereco.numero}
                      {endereco.complemento && ` - ${endereco.complemento}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {endereco.bairro} - {endereco.cidade}/{endereco.estado}
                    </p>
                    {endereco.contato_nome && (
                      <p className="text-xs text-slate-500 mt-1">
                        Contato: {endereco.contato_nome}
                        {endereco.contato_telefone && ` - ${endereco.contato_telefone}`}
                      </p>
                    )}
                    <div className="flex gap-2 mt-2">
                      {endereco.mapa_url && (
                        <a
                          href={endereco.mapa_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Google Maps
                        </a>
                      )}
                      {endereco.latitude && endereco.longitude && (
                        <Link
                          to={`${createPageUrl("Expedicao")}?tab=rotas`}
                          className="text-xs text-green-600 hover:underline flex items-center gap-1"
                        >
                          <Route className="w-3 h-3" />
                          Roteirizar
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-slate-500">
              <MapPin className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhum endereço cadastrado</p>
            </div>
          )}

          {cliente.endereco_principal?.cidade && !cliente.locais_entrega?.length && (
            <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-3">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-600 mt-1" />
                <div>
                  <p className="font-semibold text-sm text-slate-800">Endereço Principal</p>
                  <p className="text-xs text-slate-600">
                    {cliente.endereco_principal.logradouro}, {cliente.endereco_principal.numero}
                  </p>
                  <p className="text-xs text-slate-500">
                    {cliente.endereco_principal.cidade}/{cliente.endereco_principal.estado}
                    {cliente.endereco_principal.cep && ` - ${cliente.endereco_principal.cep}`}
                  </p>
                  {cliente.endereco_principal.mapa_url && (
                    <a
                      href={cliente.endereco_principal.mapa_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Google Maps
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "produtos" && cliente.id && (
        <div className="mt-4">
          <Top10ProdutosCliente clienteId={cliente.id} />
        </div>
      )}

      {activeTab === "canais" && cliente.id && (
        <div className="mt-4">
          <HistoricoOrigemCliente clienteId={cliente.id} compact={false} />
        </div>
      )}

      {activeTab === "historico_produtos" && cliente.id && (
        <div className="mt-4">
          <HistoricoProdutosCliente clienteId={cliente.id} />
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm mt-4">
        <div className="px-4 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-purple-600" />
            Últimos Pedidos
          </h3>
        </div>
        <div className="px-4 pb-4">
          {pedidos.length > 0 ? (
            <div className="space-y-2">
              {pedidos.slice(0, 5).map((pedido) => {
                const statusBadge =
                  pedido.status === "Entregue"
                    ? "bg-green-100 text-green-700"
                    : pedido.status === "Cancelado"
                    ? "bg-red-100 text-red-700"
                    : "bg-blue-100 text-blue-700";
                return (
                  <div
                    key={pedido.id}
                    className="flex justify-between items-center p-2 bg-slate-50 rounded"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-800">
                        {pedido.numero_pedido}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDateSP(pedido.data_pedido)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block rounded px-2 py-0.5 text-xs ${statusBadge}`}>
                        {pedido.status}
                      </span>
                      <p className="text-xs font-semibold text-slate-800 mt-1">
                        {formatBRL(pedido.valor_total || 0)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-4">Nenhum pedido</p>
          )}
        </div>
      </div>
    </div>
  );
}
