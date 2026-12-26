import React from 'react';
import { Plus, Layers } from 'lucide-react';

export const FORMATOS_DISPONIVEIS = [
  { id: 'reto', label: 'Reto', medidas: ['A'] },
  { id: 'L', label: 'L (1 dobra)', medidas: ['A', 'B'] },
  { id: 'U', label: 'U (2 dobras)', medidas: ['A', 'B', 'C'] },
  { id: 'Z', label: 'Z (3 dobras)', medidas: ['A', 'B', 'C', 'D'] },
  { id: 'gancho', label: 'Gancho', medidas: ['A', 'B', 'C'] },
  { id: 'estribo', label: 'Estribo', medidas: ['A', 'B'] },
];

export const ETAPAS_OBRA = [
  { id: 'fundacao', nome: 'Fundação' },
  { id: 'estrutura', nome: 'Estrutura' },
  { id: 'cobertura', nome: 'Cobertura' },
  { id: 'acabamento', nome: 'Acabamento' },
];

export function parseInteiroPositivo(raw, fallback = 1) {
  const txt = String(raw ?? '').trim();
  if (!/^\d+$/.test(txt)) return fallback;
  const n = Number(txt);
  return Number.isSafeInteger(n) && n >= 1 ? n : fallback;
}

export function parseMedidaCm(raw) {
  const txt = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(txt)) return null;
  const n = Number(txt);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function validarPosicaoForm(editando) {
  if (!editando || typeof editando !== 'object') {
    return { valido: false, erro: 'Posição inválida' };
  }
  if (!String(editando.codigo ?? '').trim()) {
    return { valido: false, erro: 'Informe o código da posição' };
  }
  if (!String(editando.bitola ?? '').trim()) {
    return { valido: false, erro: 'Selecione a bitola' };
  }
  const qtd = Number(editando.quantidade);
  if (!Number.isSafeInteger(qtd) || qtd < 1) {
    return { valido: false, erro: 'Quantidade deve ser inteiro >= 1' };
  }
  const rev = Number(editando.revisao ?? 1);
  if (!Number.isSafeInteger(rev) || rev < 1) {
    return { valido: false, erro: 'Revisão deve ser inteiro >= 1' };
  }
  const formato = FORMATOS_DISPONIVEIS.find((f) => f.id === editando.formato);
  if (!formato) {
    return { valido: false, erro: 'Formato inválido' };
  }
  for (const m of formato.medidas) {
    const val = editando.medidas?.[m];
    if (val !== undefined && val !== '' && (typeof val !== 'number' || !Number.isFinite(val) || val < 0)) {
      return { valido: false, erro: `Medida ${m} inválida` };
    }
  }
  return { valido: true, erro: null };
}

const INPUT_CLS = 'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';
const LABEL_CLS = 'block text-xs font-medium text-slate-700 mb-1';

/**
 * Formulário manual de posição de corte e dobra.
 * Permissões fail-closed: sem `podeEditar` explícito, criação/edição/salvamento ficam bloqueados.
 */
