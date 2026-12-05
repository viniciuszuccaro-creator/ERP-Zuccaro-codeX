/**
 * Espelho visual de endereço cadastral/fiscal canônico (cliente_locais)
 * nos campos MASTER.endereco_principal do formulário Completo.
 *
 * Contrato HTTP: MASTER.endereco_principal não persiste valores significativos.
 * CADASTRAL/FISCAL vivem em cliente_locais; ENTREGA/COBRANÇA não alimentam este espelho.
 * Não muta o rascunho de save — só resolve exibição.
 */

const ADDRESS_KEYS = Object.freeze([
  'cep',
  'logradouro',
  'numero',
  'complemento',
  'bairro',
  'cidade',
  'estado',
  'uf',
]);

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function isMeaningfulScalar(value) {
  if (value == null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (typeof value === 'number') return Number.isFinite(value) && value !== 0;
  if (typeof value === 'boolean') return true;
  return false;
}

/**
 * @param {unknown} endereco
 * @returns {boolean}
 */
export function isMeaningfulEnderecoPrincipal(endereco) {
  if (!endereco || typeof endereco !== 'object' || Array.isArray(endereco)) return false;
  const row = /** @type {Record<string, unknown>} */ (endereco);
  return ADDRESS_KEYS.some((key) => isMeaningfulScalar(row[key]));
}

/**
 * @param {unknown} local
 * @returns {string[]}
 */
function finalidadesOf(local) {
  if (!local || typeof local !== 'object') return [];
  const row = /** @type {Record<string, unknown>} */ (local);
  if (Array.isArray(row._finalidades) && row._finalidades.length > 0) {
    return row._finalidades.map((f) => String(f || '').trim().toUpperCase()).filter(Boolean);
  }
  if (Array.isArray(row._finalidades_detalhadas)) {
    return row._finalidades_detalhadas
      .map((item) => (item && typeof item === 'object'
        ? String(/** @type {{ finalidade?: unknown }} */ (item).finalidade || '').trim().toUpperCase()
        : ''))
      .filter(Boolean);
  }
  if (Array.isArray(row.finalidades)) {
    return row.finalidades
      .map((item) => (item && typeof item === 'object'
        ? String(/** @type {{ finalidade?: unknown }} */ (item).finalidade || '').trim().toUpperCase()
        : String(item || '').trim().toUpperCase()))
      .filter(Boolean);
  }
  const tipo = String(row.tipo_endereco || '').trim().toLowerCase();
  if (tipo === 'cadastral') return ['CADASTRAL'];
  if (tipo === 'fiscal') return ['FISCAL'];
  return [];
}

/**
 * @param {unknown} local
 * @param {string} finalidade
 * @returns {boolean}
 */
function isPrincipalFor(local, finalidade) {
  if (!local || typeof local !== 'object') return false;
  const row = /** @type {Record<string, unknown>} */ (local);
  if (Array.isArray(row._finalidades_detalhadas)) {
    return row._finalidades_detalhadas.some((item) => item
      && typeof item === 'object'
      && String(/** @type {{ finalidade?: unknown }} */ (item).finalidade || '').trim().toUpperCase() === finalidade
      && /** @type {{ principal?: unknown }} */ (item).principal === true);
  }
  if (Array.isArray(row.finalidades)) {
    return row.finalidades.some((item) => item
      && typeof item === 'object'
      && String(/** @type {{ finalidade?: unknown }} */ (item).finalidade || '').trim().toUpperCase() === finalidade
      && /** @type {{ principal?: unknown }} */ (item).principal === true);
  }
  return row.principal === true;
}

/**
 * Preferência: CADASTRAL principal → CADASTRAL → FISCAL principal → FISCAL.
 * Nunca ENTREGA/COBRANÇA/OBRA como espelho cadastral.
 * @param {unknown} locais
 * @returns {Record<string, unknown>|null}
 */
export function pickCadastralLocalForMirror(locais) {
  const list = Array.isArray(locais) ? locais.filter((row) => row && typeof row === 'object') : [];
  if (list.length === 0) return null;
  const withFin = (fin) => list.filter((row) => finalidadesOf(row).includes(fin));
  const cadastral = withFin('CADASTRAL');
  const fiscal = withFin('FISCAL');
  return (
    cadastral.find((row) => isPrincipalFor(row, 'CADASTRAL'))
    || cadastral[0]
    || fiscal.find((row) => isPrincipalFor(row, 'FISCAL'))
    || fiscal[0]
    || null
  );
}

/**
 * @param {Record<string, unknown>} local
 * @returns {Record<string, unknown>}
 */
function mapLocalToPrincipalShape(local) {
  const estado = String(local.estado || local.uf || '').trim();
  return {
    cep: String(local.cep || ''),
    logradouro: String(local.logradouro || ''),
    numero: String(local.numero || ''),
    complemento: String(local.complemento || ''),
    bairro: String(local.bairro || ''),
    cidade: String(local.cidade || ''),
    estado,
    latitude: local.latitude ?? null,
    longitude: local.longitude ?? null,
    mapa_url: String(local.mapa_url || ''),
    _fonte: 'cliente_locais_cadastral_mirror',
    _local_id: local.id != null ? String(local.id) : null,
  };
}

/**
 * Resolve espelho só quando MASTER.endereco_principal está vazio.
 * @param {unknown} locais
 * @param {unknown} currentPrincipal
 * @returns {Record<string, unknown>|null}
 */
export function resolveEnderecoPrincipalMirrorFromLocais(locais, currentPrincipal) {
  if (isMeaningfulEnderecoPrincipal(currentPrincipal)) return null;
  const local = pickCadastralLocalForMirror(locais);
  if (!local) return null;
  const mapped = mapLocalToPrincipalShape(/** @type {Record<string, unknown>} */ (local));
  return isMeaningfulEnderecoPrincipal(mapped) ? mapped : null;
}

/**
 * @typedef {{
 *   cep: string,
 *   logradouro: string,
 *   numero: string,
 *   complemento: string,
 *   bairro: string,
 *   cidade: string,
 *   estado: string,
 *   latitude?: unknown,
 *   longitude?: unknown,
 *   mapa_url?: string,
 *   _fonte?: string,
 *   _local_id?: string|null,
 * }} EnderecoPrincipalDisplay
 */

/**
 * @param {Record<string, unknown>} row
 * @returns {EnderecoPrincipalDisplay}
 */
function toDisplayShape(row) {
  return {
    cep: String(row.cep ?? ''),
    logradouro: String(row.logradouro ?? ''),
    numero: String(row.numero ?? ''),
    complemento: String(row.complemento ?? ''),
    bairro: String(row.bairro ?? ''),
    cidade: String(row.cidade ?? ''),
    estado: String(row.estado ?? row.uf ?? ''),
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    mapa_url: String(row.mapa_url ?? ''),
    ...(row._fonte != null ? { _fonte: String(row._fonte) } : {}),
    ...(Object.prototype.hasOwnProperty.call(row, '_local_id')
      ? { _local_id: row._local_id == null ? null : String(row._local_id) }
      : {}),
  };
}

/**
 * Valor de exibição dos campos Endereço Principal (Fiscal).
 * HTTP: espelha CADASTRAL/FISCAL de cliente_locais sem gravar no MASTER.
 * Legacy/Base44: mantém formPrincipal.
 * @param {{ isHttp?: boolean, formPrincipal?: unknown, locais?: unknown }} opts
 * @returns {EnderecoPrincipalDisplay}
 */
export function resolveEnderecoPrincipalForDisplay(opts = {}) {
  const formPrincipal = (opts.formPrincipal && typeof opts.formPrincipal === 'object'
    && !Array.isArray(opts.formPrincipal))
    ? /** @type {Record<string, unknown>} */ (opts.formPrincipal)
    : {};
  if (!opts.isHttp) return toDisplayShape(formPrincipal);
  const mirror = resolveEnderecoPrincipalMirrorFromLocais(opts.locais, formPrincipal);
  return toDisplayShape(mirror || formPrincipal);
}
