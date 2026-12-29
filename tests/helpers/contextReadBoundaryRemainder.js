import assert from 'node:assert/strict';
export const contextReadHunks = [
  [
    "    // Caso 2: lista local (array) com vínculo legado para registros sem grupo explícito.\n    const dados = Array.isArray(arg) ? arg : [];\n    const gid = grupoAtual?.id || (!estaNoGrupo && (empresaAtual?.group_id || empresaAtual?.grupo_id));\n    // Sem contexto valido: fail-closed (nao devolver lista crua)\n    if (!gid || dados.length === 0) return [];\n\n    const pertenceAoEscopo = (item) => item && typeof item === 'object'\n      && ![item.group_id, item.grupo_id, item.grupo_empresarial_id].some(group => group && group !== gid);\n\n    if (estaNoGrupo) {\n      const empresasPermitidas = new Set(empresasDoGrupo.map(empresa => empresa?.id).filter(Boolean));\n      if (filtroEmpresa !== 'todas') {\n        if (!empresasPermitidas.has(filtroEmpresa)) return [];\n        return dados.filter(item => pertenceAoEscopo(item)\n          && (item[campo] === filtroEmpresa || item.empresa_id === filtroEmpresa));\n      }\n      return dados.filter(item => pertenceAoEscopo(item) && (\n        item.group_id === gid || item.grupo_id === gid || item.grupo_empresarial_id === gid\n        || empresasPermitidas.has(item[campo]) || empresasPermitidas.has(item.empresa_id)\n      ));\n    }\n\n    if (estaEmEmpresa && empresaAtual?.id) {\n      return dados.filter(item => pertenceAoEscopo(item)\n        && (item[campo] === empresaAtual.id || item.empresa_id === empresaAtual.id));\n    }\n\n    return [];\n",
    "    // Caso 2: lista local (array) => mantém filtro por contexto (retrocompatibilidade)\n    const dados = Array.isArray(arg) ? arg : [];\n    if (!dados || dados.length === 0) return [];\n\n    if (estaNoGrupo) {\n      if (!grupoAtual?.id) return [];\n      if (filtroEmpresa !== 'todas') {\n        return dados.filter(item => (\n          (item[campo] === filtroEmpresa || item.empresa_id === filtroEmpresa)\n          && (!item.group_id || item.group_id === grupoAtual.id)\n        ));\n      }\n      return dados.filter(item =>\n        item.group_id === grupoAtual.id ||\n        empresasDoGrupo.some(emp => emp.id === item[campo] || emp.id === item.empresa_id)\n      );\n    }\n\n    if (estaEmEmpresa && empresaAtual?.id) {\n      const gid = grupoAtual?.id || empresaAtual.group_id || empresaAtual.grupo_id;\n      return dados.filter(item => {\n        const recordGroup = item.group_id || item.grupo_id;\n        if (gid && recordGroup && recordGroup !== gid) return false;\n        return item[campo] === empresaAtual.id || item.empresa_id === empresaAtual.id;\n      });\n    }\n\n    // Sem contexto valido: fail-closed (nao devolver lista crua)\n    return [];\n"
  ],
  [
    "   * @param {string | Record<string, unknown>} [campo]\n   * @param {string} [maybeOrder]\n   * @param {number} [maybeLimit]\n   * @param {string} [maybeCampo]\n   * @returns {ReturnType<typeof filterInContext>}\n   */\n  const filtrarPorContexto = (arg, campo = 'empresa_id', maybeOrder, maybeLimit, maybeCampo) => {\n    // Caso 1: entidade (string) => usa backend ordenado e multiempresa\n    if (typeof arg === 'string') {\n      const entityName = arg;\n      const criterios = typeof campo === 'object' ? campo : {};\n      const order = typeof maybeOrder === 'string' ? maybeOrder : undefined;\n      const limit = typeof maybeLimit === 'number' ? maybeLimit : undefined;\n      const contextoCampo = typeof maybeCampo === 'string' && maybeCampo ? maybeCampo : (typeof campo === 'string' ? campo : 'empresa_id');\n      return filterInContext(entityName, criterios, order, limit, contextoCampo);\n    }\n\n",
    "   * @param {string | Record<string, unknown>} [campo]\n   * @param {string} [maybeOrder]\n   * @param {number} [maybeLimit]\n   * @returns {ReturnType<typeof filterInContext>}\n   */\n  const filtrarPorContexto = (arg, campo = 'empresa_id', maybeOrder, maybeLimit) => {\n    // Caso 1: entidade (string) => usa backend ordenado e multiempresa\n    if (typeof arg === 'string') {\n      const entityName = arg;\n      const criterios = typeof campo === 'object' ? campo : {};\n      const order = typeof maybeOrder === 'string' ? maybeOrder : undefined;\n      const limit = typeof maybeLimit === 'number' ? maybeLimit : undefined;\n      const contextoCampo = typeof campo === 'string' ? campo : 'empresa_id';\n      return filterInContext(entityName, criterios, order, limit, contextoCampo);\n    }\n\n"
  ],
  [
    "                   let hasGroupField = true;\n                   let hasCtxField = true;\n                   try {\n                     const entity = base44.entities?.[entityName];\n                     if (entity && 'schema' in entity && typeof entity.schema === 'function') {\n                       /** @type {unknown} */\n                       const sch = await entity.schema();\n                       if (sch && typeof sch === 'object' && 'properties' in sch) {\n                         const props = sch.properties;\n                         if (props && typeof props === 'object' && !Array.isArray(props)) {\n                           hasGroupField = Object.prototype.hasOwnProperty.call(props, 'group_id');\n                           hasCtxField = Object.prototype.hasOwnProperty.call(props, ctxCampo);\n                         }\n                       }\n                     }\n                   } catch {\n                     console.warn('[useContextoVisual] Schema indisponivel; filtro de contexto obrigatorio.');\n                   }\n                   const noContext = !hasGroupField && !hasCtxField;\n\n",
    "                   let hasGroupField = true;\n                   let hasCtxField = true;\n                   try {\n                     const sch = (base44.entities?.[entityName]?.schema ? await base44.entities[entityName].schema() : null);\n                     const props = sch?.properties || {};\n                     hasGroupField = Object.prototype.hasOwnProperty.call(props, 'group_id');\n                     hasCtxField = Object.prototype.hasOwnProperty.call(props, ctxCampo);\n                   } catch {\n                     // Schema remoto indisponivel: a verificacao conservadora abaixo permanece ativa.\n                   }\n                   const noContext = !hasGroupField && !hasCtxField;\n\n"
  ]
];
const paginationHunks = [
  [
    "\n          const filterInContext = async (entityName, criterios = {}, order = undefined, limit = undefined, campo = 'empresa_id', skip = 0) => {\n                   const ENTITY_CONTEXT_FIELD = { Fornecedor: 'empresa_dona_id', Transportadora: 'empresa_dona_id', Colaborador: 'empresa_alocada_id' };\n",
    "\n          const filterInContext = async (entityName, criterios = {}, order = undefined, limit = undefined, campo = 'empresa_id') => {\n                   const ENTITY_CONTEXT_FIELD = { Fornecedor: 'empresa_dona_id', Transportadora: 'empresa_dona_id', Colaborador: 'empresa_alocada_id' };\n"
  ],
  [
    "                       limit: limit || 100,\n                       ...(skip > 0 ? { skip } : {}),\n                     });\n",
    "                       limit: limit || 100,\n                     });\n"
  ],
  [
    "                     limit: limit || 100,\n                     ...(skip > 0 ? { skip } : {}),\n                   });\n",
    "                     limit: limit || 100,\n                   });\n"
  ]
];

export function contextReadRemainder(file, text) {
  if (file !== 'src/components/lib/useContextoVisual.jsx') return text;
  let source = text.replace(/\r\n/g, '\n');
  for (const [current, previous] of [...paginationHunks, ...contextReadHunks]) {
    assert.equal(source.split(current).length - 1, 1, 'exact context read hunk');
    source = source.replace(current, previous);
  }
  return source;
}
