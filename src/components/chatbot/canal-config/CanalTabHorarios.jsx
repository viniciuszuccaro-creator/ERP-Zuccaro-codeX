import React, { useState, useEffect } from 'react';
import { Clock, Save, RefreshCw } from 'lucide-react';

const DIAS_SEMANA = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
const DIAS_LABELS = {
  segunda: 'Segunda',
  terca: 'Terça',
  quarta: 'Quarta',
  quinta: 'Quinta',
  sexta: 'Sexta',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

const HORARIOS_PADRAO = {
  segunda: { inicio: '08:00', fim: '18:00', ativo: true },
  terca: { inicio: '08:00', fim: '18:00', ativo: true },
  quarta: { inicio: '08:00', fim: '18:00', ativo: true },
  quinta: { inicio: '08:00', fim: '18:00', ativo: true },
  sexta: { inicio: '08:00', fim: '18:00', ativo: true },
  sabado: { inicio: '08:00', fim: '12:00', ativo: false },
  domingo: { inicio: '', fim: '', ativo: false },
};

/**
 * Configuração de horários de atendimento do canal.
 * Fail-closed: sem `podeEditar=true`, inputs e salvamento ficam desabilitados.
 */
export default function CanalTabHorarios({ config, onSave, isSaving = false, podeEditar = false }) {
  const [horarios, setHorarios] = useState(HORARIOS_PADRAO);

  useEffect(() => {
    if (config?.horario_atendimento && typeof config.horario_atendimento === 'object') {
      setHorarios({ ...HORARIOS_PADRAO, ...config.horario_atendimento });
    }
  }, [config]);

  const handleSave = () => {
    if (!podeEditar || isSaving) return;
    onSave?.({ horario_atendimento: horarios });
  };

  return (
    <section className="rounded-lg border bg-white p-4 space-y-4">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <Clock className="w-5 h-5 text-green-600" />
        Horários de Atendimento
      </h3>

      <div className="space-y-3">
        {DIAS_SEMANA.map((dia) => {
          const item = horarios[dia] || { inicio: '', fim: '', ativo: false };
          return (
            <div key={dia} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
              <div className="w-20">
                <span className="text-sm font-medium">{DIAS_LABELS[dia]}</span>
              </div>
              <input
                type="checkbox"
                disabled={!podeEditar}
                checked={Boolean(item.ativo)}
                onChange={(e) =>
                  setHorarios({
                    ...horarios,
                    [dia]: { ...item, ativo: e.target.checked },
                  })
                }
                className="h-4 w-4"
              />
              <input
                type="time"
                value={item.inicio || ''}
                onChange={(e) =>
                  setHorarios({
                    ...horarios,
                    [dia]: { ...item, inicio: e.target.value },
                  })
                }
                disabled={!podeEditar || !item.ativo}
                className="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm disabled:bg-slate-100"
              />
              <span className="text-sm">até</span>
              <input
                type="time"
                value={item.fim || ''}
                onChange={(e) =>
                  setHorarios({
                    ...horarios,
                    [dia]: { ...item, fim: e.target.value },
                  })
                }
                disabled={!podeEditar || !item.ativo}
                className="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm disabled:bg-slate-100"
              />
            </div>
          );
        })}

        <div className="flex justify-end pt-4">
          <button
            type="button"
            data-testid="btn-salvar-canal-horarios"
            disabled={!podeEditar || isSaving}
            onClick={handleSave}
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Salvar Horários
          </button>
        </div>
      </div>
    </section>
  );
}
