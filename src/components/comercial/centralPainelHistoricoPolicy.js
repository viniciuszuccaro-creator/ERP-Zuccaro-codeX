import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

export function parseNumeroHistoricoOpcional(valor) {
  if (valor === null || valor === undefined || typeof valor === 'boolean') return NaN;
  if (typeof valor === 'string' && valor.trim() === '') return NaN;
  const num = Number(valor);
  return Number.isFinite(num) ? num : NaN;
}

export function formatarMoedaHistorico(valor) {
  const num = parseNumeroHistoricoOpcional(valor);
  if (!Number.isFinite(num)) return '—';
  return formatCentral360Money(num);
}

export function formatarDataHistoricoSegura(valor) {
  if (!valor) return '—';
  const texto = String(valor).trim();

  const matchData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchData) {
    const ano = Number(matchData[1]);
    const mes = Number(matchData[2]);
    const dia = Number(matchData[3]);
    const dt = new Date(Date.UTC(ano, mes - 1, dia));
    if (
      dt.getUTCFullYear() === ano &&
      dt.getUTCMonth() === mes - 1 &&
      dt.getUTCDate() === dia
    ) {
      return `${matchData[3]}/${matchData[2]}/${matchData[1]}`;
    }
    return '—';
  }

  const matchTs = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/
  );
  if (!matchTs) return '—';

  const ano = Number(matchTs[1]);
  const mes = Number(matchTs[2]);
  const dia = Number(matchTs[3]);
  const hora = Number(matchTs[4]);
  const min = Number(matchTs[5]);
  const seg = Number(matchTs[6]);
  if (hora > 23 || min > 59 || seg > 59) return '—';

  const dtCal = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    dtCal.getUTCFullYear() !== ano ||
    dtCal.getUTCMonth() !== mes - 1 ||
    dtCal.getUTCDate() !== dia
  ) {
    return '—';
  }

  const instante = new Date(texto);
  if (!Number.isFinite(instante.getTime())) return '—';

  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante);
  const mapa = Object.fromEntries(partes.map((p) => [p.type, p.value]));
  return `${mapa.day}/${mapa.month}/${mapa.year}`;
}

function origemCorresponde(origem, { groupId, empresaId, clienteId }) {
  if (!origem || typeof origem !== 'object') return false;
  if (!groupId || !empresaId || !clienteId) return false;
  const origGroup = origem.groupId ?? origem.group_id;
  const origEmp = origem.empresaId ?? origem.empresa_id;
  const origCli = origem.clienteId ?? origem.cliente_id;
  if (!origGroup || !origEmp || !origCli) return false;
  return (
    String(origGroup) === String(groupId) &&
    String(origEmp) === String(empresaId) &&
    String(origCli) === String(clienteId)
  );
}

/**
 * Filtra registros de histórico/pedidos garantindo vínculo ao escopo canônico vigente
 * (grupo + empresa + cliente) e rejeitando itens sem metadados fora de resposta vinculada.
 */
export function filtrarRegistrosHistorico(
  fonte,
  { groupId = null, empresaId = null, clienteId = null, origemContexto = null } = {}
) {
  if (!groupId || !empresaId || !clienteId || !fonte) return null;

  const isEnvelope =
    !Array.isArray(fonte) &&
    typeof fonte === 'object' &&
    Array.isArray(fonte.items);

  const lista = isEnvelope ? fonte.items : Array.isArray(fonte) ? fonte : null;
  if (!lista) return null;

  const origemEfetiva = isEnvelope ? fonte : origemContexto;
  const temOrigem = Boolean(origemEfetiva && typeof origemEfetiva === 'object');
  const origemConfirmada = temOrigem
    ? origemCorresponde(origemEfetiva, { groupId, empresaId, clienteId })
    : false;

  if (temOrigem && !origemConfirmada) return null;

  return lista.filter((item) => {
    if (!item || typeof item !== 'object') return false;
    const itemGroup = item.group_id ?? item.groupId;
    const itemEmp = item.empresa_id ?? item.empresaId;
    const itemCli = item.cliente_id ?? item.clienteId;

    if (itemGroup && String(itemGroup) !== String(groupId)) return false;
    if (itemEmp && String(itemEmp) !== String(empresaId)) return false;
    if (itemCli && String(itemCli) !== String(clienteId)) return false;

    if (!origemConfirmada) {
      return Boolean(itemGroup && itemEmp && itemCli);
    }
    return true;
  });
}
