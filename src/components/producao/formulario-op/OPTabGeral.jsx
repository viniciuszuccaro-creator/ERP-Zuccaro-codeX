import React from 'react';
import { Zap, AlertTriangle } from 'lucide-react';

const INPUT_CLS =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';
const LABEL_CLS = 'block text-xs font-medium text-slate-700 mb-1';

export default function OPTabGeral({
  formData = {},
  setFormData,
  pedidos = [],
  empresas = [],
  onGerarIA,
  podeEditar = false,
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={LABEL_CLS} htmlFor="op-numero">Número OP *</label>
          <input
            id="op-numero"
            data-testid="input-op-numero"
            disabled={!podeEditar}
            className={INPUT_CLS}
            value={formData.numero_op || ''}
            onChange={(e) => setFormData?.({ ...formData, numero_op: e.target.value })}
            placeholder="OP-2026-001"
            required
          />
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-tipo">Tipo de Produção *</label>
          <select
            id="op-tipo"
            disabled={!podeEditar}
            value={formData.tipo_producao || 'Armado Padrão'}
            onChange={(e) => setFormData?.({ ...formData, tipo_producao: e.target.value })}
            className={INPUT_CLS}
          >
            <option>Armado Padrão</option>
            <option>Corte e Dobra</option>
            <option>Produção Sob Medida</option>
            <option>Misto</option>
          </select>
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-pedido">Pedido Origem</label>
          <select
            id="op-pedido"
            disabled={!podeEditar}
            value={formData.pedido_id || ''}
            onChange={(e) => {
              const pedido = pedidos.find((p) => p.id === e.target.value);
              setFormData?.({
                ...formData,
                pedido_id: e.target.value,
                numero_pedido: pedido?.numero_pedido,
                cliente_id: pedido?.cliente_id,
                cliente_nome: pedido?.cliente_nome || '',
              });
            }}
            className={INPUT_CLS}
          >
            <option value="">Selecione...</option>
            {pedidos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.numero_pedido} - {p.cliente_nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-cliente">Cliente</label>
          <input
            id="op-cliente"
            disabled={!podeEditar}
            className={INPUT_CLS}
            value={formData.cliente_nome || ''}
            onChange={(e) => setFormData?.({ ...formData, cliente_nome: e.target.value })}
            placeholder="Nome do cliente"
          />
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-empresa">Empresa Produção</label>
          <select
            id="op-empresa"
            disabled={!podeEditar}
            value={formData.empresa_id || ''}
            onChange={(e) => setFormData?.({ ...formData, empresa_id: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="">Selecione...</option>
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nome_fantasia || emp.razao_social}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-peso">Peso Total (KG)</label>
          <input
            id="op-peso"
            type="number"
            min="0"
            step="0.01"
            disabled={!podeEditar}
            className={INPUT_CLS}
            value={formData.peso_total_kg ?? 0}
            onChange={(e) => {
              const v = Number(e.target.value);
              setFormData?.({ ...formData, peso_total_kg: Number.isFinite(v) && v >= 0 ? v : 0 });
            }}
          />
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-prioridade">Prioridade</label>
          <select
            id="op-prioridade"
            disabled={!podeEditar}
            value={formData.prioridade || 'Normal'}
            onChange={(e) => setFormData?.({ ...formData, prioridade: e.target.value })}
            className={INPUT_CLS}
          >
            <option>Baixa</option>
            <option>Normal</option>
            <option>Alta</option>
            <option>Urgente</option>
          </select>
        </div>

        <div>
          <label className={LABEL_CLS} htmlFor="op-status">Status</label>
          <select
            id="op-status"
            disabled={!podeEditar}
            value={formData.status || 'Planejada'}
            onChange={(e) => setFormData?.({ ...formData, status: e.target.value })}
            className={INPUT_CLS}
          >
            <option>Planejada</option>
            <option>Aguardando Matéria-Prima</option>
            <option>Em Corte</option>
            <option>Em Dobra</option>
            <option>Em Montagem</option>
            <option>Inspeção</option>
            <option>Pronto para Expedição</option>
            <option>Concluída</option>
          </select>
        </div>
      </div>

      <div>
        <label className={LABEL_CLS} htmlFor="op-obs">Observações</label>
        <textarea
          id="op-obs"
          disabled={!podeEditar}
          className={INPUT_CLS}
          value={formData.observacoes || ''}
          onChange={(e) => setFormData?.({ ...formData, observacoes: e.target.value })}
          rows={4}
          placeholder="Observações sobre a ordem de produção..."
        />
      </div>

      {formData.pedido_id && (
        <section className="rounded-lg border bg-white p-4 space-y-2">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Otimização com IA
          </h4>
          <button
            type="button"
            data-testid="btn-op-ia"
            disabled={!podeEditar}
            onClick={podeEditar ? onGerarIA : undefined}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Gerar Sugestões de Produção com IA
          </button>
        </section>
      )}

      {Array.isArray(formData.gargalos_detectados) && formData.gargalos_detectados.length > 0 && (
        <section className="rounded-lg border border-orange-200 bg-orange-50 p-4 space-y-2">
          <h4 className="text-sm font-semibold flex items-center gap-2 text-orange-700">
            <AlertTriangle className="w-4 h-4" />
            Gargalos Detectados pela IA
          </h4>
          {formData.gargalos_detectados.map((g, idx) => (
            <div key={idx} className="p-3 bg-white rounded border">
              <p className="font-semibold text-sm">{g.descricao}</p>
              <p className="text-xs text-slate-600 mt-1">{g.sugestao_ia}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
