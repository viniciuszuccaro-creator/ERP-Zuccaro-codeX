import React from 'react';
import { makeKey } from './importadorHelpers';

const SELECT_CLS = 'rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm disabled:bg-slate-100';

export default function ImportadorDuplicidadesPanel({
  duplicidades = [],
  estrategiaDuplicidadeGlobal = 'pular',
  setEstrategiaDuplicidadeGlobal,
  escolhasDuplicidades = {},
  setEscolhasDuplicidades,
  podeEditar = false,
}) {
  if (!Array.isArray(duplicidades) || !duplicidades.length) return null;

  return (
    <section className="rounded-lg border border-amber-200 bg-white mt-4">
      <header className="bg-amber-50 border-b p-3">
        <h4 className="text-sm font-semibold">Produtos duplicados ({duplicidades.length})</h4>
      </header>
      <div className="p-3 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Estratégia Global:</span>
          <select
            data-testid="select-estrategia-global"
            disabled={!podeEditar}
            value={estrategiaDuplicidadeGlobal}
            onChange={(e) => {
              const v = e.target.value;
              setEstrategiaDuplicidadeGlobal?.(v);
              const all = {};
              duplicidades.forEach((d) => {
                all[makeKey(d.empresa_id, d.codigo)] = v;
              });
              setEscolhasDuplicidades?.(all);
            }}
            className={`${SELECT_CLS} w-64`}
          >
            <option value="pular">Pular (manter existente)</option>
            <option value="atualizar">Atualizar (mesclar dados)</option>
            <option value="substituir">Substituir (sobrescrever)</option>
          </select>
        </div>

        <div role="note" className="rounded border border-blue-200 bg-blue-50 p-2.5 text-xs text-blue-800">
          <strong>Pular:</strong> Mantém existente. <strong>Atualizar:</strong> Mescla dados.{' '}
          <strong>Substituir:</strong> Sobrescreve tudo.
        </div>

        <div className="max-h-56 overflow-auto border rounded">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white border-b text-left">
                <th className="p-2">Empresa</th>
                <th className="p-2">Código</th>
                <th className="p-2">Descrição (existente → novo)</th>
                <th className="p-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {duplicidades.map((d, idx) => {
                const key = makeKey(d.empresa_id, d.codigo);
                return (
                  <tr key={key || idx} className="border-b">
                    <td className="p-2 text-xs">{d.empresa_id}</td>
                    <td className="p-2">{d.codigo}</td>
                    <td className="p-2 text-xs">
                      <div>
                        <span className="text-slate-500">Existente:</span> {d.existente?.descricao || '-'}
                      </div>
                      <div>
                        <span className="text-slate-500">Novo:</span> {d.novo?.descricao || '-'}
                      </div>
                    </td>
                    <td className="p-2">
                      <select
                        disabled={!podeEditar}
                        value={escolhasDuplicidades[key] || ''}
                        onChange={(e) =>
                          setEscolhasDuplicidades?.((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        className={`${SELECT_CLS} w-40`}
                      >
                        <option value="">Escolha</option>
                        <option value="pular">Pular</option>
                        <option value="atualizar">Atualizar</option>
                        <option value="substituir">Substituir</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
