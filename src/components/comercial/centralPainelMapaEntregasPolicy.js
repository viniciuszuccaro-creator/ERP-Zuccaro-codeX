export const STATUS_EM_ROTA = [
  'Saiu para Entrega',
  'Em Trânsito',
  'Pronto para Expedir',
];

export function janelaDeEntrega(entrega) {
  const inicio = String(entrega?.janela_entrega_inicio || '').trim();
  const match = inicio.match(/^(\d{2})(?::(\d{2}))?/);
  if (!match) return 'Sem janela';
  const hora = Number(match[1]);
  const minuto = match[2] !== undefined ? Number(match[2]) : 0;
  if (!Number.isFinite(hora) || hora < 0 || hora > 23 || minuto < 0 || minuto > 59) {
    return 'Sem janela';
  }
  if (hora < 12) return 'Manhã (até 12h)';
  if (hora < 18) return 'Tarde (12h–18h)';
  return 'Noite (após 18h)';
}

export function coordenadasDeEntrega(entrega) {
  const endereco = entrega?.endereco_entrega_completo || {};
  const latRaw = endereco.latitude;
  const lngRaw = endereco.longitude;
  if (
    latRaw === null ||
    latRaw === undefined ||
    latRaw === '' ||
    lngRaw === null ||
    lngRaw === undefined ||
    lngRaw === ''
  ) {
    return null;
  }
  const latitude = Number(latRaw);
  const longitude = Number(lngRaw);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return [latitude, longitude];
}

export function resumirMapaEntregas(entregas) {
  if (!Array.isArray(entregas)) return null;

  const janelas = entregas.reduce((acc, entrega) => {
    const janela = janelaDeEntrega(entrega);
    acc[janela] = (acc[janela] || 0) + 1;
    return acc;
  }, {});

  const pontos = entregas
    .map((entrega) => ({ entrega, coords: coordenadasDeEntrega(entrega) }))
    .filter((item) => item.coords !== null);

  return {
    total: entregas.length,
    emRota: entregas.filter((e) => STATUS_EM_ROTA.includes(e?.status)).length,
    entregues: entregas.filter((e) => e?.status === 'Entregue').length,
    frustradas: entregas.filter((e) => e?.status === 'Entrega Frustrada').length,
    janelas,
    pontos,
  };
}

export function ordenarPontosEntrega(pontos = [], ordemIds = []) {
  if (!Array.isArray(pontos)) return [];
  if (!Array.isArray(ordemIds) || ordemIds.length === 0) return pontos;
  const posicao = new Map(ordemIds.map((id, indice) => [id, indice]));
  const peso = (item) =>
    posicao.has(item?.entrega?.id)
      ? posicao.get(item.entrega.id)
      : Number.MAX_SAFE_INTEGER;
  return [...pontos].sort((a, b) => peso(a) - peso(b));
}