export default function PosicaoForm({
  editando,
  setEditando,
  bitolas = [],
  onSave,
  onAdd,
  podeEditar = false,
}) {
  if (!editando) {
    return (
      <section className="rounded-lg border bg-white p-4 space-y-3">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Adicionar Posição Manual
        </h3>
        <button
          type="button"
          data-testid="btn-nova-posicao"
          disabled={!podeEditar}
          onClick={podeEditar ? onAdd : undefined}
          className="w-full inline-flex items-center justify-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Posição
        </button>
      </section>
    );
  }

  const formatoSelecionado = FORMATOS_DISPONIVEIS.find((f) => f.id === editando.formato);
  const validacao = validarPosicaoForm(editando);
  const podeSalvar = podeEditar && validacao.valido;

  return (
    <section className="rounded-lg border bg-white p-4 space-y-3">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <Plus className="w-5 h-5" />
        Adicionar Posição Manual
      </h3>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLS} htmlFor="pos-codigo">Código</label>
            <input
              id="pos-codigo"
              data-testid="input-codigo"
              disabled={!podeEditar}
              className={INPUT_CLS}
              placeholder="Ex: N1"
              value={editando.codigo ?? ''}
              onChange={(e) => setEditando?.({ ...editando, codigo: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-quantidade">Quantidade</label>
            <input
              id="pos-quantidade"
              data-testid="input-quantidade"
              type="number"
              min="1"
              step="1"
              disabled={!podeEditar}
              className={INPUT_CLS}
              value={editando.quantidade ?? 1}
              onChange={(e) => setEditando?.({ ...editando, quantidade: parseInteiroPositivo(e.target.value, 0) })}
            />
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-bitola">Bitola</label>
            <select
              id="pos-bitola"
              data-testid="select-bitola"
              disabled={!podeEditar}
              className={INPUT_CLS}
              value={editando.bitola ?? ''}
              onChange={(e) => setEditando?.({ ...editando, bitola: e.target.value })}
            >
              <option value="">Selecione</option>
              {(Array.isArray(bitolas) ? bitolas : []).map((b) => (
                <option key={b.id ?? b.bitola_diametro_mm} value={String(b.bitola_diametro_mm)}>
                  {b.bitola_diametro_mm}mm ({b.tipo_aco})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-formato">Formato</label>
            <select
              id="pos-formato"
              data-testid="select-formato"
              disabled={!podeEditar}
              className={INPUT_CLS}
              value={editando.formato ?? 'reto'}
              onChange={(e) => {
                const formato = FORMATOS_DISPONIVEIS.find((f) => f.id === e.target.value);
                const medidas = {};
                (formato?.medidas || []).forEach((m) => { medidas[m] = 0; });
                setEditando?.({ ...editando, formato: e.target.value, medidas });
              }}
            >
              {FORMATOS_DISPONIVEIS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-medium text-purple-600 mb-1" htmlFor="pos-etapa">
            <Layers className="w-3 h-3" />
            Etapa da Obra (opcional)
          </label>
          <select
            id="pos-etapa"
            data-testid="select-etapa"
            disabled={!podeEditar}
            className={INPUT_CLS}
            value={editando.etapa_obra_id ?? ''}
            onChange={(e) => {
              const etapa = ETAPAS_OBRA.find((et) => et.id === e.target.value);
              setEditando?.({ ...editando, etapa_obra_id: e.target.value, etapa_obra_nome: etapa?.nome || '' });
            }}
          >
            <option value="">Selecione</option>
            {ETAPAS_OBRA.map((etapa) => (
              <option key={etapa.id} value={etapa.id}>{etapa.nome}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-3 bg-blue-50 rounded">
          <div>
            <label className={LABEL_CLS} htmlFor="pos-ponto">Ponto</label>
            <input
              id="pos-ponto"
              disabled={!podeEditar}
              className={INPUT_CLS}
              placeholder="Ex: P1"
              value={editando.ponto || ''}
              onChange={(e) => setEditando?.({ ...editando, ponto: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-pavimento">Pavimento</label>
            <input
              id="pos-pavimento"
              disabled={!podeEditar}
              className={INPUT_CLS}
              placeholder="Ex: Térreo"
              value={editando.pavimento || ''}
              onChange={(e) => setEditando?.({ ...editando, pavimento: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-posicao">Posição</label>
            <input
              id="pos-posicao"
              disabled={!podeEditar}
              className={INPUT_CLS}
              placeholder="Ex: A1"
              value={editando.posicao || ''}
              onChange={(e) => setEditando?.({ ...editando, posicao: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-revisao">Revisão</label>
            <input
              id="pos-revisao"
              type="number"
              min="1"
              step="1"
              disabled={!podeEditar}
              className={INPUT_CLS}
              value={editando.revisao ?? 1}
              onChange={(e) => setEditando?.({ ...editando, revisao: parseInteiroPositivo(e.target.value, 1) })}
            />
          </div>
          <div>
            <label className={LABEL_CLS} htmlFor="pos-data">Data Prevista</label>
            <input
              id="pos-data"
              type="date"
              disabled={!podeEditar}
              className={INPUT_CLS}
              value={editando.data_prevista || ''}
              onChange={(e) => setEditando?.({ ...editando, data_prevista: e.target.value })}
            />
          </div>
        </div>

        {formatoSelecionado && (
          <div className="grid grid-cols-4 gap-2 p-3 bg-slate-50 rounded">
            {formatoSelecionado.medidas.map((medida) => (
              <div key={medida}>
                <label className={LABEL_CLS} htmlFor={`pos-medida-${medida}`}>{medida} (cm)</label>
                <input
                  id={`pos-medida-${medida}`}
                  data-testid={`input-medida-${medida}`}
                  type="number"
                  step="0.1"
                  min="0"
                  disabled={!podeEditar}
                  className={INPUT_CLS}
                  value={editando.medidas?.[medida] ?? ''}
                  onChange={(e) => {
                    const parsed = e.target.value === '' ? 0 : parseMedidaCm(e.target.value);
                    if (parsed === null) return;
                    setEditando?.({
                      ...editando,
                      medidas: { ...(editando.medidas || {}), [medida]: parsed },
                    });
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {!validacao.valido && (
          <p data-testid="posicao-form-erro" className="text-xs text-red-600">{validacao.erro}</p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            data-testid="btn-cancelar-posicao"
            onClick={() => setEditando?.(null)}
            className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="btn-salvar-posicao"
            disabled={!podeSalvar}
            onClick={podeSalvar ? onSave : undefined}
            className="flex-1 rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Salvar Posição
          </button>
        </div>
      </div>
    </section>
  );
}
