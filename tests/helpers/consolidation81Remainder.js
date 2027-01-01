import { cadastroKpiRemainder } from './cadastroKpiRemainder.js';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { clienteLocaisReviewRemainder } from './clienteLocaisReviewRemainder.js';
import { clienteLocaisPurposeRemainder } from './clienteLocaisPurposeRemainder.js';
import { fornecedorHttpRemainder } from './fornecedorHttpRemainder.js';
import { produtoCatalogoRemainder } from './produtoCatalogoRemainder.js';
import { clienteContatosHunks, clienteContatosRemainder, clienteContatosHistoricalInput } from './clienteContatosRemainder.js';
export const consolidation81Hunks={
  "src/api/base44Client.js": {
    "hash": "5f36584a17fce4cfe46b1298942caae2575dd7866e77ff0a20d9c8daa4e16b6b",
    "hunks": [
      [
        // Achado 6694327032 / #591: HTTP não grava upsertConfig no store local.
        "        }\n        // Parecer 6694327032: em HTTP, upsertConfig não pode gravar no store local\n        // e fingir sucesso remoto. Modo local explícito permanece em resolveBase44Client.\n        if (name === 'upsertConfig') {\n          throw Object.assign(new Error('UPSERT_CONFIG_HTTP_UNAVAILABLE'), {\n            code: 'UPSERT_CONFIG_HTTP_UNAVAILABLE',\n            status: 503,\n          });\n        }\n        return localBase44.functions.invoke(name, payload);",
        "        }\n        return localBase44.functions.invoke(name, payload);"
      ],
      [
        "} from './localAuthSessionPolicy.js';\nimport { createHttpApiClient } from './httpApiClient.js';\nimport { HTTP_CONTEXT_CHANGED } from './erpHttpSession.js';\nimport { runLocalEntityReadFunction, notifyEntityApiAccess } from './localEntityReadApi.js';\nimport {\n  countEntitiesTouchesHttpPilot,\n  runHttpPilotAwareCountEntities,",
        "} from './localAuthSessionPolicy.js';\nimport { createHttpApiClient } from './httpApiClient.js';\nimport { HTTP_CONTEXT_CHANGED } from './erpHttpSession.js';\nimport { runLocalEntityReadFunction } from './localEntityReadApi.js';\nimport {\n  countEntitiesTouchesHttpPilot,\n  runHttpPilotAwareCountEntities,"
      ],
      [
        "  const entities = new Proxy(localBase44.entities || {}, {\n    get(target, prop, receiver) {\n      if (typeof prop === 'string' && pilotSet.has(prop)) {\n        if (http.entities[prop]) return notifyEntityApiAccess(entities, prop, http.entities[prop], 'http');\n      }\n      const api = Reflect.get(target, prop, receiver);\n      return typeof prop === 'string' ? notifyEntityApiAccess(entities, prop, api) : api;\n    },\n  });\n",
        "  const entities = new Proxy(localBase44.entities || {}, {\n    get(target, prop, receiver) {\n      if (typeof prop === 'string' && pilotSet.has(prop)) {\n        if (http.entities[prop]) return http.entities[prop];\n      }\n      return Reflect.get(target, prop, receiver);\n    },\n  });\n"
      ],
      [
        // #591: listagem Cliente via BFF (fonte local ≠ contagem API).
        "import {\n  HTTP_PILOT_ENTITIES,\n  isHttpClienteListEnabled,\n  isHttpExpedicaoEnabled as expedicaoFlag,\n  resolveErpApiBaseUrl,\n  resolveErpBackendMode,\n  resolveHttpPilotEntities,\n} from './runtimeBackend.js';",
        "import {\n  HTTP_PILOT_ENTITIES,\n  isHttpExpedicaoEnabled as expedicaoFlag,\n  resolveErpApiBaseUrl,\n  resolveErpBackendMode,\n  resolveHttpPilotEntities,\n} from './runtimeBackend.js';"
      ],
      [
        "export const isHttpCliente360Enabled = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_CLIENTE_360 === 'true';\n/** Listagem Cliente via BFF (CLIENTE_360 ou CLIENTE). Sem flag: store local ≠ API. */\nexport { isHttpClienteListEnabled };\n/** @type {boolean} */\nexport const isHttpClienteListMode = isHttpClienteListEnabled(import.meta.env);\n",
        "export const isHttpCliente360Enabled = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_CLIENTE_360 === 'true';\n"
      ]
    ]
  },
  "src/api/localEntityReadApi.js": {
    "hash": "3568b7616d06805265be268fc0071c048695b9e9f0f5226854b3bff3e28ee012",
    "hunks": [
      [
        "  };\n};\n\n/** Access observation is local instrumentation, never backend authorization.\n * @type {WeakMap<object, Set<(name:string, api:unknown)=>void>>} */\nconst entityApiObservers = new WeakMap();\n/** @type {WeakMap<object, Set<string>>} */\nconst observingEntityNames = new WeakMap();\n/** @type {WeakMap<object, Map<string, 'local'|'http'>>} */\nconst entityApiTransports = new WeakMap();\n\n/** HTTP owns its tenant headers and payload schema; a local stamper must not rewrite them.\n * @param {object} root @param {string} name */\nexport function isHttpEntityApiAccess(root, name) {\n  return entityApiTransports.get(root)?.get(name) === 'http';\n}\n\n/** @param {object} root @param {(name:string, api:unknown)=>void} observer */\nexport function observeEntityApiAccess(root, observer) {\n  let observers = entityApiObservers.get(root);\n  if (!observers) { observers = new Set(); entityApiObservers.set(root, observers); }\n  observers.add(observer);\n  let released = false;\n  return () => {\n    if (released) return;\n    released = true;\n    observers.delete(observer);\n    if (!observers.size) entityApiObservers.delete(root);\n  };\n}\n\n/** @template T @param {object} root @param {string} name @param {T} api\n * @param {'local'|'http'} [transport] @returns {T} */\nexport function notifyEntityApiAccess(root, name, api, transport = 'local') {\n  let transports = entityApiTransports.get(root);\n  if (!transports) { transports = new Map(); entityApiTransports.set(root, transports); }\n  transports.set(name, transport);\n  const observers = entityApiObservers.get(root);\n  if (!observers?.size) return api;\n  let active = observingEntityNames.get(root);\n  if (active?.has(name)) return api;\n  if (!active) { active = new Set(); observingEntityNames.set(root, active); }\n  active.add(name);\n  try {\n    for (const observer of [...observers]) observer(name, api);\n    return api;\n  } finally {\n    active.delete(name);\n    if (!active.size) observingEntityNames.delete(root);\n  }\n}\n\n/**\n * Mantem o carregamento tardio das entidades e a mesma instancia por nome.\n * @template T\n * @param {(entityName:string)=>T} createEntityApi\n * @returns {Record<string,T>}\n */\nexport const createLocalEntityProxy = (createEntityApi) => {\n const root = new Proxy({}, {\n  get(target, prop) {\n    if (typeof prop !== 'string') return undefined;\n    if (!target[prop]) target[prop] = createEntityApi(prop);\n    return notifyEntityApiAccess(root, prop, target[prop]);\n  },\n });\n return root;\n};\n",
        "  };\n};\n\n/**\n * Mantem o carregamento tardio das entidades e a mesma instancia por nome.\n * @template T\n * @param {(entityName: string) => T} createEntityApi\n * @returns {Record<string, T>}\n */\nexport const createLocalEntityProxy = (createEntityApi) => new Proxy({}, {\n  get(target, prop) {\n    if (typeof prop !== 'string') return undefined;\n    if (!target[prop]) target[prop] = createEntityApi(prop);\n    return target[prop];\n  },\n});\n"
      ]
    ]
  },
  "src/components/lib/GlobalContextStamp.jsx": {
    "hash": "7f0b3f715e65ef338919b232b9c880df8e843d0c23da224abb4b802f77792c67",
    "hunks": [
      [
        "import React, { useEffect } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport { observeEntityApiAccess, isHttpEntityApiAccess } from \"@/api/localEntityReadApi\";\n\n/**\n * GlobalContextStamp",
        "import React, { useEffect } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\n\n/**\n * GlobalContextStamp"
      ],
      [
        "/** @type {WeakMap<object, {refs: Set<StampRef>, restore: () => void}>} */\nconst installedStamps = new WeakMap();\n\n/** Context stamping is not backend authorization. Existing local/HTTP proxies report lazy access.\n * @param {typeof base44.entities} root @param {StampRef} contextRef */\nexport function installContextStamp(root, contextRef) {\n  const installed = installedStamps.get(root);",
        "/** @type {WeakMap<object, {refs: Set<StampRef>, restore: () => void}>} */\nconst installedStamps = new WeakMap();\n\n/** Context stamping is not backend authorization. Only already-materialized APIs are wrapped.\n * @param {typeof base44.entities} root @param {StampRef} contextRef */\nexport function installContextStamp(root, contextRef) {\n  const installed = installedStamps.get(root);"
      ],
      [
        "  const refs = new Set([contextRef]);\n  /** @type {Array<() => void>} */\n  const restorers = [];\n  const patched = new WeakSet();\n  /** @type {undefined|(()=>void)} */\n  let stopObserving;\n  const restore = () => { stopObserving?.(); for (const undo of restorers.reverse()) undo(); };\n  const currentContext = () => {\n    const contexts = [...refs].map(ref => ref.current);\n    const current = contexts.at(-1);",
        "  const refs = new Set([contextRef]);\n  /** @type {Array<() => void>} */\n  const restorers = [];\n  const restore = () => { for (const undo of restorers.reverse()) undo(); };\n  const currentContext = () => {\n    const contexts = [...refs].map(ref => ref.current);\n    const current = contexts.at(-1);"
      ],
      [
        "    if (!filter?.group_id) throw new Error('Grupo obrigatorio para leitura contextual.');\n    return filter;\n  };\n  /** @param {string} name @param {unknown} candidate */\n  const patchApi = (name, candidate) => {\n      if (SKIP_ENTITY_PATCH.has(name) || isHttpEntityApiAccess(root, name)\n        || !candidate || typeof candidate !== 'object' || patched.has(candidate)) return;\n      // Only APIs shaped like this existing entity dictionary can be instrumented.\n      const api = root[name];\n      if (api !== candidate) throw new Error('API de entidade alterada durante instalacao.');\n      const start = restorers.length;\n      try {\n      const original = { create: api.create, bulkCreate: api.bulkCreate, update: api.update, filter: api.filter, list: api.list };\n      const create = original.create && ((dados) => original.create.call(api, stamp(dados)));\n      const bulkCreate = original.bulkCreate && ((lista) => {",
        "    if (!filter?.group_id) throw new Error('Grupo obrigatorio para leitura contextual.');\n    return filter;\n  };\n  try {\n    for (const name of Object.keys(root)) {\n      if (SKIP_ENTITY_PATCH.has(name)) continue;\n      const api = root[name];\n      if (!api || typeof api !== 'object') continue;\n      const original = { create: api.create, bulkCreate: api.bulkCreate, update: api.update, filter: api.filter, list: api.list };\n      const create = original.create && ((dados) => original.create.call(api, stamp(dados)));\n      const bulkCreate = original.bulkCreate && ((lista) => {"
      ],
      [
        "      if (update) { api.update = update; restorers.push(() => { if (api.update === update) api.update = original.update; }); }\n      if (filter) { api.filter = filter; restorers.push(() => { if (api.filter === filter) api.filter = original.filter; }); }\n      if (list) { api.list = list; restorers.push(() => { if (api.list === list) api.list = original.list; }); }\n      patched.add(candidate);\n      } catch {\n        for (const undo of restorers.splice(start).reverse()) undo();\n        throw new Error('Falha ao instalar carimbo multiempresa.');\n      }\n  };\n  try {\n    for (const name of Object.keys(root)) patchApi(name, root[name]);\n    stopObserving = observeEntityApiAccess(root, patchApi);\n  } catch {\n    restore();\n    throw new Error('Falha ao instalar carimbo multiempresa.');",
        "      if (update) { api.update = update; restorers.push(() => { if (api.update === update) api.update = original.update; }); }\n      if (filter) { api.filter = filter; restorers.push(() => { if (api.filter === filter) api.filter = original.filter; }); }\n      if (list) { api.list = list; restorers.push(() => { if (api.list === list) api.list = original.list; }); }\n    }\n  } catch {\n    restore();\n    throw new Error('Falha ao instalar carimbo multiempresa.');"
      ]
    ]
  }
};
const bankHttpReadHunks81 = {
  "src/api/base44Client.js": [
    ["import { createClient } from '@base44/sdk';\nimport { bankEntityReadSection } from '../../base44/functions/_lib/security/entityReadPolicy/bankEntityReadPolicy.js';\nimport { appParams } from '@/lib/app-params';\nimport { localBase44, localApiUser as localOnlyUser } from './localBase44Client.js';\n", "import { createClient } from '@base44/sdk';\nimport { appParams } from '@/lib/app-params';\nimport { localBase44, localApiUser as localOnlyUser } from './localBase44Client.js';\n"],
    ["import {\n  countEntitiesTouchesHttpPilot,\n  listCountEntityNames,\n  runHttpPilotAwareCountEntities,\n} from './httpPilotCountBridge.js';\n", "import {\n  countEntitiesTouchesHttpPilot,\n  runHttpPilotAwareCountEntities,\n} from './httpPilotCountBridge.js';\n"],
    ["            });\n          }\n          if (bankEntityReadSection(entityName)) throw unavailableBankRead();\n        }\n        if (name === 'countEntities') {\n          if (listCountEntityNames(payload).some(entity => bankEntityReadSection(entity) &&\n            (!pilotSet.has(entity) || !http.entities?.[entity]))) throw unavailableBankRead();\n          // Batch (useEntityCounts) e single: piloto HTTP; senao store local.\n          // Sem isso o badge \"Clientes: 0\" diverge da lista HTTP (n>0).\n", "            });\n          }\n        }\n        if (name === 'countEntities') {\n          // Batch (useEntityCounts) e single: piloto HTTP; senao store local.\n          // Sem isso o badge \"Clientes: 0\" diverge da lista HTTP (n>0).\n"],
    ["    _backend: 'http',\n  };\n}\n\nfunction unavailableBankRead() {\n  return Object.assign(new Error('A consulta bancária requer a API financeira.'), {\n    code: 'BANK_ENTITY_HTTP_READ_UNAVAILABLE',\n    status: 503,\n  });\n}\n\n", "    _backend: 'http',\n  };\n}\n\n"],
  ],
};

export function consolidation81Remainder(file,text,verify=true){
  for (const [current, previous] of bankHttpReadHunks81[file] || []) {
    text = text.replace(/\r\n/g, '\n');
    assert.equal(text.split(current).length, 2, 'exact HTTP bank read hunk');
    text = text.replace(current, () => previous);
  }
 if (file === 'src/api/localEntityReadApi.js') {
   const hunks = [
     [' *   scopeEvents?: boolean,\n', ''],
     ["      const scopedListener = dependencies.scopeEvents ? (event) => {\n        let records;\n        try {\n          records = dependencies.applyReadScope(dependencies.loadDb(), entityName, [event.data]);\n        } catch {\n          return;\n        }\n        if (records.length) listener({ ...event, data: records[0] });\n      } : listener;\n      dependencies.listeners.get(entityName)?.add(scopedListener);\n      return () => dependencies.listeners.get(entityName)?.delete(scopedListener);", "      dependencies.listeners.get(entityName)?.add(listener);\n      return () => dependencies.listeners.get(entityName)?.delete(listener);"],
   ];
   for (const [after, before] of hunks) {
     assert.equal(text.split(after).length, 2, 'exact scoped bank subscription');
     text = text.replace(after, () => before);
   }
 }
  text = cadastroKpiRemainder(file, text);
 if(file==='src/api/base44Client.js')text=produtoCatalogoRemainder(file,text);
 return exactSourceRemainder(file,clienteContatosRemainder(file,text),consolidation81Hunks[file],verify);
}
export function clienteConferenciaRemainder(file,text,verify=true){
 return clienteConferenciaHistoricalRemainder(file,clienteSelectedReferenceRemainder(file,text,verify),verify);
}
export function clienteSelectedReferenceRemainder(file,text,verify=true){
 text=clienteLocaisReviewRemainder(file,clienteLocaisPurposeRemainder(file,text));
 const source=fornecedorHttpRemainder(file,text).replace(/\r\n/g,'\n'), entry=clienteSelectedReferenceHunks[file];
 if(entry && crypto.createHash('sha256').update(source).digest('hex')===clienteContatosHunks[file]?.hash){
   // This exact already-peeled ancestor has a whole-file pin; never skip missing hunks for arbitrary input.
   const remaining=entry.hunks.filter(([after])=>source.includes(after));
   return exactSourceRemainder(file,source,{...entry,hunks:remaining},true);
 }
 return exactSourceRemainder(file,source,entry,verify);
}
export function clienteConferenciaHistoricalRemainder(file,text,verify=true){return exactSourceRemainder(file,clienteContatosHistoricalInput(file,text,source=>clienteSelectedReferenceRemainder(file,source,verify)),clienteConferenciaHunks[file],verify);}
function exactSourceRemainder(file,text,entry,verify){
 if(!entry)return text;
 let source=text.replace(/\r\n/g,'\n');
 for(const [after,before] of entry.hunks){assert.equal(source.split(after).length,2,file+': exact identity/checksum hunk');source=source.replace(after,()=>before);}
 if(entry===clienteConferenciaHunks['tests/cursor-identidade-consolidacao.test.js']){
   const centroOperacaoReview = "      if (name === 'CentroOperacao') {\n        // Preserva a comparação histórica fora dos trechos corrigidos de CEP, GPS e responsáveis.\n        for (const [before, after] of [\n          [\"import React, { useState } from \\\"react\\\";\\nimport { base44 } from \\\"@/api/base44Client\\\";\\n\", \"import React from \\\"react\\\";\\nimport { base44 } from \\\"@/api/base44Client\\\";\\n\"],\n          [\"const sanitizeEndereco = (endereco = {}) => Object.fromEntries(Object.entries(endereco || {}).map(([key, value]) => [key, sanitizeText(value, 180)]));\\nconst sanitizeGeo = (geo = {}) => ({\\n  latitude: Number.isFinite(Number(geo?.latitude)) ? Number(geo.latitude) : null,\\n  longitude: Number.isFinite(Number(geo?.longitude)) ? Number(geo.longitude) : null,\\n  google_maps_url: sanitizeText(geo?.google_maps_url, 500)\\n\", \"const sanitizeEndereco = (endereco = {}) => Object.fromEntries(Object.entries(endereco || {}).map(([key, value]) => [key, sanitizeText(value, 180)]));\\nconst sanitizeCoordinate = (value) => {\\n  if (value == null || String(value).trim() === \\\"\\\") return null;\\n  const coordinate = Number(value);\\n  return Number.isFinite(coordinate) ? coordinate : null;\\n};\\nconst sanitizeGeo = (geo = {}) => ({\\n  latitude: sanitizeCoordinate(geo?.latitude),\\n  longitude: sanitizeCoordinate(geo?.longitude),\\n  google_maps_url: sanitizeText(geo?.google_maps_url, 500)\\n\"],\n          [\"\\n  const handleCEPFound = async (endereco) => {\\n    if (!podeSalvar) return;\\n    const enderecoLimpo = sanitizeEndereco(endereco);\\n    setFormData({ ...formData, endereco: enderecoLimpo });\\n    const enderecoCompleto = enderecoLimpo.logradouro + \\\", \\\" + (enderecoLimpo.numero || \\\"s/n\\\") + \\\" - \\\" + enderecoLimpo.cidade + \\\", \\\" + enderecoLimpo.estado;\\n    toast.info('IA buscando coordenadas GPS...');\\n    setTimeout(() => {\\n      setFormData(prev => ({\\n        ...prev,\\n        geolocalizacao: {\\n          latitude: -23.550520,\\n          longitude: -46.633308,\\n          google_maps_url: \\\"https://www.google.com/maps/search/?api=1&query=\\\" + encodeURIComponent(enderecoCompleto)\\n        }\\n      }));\\n      toast.success('Coordenadas GPS salvas automaticamente');\\n    }, 1000);\\n  };\\n\\n\", \"\\n  const handleCEPFound = (endereco) => {\\n    if (!podeSalvar) return;\\n    const enderecoLimpo = sanitizeEndereco(endereco);\\n    const busca = [enderecoLimpo.logradouro, enderecoLimpo.numero, enderecoLimpo.cidade, enderecoLimpo.estado, enderecoLimpo.cep]\\n      .filter(Boolean).join(\\\", \\\");\\n    setFormData(prev => ({\\n      ...prev,\\n      endereco: enderecoLimpo,\\n      geolocalizacao: {\\n        latitude: null,\\n        longitude: null,\\n        google_maps_url: busca ? \\\"https://www.google.com/maps/search/?api=1&query=\\\" + encodeURIComponent(busca) : \\\"\\\"\\n      }\\n    }));\\n  };\\n  const { latitude, longitude } = sanitizeGeo(formData.geolocalizacao);\\n\\n\"],\n          [\"\\n      {formData.geolocalizacao?.latitude && (\\n        <Card className=\\\"border-green-200 bg-green-50\\\"><CardContent className=\\\"p-3\\\"><div className=\\\"flex items-center gap-2\\\"><MapPin className=\\\"w-4 h-4 text-green-600\\\" /><p className=\\\"text-sm\\\"><strong>GPS:</strong> {formData.geolocalizacao.latitude.toFixed(6)}, {formData.geolocalizacao.longitude.toFixed(6)}</p></div></CardContent></Card>\\n      )}\\n\", \"\\n      {latitude !== null && longitude !== null && (\\n        <Card className=\\\"border-green-200 bg-green-50\\\"><CardContent className=\\\"p-3\\\"><div className=\\\"flex items-center gap-2\\\"><MapPin className=\\\"w-4 h-4 text-green-600\\\" /><p className=\\\"text-sm\\\"><strong>GPS:</strong> {latitude.toFixed(6)}, {longitude.toFixed(6)}</p></div></CardContent></Card>\\n      )}\\n\"],\n          [\"import { base44 } from \\\"@/api/base44Client\\\";\\n\", \"\"],\n          [\"  const { canCreate, canEdit } = usePermissions();\\n  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();\\n\", \"  const { canCreate, canEdit, user } = usePermissions();\\n  const { empresaAtual, grupoAtual, contexto, contextoCanonico, contextoValido: contextoAutorizado, filterInContext } = useContextoVisual();\\n\"],\n          [\"  const { data: colaboradores = [] } = useQuery({\\n\", \"  const podeConsultarResponsaveis = contextoAutorizado && podeSalvar && Boolean(user?.id);\\n  const { data: colaboradores = [] } = useQuery({\\n\"],\n          [\"    queryKey: ['colaboradores-centro-operacao', groupId, empresaAtual?.id],\\n    queryFn: () => base44.entities.Colaborador.list(),\\n    enabled: contextoValido,\\n\", \"    queryKey: ['colaboradores-centro-operacao', contextoCanonico?.scopeType, contextoCanonico?.groupId, contextoCanonico?.empresaId, user?.id],\\n    queryFn: () => filterInContext('Colaborador', contextoCanonico.scopeType === 'empresa' ? { empresa_alocada_id: contextoCanonico.empresaId } : {}, 'nome_completo', 200),\\n    enabled: podeConsultarResponsaveis,\\n\"],\n          [\"            {colaboradores.map(c => (<SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>))}\\n\", \"            {(podeConsultarResponsaveis ? colaboradores : []).map(c => (<SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>))}\\n\"],\n          [\"import { useQuery } from \\\"@tanstack/react-query\\\";\", \"import { useQuery } from \\\"@tanstack/react-query\\\";\\nimport useCadastroFormScopeGuard from './hooks/useCadastroFormScopeGuard';\"],\n          [\"  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);\", \"  const { isCurrent } = useCadastroFormScopeGuard(contextoCanonico?.groupId, contextoCanonico?.empresaId);\\n  const contextoValido = contextoAutorizado && isCurrent();\"],\n          [\"const podeConsultarResponsaveis = contextoAutorizado &&\", \"const podeConsultarResponsaveis = contextoValido &&\"],\n          [\"    if (!podeSalvar) return;\", \"    if (!podeSalvar || !contextoValido || !isCurrent()) return;\"],\n          [\"    if (!contextoValido) {\\n      toast.error('Selecione um grupo ou empresa antes de salvar.');\", \"    if (!contextoValido || !isCurrent()) {\\n      toast.error('Reabra o cadastro no grupo ou empresa ativos antes de salvar.');\"],\n          [\"  return (\\n    <form onSubmit={handleSubmit}\", \"  if (!contextoValido) {\\n    return <p role=\\\"status\\\">Selecione um contexto autorizado e reabra o cadastro.</p>;\\n  }\\n\\n  return (\\n    <form onSubmit={handleSubmit}\"],\n        ]) {\n          assert.equal(expected.split(before).length, 2, 'Trecho histórico do Centro de Operação ausente');\n          expected = expected.replace(before, after);\n        }\n      }\n";
   if (source.includes("Preserva a comparação histórica fora dos trechos corrigidos de CEP, GPS e responsáveis.")) {
     assert.equal(source.split(centroOperacaoReview).length, 2, file + ': revisão exata do Centro de Operação');
     source = source.replace(centroOperacaoReview, '');
   }
   const start="// Exact copy and accessibility additions reviewed against 79e5a061.\n";
   const end="test('ten ID-only additions retain every existing handler context permission and field'";
   assert.equal(source.split(start).length,2,file+': registration presentation start');
   assert.equal(source.split(end).length,2,file+': registration presentation end');
   const from=source.indexOf(start),to=source.indexOf(end);
   assert.ok(to>from,file+': registration presentation boundaries');
   assert.equal(crypto.createHash('sha256').update(source.slice(from,to)).digest('hex'),'03526df7220bf48295d3e141ba656f25ea99276dd91b59645483764f0aef2697');
   source=source.slice(0,from)+source.slice(to);
 }
 if(verify)assert.equal(crypto.createHash('sha256').update(source).digest('hex'),entry.hash,file+': entire previous source');
 return text.includes('\r\n')?source.replace(/\n/g,'\r\n'):source;
}

export const clienteConferenciaHunks={
  "server/src/api/router.ts": {
    "hash": "073952b5b23b414dd4e6686000f8158c036cc1feb39bbdf311a46bce2e9b21a5",
    "hunks": [
      [
        "router.get('/api/v1/clientes', requireTenantScope, async (req, res, next) => {\n    try {\n      const operacao = parseProdutoOperation(req.query.operacao);\n      if (operacao) {\n        if (!operationalClienteQuery.safeParse(req.query).success) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid operational customer selector');\n        res.setHeader('Cache-Control', 'no-store');\n      }\n      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;\n      const orderBy = orderByRaw === 'nome' || orderByRaw === 'codigo' ? orderByRaw : undefined;\n      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;\n      const orderDir = orderDirRaw === 'desc' || orderDirRaw === 'asc' ? orderDirRaw : undefined;\n      const page = await service.list(ctxFromReq(req), {\n        operacao,\n        ativo: parseAtivoQuery(req.query.ativo),\n        search: req.query.search ? String(req.query.search) : undefined,\n        codigo: req.query.codigo ? String(req.query.codigo) : undefined,\n        documento: req.query.documento ? String(req.query.documento) : undefined,\n        orderBy,\n        orderDir,\n        limit: req.query.limit ? Number(req.query.limit) : undefined,\n        offset: req.query.offset ? Number(req.query.offset) : undefined,\n      });\n      res.json(page);\n    } catch (error) {\n      next(error);\n    }\n  });\n\n",
        "router.get('/api/v1/clientes', requireTenantScope, async (req, res, next) => {\n    try {\n      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;\n      const orderBy = orderByRaw === 'nome' || orderByRaw === 'codigo' ? orderByRaw : undefined;\n      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;\n      const orderDir = orderDirRaw === 'desc' || orderDirRaw === 'asc' ? orderDirRaw : undefined;\n      const page = await service.list(ctxFromReq(req), {\n        ativo: parseAtivoQuery(req.query.ativo),\n        search: req.query.search ? String(req.query.search) : undefined,\n        codigo: req.query.codigo ? String(req.query.codigo) : undefined,\n        documento: req.query.documento ? String(req.query.documento) : undefined,\n        orderBy,\n        orderDir,\n        limit: req.query.limit ? Number(req.query.limit) : undefined,\n        offset: req.query.offset ? Number(req.query.offset) : undefined,\n      });\n      res.json(page);\n    } catch (error) {\n      next(error);\n    }\n  });\n\n"
      ],
      [
        "  const relationshipPath = '/api/v1/clientes/:clienteId/empresas';\n  const operationalClienteQuery = z.object({\n    operacao: z.literal('true'), ativo: z.literal('true').optional(),\n    search: z.string().trim().max(200).optional(),\n    order_by: z.enum(['codigo','nome']).optional(), order_dir: z.enum(['asc','desc']).optional(),\n    limit: z.string().regex(/^[1-9]\\d{0,2}$/).transform(Number).refine(n => n <= 200).optional(),\n    offset: z.string().regex(/^(0|[1-9]\\d*)$/).transform(Number).refine(Number.isSafeInteger).optional(),\n  }).strict();",
        "  const relationshipPath = '/api/v1/clientes/:clienteId/empresas';"
      ],
      [
        "    } catch (error) {\n      next(error);\n    }\n  });\n\n  router.post('/api/v1/clientes/conferencia-legado', requireTenantScope, async (req, res, next) => {\n    try {\n      if (req.authVerified !== true) throw new AppError(401, 'AUTH_REQUIRED', 'Verified Supabase session required');\n      res.set('cache-control', 'no-store');\n      res.json({ data: await service.conferirLegado(ctxFromReq(req), req.body) });\n    } catch (error) { next(error); }\n  });\n\n  router.get('/api/v1/clientes/sugestao-vinculo', requireTenantScope, async (req, res, next) => {\n",
        "    } catch (error) {\n      next(error);\n    }\n  });\n\n  router.get('/api/v1/clientes/sugestao-vinculo', requireTenantScope, async (req, res, next) => {\n"
      ],
      [
        "        clienteEmpresaId: typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : undefined,\n        clienteId: typeof req.query.clienteId === 'string'\n          ? req.query.clienteId\n          : (typeof req.query.cliente_id === 'string' ? req.query.cliente_id : undefined),\n        tipoOperacao: typeof req.query.tipoOperacao === 'string' ? req.query.tipoOperacao : undefined,\n",
        "        clienteEmpresaId: typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : undefined,\n        tipoOperacao: typeof req.query.tipoOperacao === 'string' ? req.query.tipoOperacao : undefined,\n"
      ]
    ]
  },
  "server/src/services/clienteService.ts": {
    "hash": "87be7feaf5b33181ca9c3f4aa0dcfc3f2261a52280d399f7e951b56a6c9ce00d",
    "hunks": [
      [
        "export type ClienteListOptions = {\n  operacao?: boolean;\n  ativo?: boolean;",
        "export type ClienteListOptions = {\n  ativo?: boolean;"
      ],
      [
        "    if (options.operacao) {\n      if (!ctx.empresaId) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');\n      if (options.ativo === false || (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1 || options.limit > 200))\n        || (options.offset !== undefined && (!Number.isSafeInteger(options.offset) || options.offset < 0))\n        || (options.search !== undefined && (options.search.length > 200 || options.search !== options.search.trim()))) {\n        throw new AppError(422, 'VALIDATION_ERROR', 'Invalid operational customer selector');\n      }\n      await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId);\n    }\n    const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);\n    const offset = Math.max(options.offset ?? 0, 0);",
        "    const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);\n    const offset = Math.max(options.offset ?? 0, 0);"
      ],
      [
        "      groupId: ctx.groupId,\n      empresaId: ctx.empresaId,\n      operacao: options.operacao,\n      ativo,\n      search: options.search,",
        "      groupId: ctx.groupId,\n      empresaId: ctx.empresaId,\n      ativo,\n      search: options.search,"
      ],
      [
        "    if (options.operacao) await this.assertPermission(ctx, 'visualizar');\n    return {\n      data: page.rows,\n      meta: {",
        "    return {\n      data: page.rows,\n      meta: {"
      ],
      [
        "import { conferirClientesLegado } from './clienteConferencia.js';\nimport type { DbQueryExecutor } from '../db/client.js';\nimport type { AuditRepository, RequestContext } from '../audit/types.js';\nimport { sanitizeClienteAudit } from '../audit/clienteAuditSnapshot.js';\n",
        "import type { DbQueryExecutor } from '../db/client.js';\nimport type { AuditRepository, RequestContext } from '../audit/types.js';\nimport { sanitizeClienteAudit } from '../audit/clienteAuditSnapshot.js';\n"
      ],
      [
        "      tabelaPrecoRepo,\n      condicaoPagamentoRepo,\n    );\n  }\n\n  conferirLegado(ctx: RequestContext, input: unknown) {\n    return conferirClientesLegado(this.repo, this.rbacGuard, ctx, input);\n  }\n\n  async list(ctx: RequestContext, options: ClienteListOptions = {}) {\n",
        "      tabelaPrecoRepo,\n      condicaoPagamentoRepo,\n    );\n  }\n\n  async list(ctx: RequestContext, options: ClienteListOptions = {}) {\n"
      ]
    ]
  },
  "tests/cursor-identidade-consolidacao.test.js": {
    "hash": "53ed9f426d401e667420af481766664c1eed030fcaa592b351f875833368bd40",
    "hunks": [
      ["test('legacy MASTER_CODE readonly rendering remains equivalent by default', () => {\n  const before = field(head(fieldPath)), after = field(read(fieldPath));\n  for (const props of [{ action: 'codigo-registro-synthetic' },\n    { action: 'codigo-registro-synthetic', hasId: true, entityId: '0007', value: '000012' },\n    { action: 'codigo-registro-synthetic', hasId: true, entityId: 0, value: 0 },\n    { action: 'synthetic', hasId: true, entityId: null, value: '' }]) {\n    const html = markup(after, props);\n    const controlIds = [...html.matchAll(/<input id=\"([^\"]+)\"/g)].map(match => match[1]);\n    const labelIds = [...html.matchAll(/<label for=\"([^\"]+)\"/g)].map(match => match[1]);\n    assert.equal(controlIds.length, (html.match(/<input/g) || []).length);\n    assert.deepEqual(labelIds, controlIds);\n    const withoutAssociations = html.replace(/(<label) for=\"[^\"]+\"|(<input) id=\"[^\"]+\"/g,\n      (_, label, input) => label || input);\n    assert.equal(withoutAssociations, markup(before, props));\n  }\n  const together = renderToStaticMarkup(React.createElement('div', null,\n    React.createElement(after, { action: 'codigo-registro-synthetic', hasId: true, entityId: 'a' }),\n    React.createElement(after, { action: 'codigo-registro-synthetic', hasId: true, entityId: 'b' })));\n  const ids = [...together.matchAll(/<input id=\"([^\"]+)\"/g)].map(match => match[1]);\n  assert.equal(ids.length, 4);\n  assert.equal(new Set(ids).size, ids.length);\n  assert.doesNotMatch(read(fieldPath), /localStorage|sessionStorage|fetch\\(|InvokeLLM|createInContext|updateInContext/);\n});", "test('legacy MASTER_CODE readonly rendering remains equivalent by default', () => {\n  const before = field(head(fieldPath)), after = field(read(fieldPath));\n  for (const props of [{ action: 'codigo-registro-synthetic' },\n    { action: 'codigo-registro-synthetic', hasId: true, entityId: '0007', value: '000012' },\n    { action: 'codigo-registro-synthetic', hasId: true, entityId: 0, value: 0 },\n    { action: 'synthetic', hasId: true, entityId: null, value: '' }]) assert.equal(markup(after, props), markup(before, props));\n  assert.doesNotMatch(read(fieldPath), /localStorage|sessionStorage|fetch\\(|InvokeLLM|createInContext|updateInContext/);\n});"],
      [
        "// Coorte ID-only restante (golden e36231b3). Operador/Condicao/MoedaIndice/ContatoB2B\n// graduaram para useCadastroReopenOnIdentity — cobertos no teste seguinte.\nconst forms = ['CadastroFiscal', 'CentroOperacao', 'GrupoEmpresarial', 'Usuario',\n  'ConfiguracaoBoletos', 'Webhook'];\nconst graduatedReopen = {\n  OperadorCaixa: 'operadorBoundId',\n  CondicaoComercial: 'condicaoBoundId',\n  MoedaIndice: 'moedaBoundId',\n  ContatoB2B: 'contatoBoundId',\n};\n",
        "const forms = ['CadastroFiscal', 'ContatoB2B', 'CentroOperacao', 'GrupoEmpresarial', 'Usuario', 'OperadorCaixa',\n  'MoedaIndice', 'CondicaoComercial', 'ConfiguracaoBoletos', 'Webhook'];\n"
      ],
      [
        "test('remaining ID-only additions retain every existing handler context permission and field', () => {",
        "test('ten ID-only additions retain every existing handler context permission and field', () => {"
      ],
      [
        "const reopened = ['CadastroFiscal', 'CentroOperacao', 'GrupoEmpresarial', 'Usuario', 'ConfiguracaoBoletos', 'Webhook'].includes(name);",
        "const reopened = ['CadastroFiscal', 'CentroOperacao', 'ContatoB2B', 'GrupoEmpresarial', 'Usuario', 'ConfiguracaoBoletos', 'Webhook'].includes(name);"
      ],
      [
        "\n\ntest('OperadorCaixa CondicaoComercial MoedaIndice e ContatoB2B graduaram ID-only → reopen canônico com boundId', () => {\n  for (const [name, boundId] of Object.entries(graduatedReopen)) {\n    assert.equal(Object.hasOwn(MASTER_CODE_SPECS, name), false, `Master code contract must not be hidden: ${name}`);\n    const path = `src/components/cadastros/${name}Form.jsx`;\n    const source = read(path);\n    const ast = tree(path, source);\n    assert.match(source, /useCadastroReopenOnIdentity/);\n    assert.match(source, new RegExp(boundId));\n    assert.doesNotMatch(source, /prevUpdatedRef/);\n    assert.doesNotMatch(source, /useCadastroRecordState/);\n    let fields = 0;\n    const visit = (node) => {\n      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === 'CadastroCodigoRegistroField') {\n        const attrs = node.attributes.properties;\n        assert.ok(attrs.some(a => a.name?.getText(ast) === 'idOnly' && !a.initializer));\n        assert.equal(attrs.find(a => a.name?.getText(ast) === 'entityId').initializer.expression.getText(ast), boundId);\n        assert.equal(attrs.find(a => a.name?.getText(ast) === 'hasId').initializer.expression.getText(ast), `Boolean(${boundId})`);\n        fields++;\n      }\n      ts.forEachChild(node, visit);\n    };\n    visit(ast);\n    assert.equal(fields, 1, name);\n  }\n});\n",
        "\n"
      ],
      [
        "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { readFileSync } from 'node:fs';\n",
        "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { readFileSync } from 'node:fs';\n"
      ],
      [
        "\ntest('operational routes and sensitive infrastructure remain unchanged by this cohort', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts',\n    'src/api/localCadastroMasterPolicy.js']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n  const path = 'src/components/cadastros/cadastroEditLoadPolicy.js';\n  const annotation = ' * @param {{entityName?: string, expectedId?: string | number,\\n'\n",
        "\ntest('operational routes and sensitive infrastructure remain unchanged by this cohort', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts',\n    'src/api/localCadastroMasterPolicy.js']) assert.equal(read(path), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n  const path = 'src/components/cadastros/cadastroEditLoadPolicy.js';\n  const annotation = ' * @param {{entityName?: string, expectedId?: string | number,\\n'\n"
      ],
      [
        "import { perfilPolicyRemainder, perfilViewerRemainder } from './helpers/perfilGateRemainder.js';\nimport { scopeListCacheRemainder } from './helpers/scopeListCacheRemainder.js';\n",
        "import { perfilPolicyRemainder, perfilViewerRemainder } from './helpers/perfilGateRemainder.js';\n"
      ],
      [
        "const path = 'src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx', source = clienteNavigationRemainder(perfilViewerRemainder(scopeListCacheRemainder(read(path)))), ast = tree(path, source);",
        "const path = 'src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx', source = clienteNavigationRemainder(perfilViewerRemainder(read(path))), ast = tree(path, source);"
      ],
      [
        "      if (name === 'GrupoEmpresarial') {\n        // Delta autorizado: Empresa via filterInContext (sem list unscoped).\n        for (const [before, after] of [\n          ['import { base44 } from \"@/api/base44Client\";\\n', ''],\n          [\n            '  const { empresaAtual, grupoAtual } = useContextoVisual();\\n',\n            '  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();\\n',\n          ],\n          [\n            '  const { data: empresas = [] } = useQuery({\\n    queryKey: [\"empresas\", groupId || \"sem-grupo\"],\\n    queryFn: () => base44.entities.Empresa.list(),\\n  });\\n',\n            \"  // Escopo multiempresa: Empresa via filterInContext (group_id). Sem list unscoped.\\n  // enabled exige contexto; erro ≠ zero KPI fabricado.\\n  const { data: empresas = [], isError: isErrorEmpresas } = useQuery({\\n    queryKey: [\\\"empresas\\\", groupId || \\\"sem-grupo\\\"],\\n    queryFn: () => filterInContext('Empresa', groupId ? { group_id: groupId } : {}, 'razao_social', 500),\\n    enabled: contextoValido,\\n  });\\n\",\n          ],\n          [\n            '            {empresasDoGrupo.length === 0 && (\\n              <p className=\"text-sm text-slate-500 text-center py-4\">\\n                Nenhuma empresa cadastrada\\n              </p>\\n            )}\\n',\n            \"            {empresasDoGrupo.length === 0 && (\\n              <p className=\\\"text-sm text-slate-500 text-center py-4\\\">\\n                {isErrorEmpresas\\n                  ? 'Contagem de empresas indisponível (erro de carga ≠ zero).'\\n                  : 'Nenhuma empresa cadastrada'}\\n              </p>\\n            )}\\n\",\n          ],\n        ]) {\n          assert.equal(expected.split(before).length, 2, `GrupoEmpresarial expected hunk missing: ${before.slice(0, 60)}`);\n          expected = expected.replace(before, after);\n        }\n      }\n",
        ""
      ],
      ["    const path = `src/components/cadastros/${name}Form.jsx`;\n    let source = readFileSync(path, \"utf8\").replace(/\\r\\n/g, \"\\n\");\n    for (const [current, previous] of reviewedIdFormPresentation[name]) {\n      assert.equal(source.split(current).length, 2, current);\n      source = source.replace(current, () => previous);\n    }\n    const ast = tree(path, organizacionalSourceForPath(path, source));\n", "    const path = `src/components/cadastros/${name}Form.jsx`, source = read(path), ast = tree(path, source);\n"]
    ]
  },
  "tests/financial-movement-http-client.test.js": {
    "hash": "4fb977deb5c015f6cf295e723f04a66e82ed9baed8d06218ece00ba264fbab1c",
    "hunks": [
      [
        "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\nimport fs from 'node:fs';\n",
        "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport fs from 'node:fs';\n"
      ],
      [
        " [\"  return execute;\\n}\\n\\n/** @param {{getScope:()=>BankScope,request:(path:string,options:BankRequestOptions,scope:Readonly<BankScope>)=>Promise<unknown>}} deps */\\nexport function createBankStatementApi(deps) {\\n  const { request } = deps;\\n  const execute = createBankRequestExecutor(deps);\\n\",'']];\n for(const [after,before] of changes){assert.equal(bank.split(after).length,2);bank=bank.replace(after,before);}\n assert.equal(hash(bank),'145bf54405c26705b0e6f93bd93a391051cba7dbc4c97d13f6de59ba4b0c5131');\n let http=clienteConferenciaRemainder('src/api/httpApiClient.js',read('src/api/httpApiClient.js'));\n for(const addition of [\"import { createFinancialMovementApi } from './financialMovementHttp.js';\\n\",'    financialMovements: createFinancialMovementApi({ getScope, request }),\\n',\"export const financialMovementApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).financialMovements;\\n\"]){assert.equal(http.split(addition).length,2);http=http.replace(addition,'');}\n assert.equal(hash(http),'6552582391e26c892325ac16955df5d76426e9321565cad61d12361cb9398449');\n});\n",
        " [\"  return execute;\\n}\\n\\n/** @param {{getScope:()=>BankScope,request:(path:string,options:BankRequestOptions,scope:Readonly<BankScope>)=>Promise<unknown>}} deps */\\nexport function createBankStatementApi(deps) {\\n  const { request } = deps;\\n  const execute = createBankRequestExecutor(deps);\\n\",'']];\n for(const [after,before] of changes){assert.equal(bank.split(after).length,2);bank=bank.replace(after,before);}\n assert.equal(hash(bank),'145bf54405c26705b0e6f93bd93a391051cba7dbc4c97d13f6de59ba4b0c5131');\n let http=read('src/api/httpApiClient.js');\n for(const addition of [\"import { createFinancialMovementApi } from './financialMovementHttp.js';\\n\",'    financialMovements: createFinancialMovementApi({ getScope, request }),\\n',\"export const financialMovementApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).financialMovements;\\n\"]){assert.equal(http.split(addition).length,2);http=http.replace(addition,'');}\n assert.equal(hash(http),'6552582391e26c892325ac16955df5d76426e9321565cad61d12361cb9398449');\n});\n"
      ]
    ]
  },
  "tests/guard-ofx-a1-consolidacao.test.js": {
    "hash": "3674813403e8f2b9c83acd86bd96a0a7b293d47bfea5dff047b1154da3bf6219",
    "hunks": [
      [
        "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { readFileSync } from 'node:fs';\n",
        "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { readFileSync } from 'node:fs';\n"
      ],
      [
        "});\n\ntest('operational app router and Cursor recovery remain unchanged', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n});\n\n",
        "});\n\ntest('operational app router and Cursor recovery remain unchanged', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts']) assert.equal(read(path), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n});\n\n"
      ]
    ]
  },
  "tests/guard-session-http-ia-consolidacao.test.js": {
    "hash": "7cbeee84073a38653fd28786438bbcb87450af172da5ec3436e4dba87e98e938",
    "hunks": [
      [
        "import { execFileSync } from 'node:child_process';\nimport ts from 'typescript';\nimport { httpMirrorAnnotationRemainder } from './helpers/httpMirrorAnnotationRemainder.js';\nimport {consolidation81Remainder, clienteConferenciaRemainder} from './helpers/consolidation81Remainder.js';\nimport { createHttpApiClient, isHttpApiError, readHttpErrorBodyCode } from '../src/api/httpApiClient.js';\nimport { validarSugestoesProdutosIA, validarRespostaFiscalIA } from '../src/components/lib/iaResponsePolicy.js';\nimport { validarAnaliseAtendimentoIA, validarIntentAtendimentoIA } from '../src/components/lib/atendimentoIaResponsePolicy.js';\n",
        "import { execFileSync } from 'node:child_process';\nimport ts from 'typescript';\nimport { httpMirrorAnnotationRemainder } from './helpers/httpMirrorAnnotationRemainder.js';\nimport {consolidation81Remainder} from './helpers/consolidation81Remainder.js';\nimport { createHttpApiClient, isHttpApiError, readHttpErrorBodyCode } from '../src/api/httpApiClient.js';\nimport { validarSugestoesProdutosIA, validarRespostaFiscalIA } from '../src/components/lib/iaResponsePolicy.js';\nimport { validarAnaliseAtendimentoIA, validarIntentAtendimentoIA } from '../src/components/lib/atendimentoIaResponsePolicy.js';\n"
      ],
      [
        "  const path = 'src/api/httpApiClient.js';\n  for (const name of ['expedicao', 'oportunidades', 'clientes', 'entityRoutes', 'pedidos', 'orcamentos']) {\n    const emit = text => ts.transpileModule(`const ${text};`, { compilerOptions: { target: ts.ScriptTarget.ESNext, removeComments: true } }).outputText;\n    assert.equal(emit(declaration(clienteConferenciaRemainder(path,read(path)), name)), emit(declaration(head(path), name)));\n  }\n  const facade = 'src/api/base44Client.js';\n  for (const name of ['isHttpExpedicaoEnabled', 'isHttpExpedicaoMode']) {\n",
        "  const path = 'src/api/httpApiClient.js';\n  for (const name of ['expedicao', 'oportunidades', 'clientes', 'entityRoutes', 'pedidos', 'orcamentos']) {\n    const emit = text => ts.transpileModule(`const ${text};`, { compilerOptions: { target: ts.ScriptTarget.ESNext, removeComments: true } }).outputText;\n    assert.equal(emit(declaration(read(path), name)), emit(declaration(head(path), name)));\n  }\n  const facade = 'src/api/base44Client.js';\n  for (const name of ['isHttpExpedicaoEnabled', 'isHttpExpedicaoMode']) {\n"
      ],
      [
        "});\n\ntest('operational router app and migration executor remain unchanged', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.ok(!read('server/src/api/router.ts').includes('mountIaContextualRoutes'));\n});\n\n",
        "});\n\ntest('operational router app and migration executor remain unchanged', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts']) assert.equal(read(path), head(path));\n  assert.ok(!read('server/src/api/router.ts').includes('mountIaContextualRoutes'));\n});\n\n"
      ]
    ]
  },
  "tests/legado-importador-consolidacao.test.js": {
    "hash": "a43fbcd76f833dbf498bd96e4d26060d18b50fea9cd553af0b9a19524c996a3f",
    "hunks": [
      [
        "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport assert from 'node:assert/strict';\nimport test from 'node:test';\nimport fs from 'node:fs';\n",
        "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport fs from 'node:fs';\n"
      ],
      [
        "    await assert.rejects(persistirEnderecoClienteGrupoLegado(source,{transaction}),/LEGACY_ADDRESS_SCOPE_INVALID/);\n  }\n  assert.equal(permissionCalls,0);\n  assert.equal(clienteConferenciaRemainder('server/src/api/router.ts',fs.readFileSync('server/src/api/router.ts','utf8')),readHead('server/src/api/router.ts'));\n  assert.equal(execFileSync('git',['diff',\"e36231b3a7e546aa9fd2529abb8d5edb61d8189c\",'--','server/migrations','server/src/app.ts'],{encoding:'utf8'}),'');\n});\n",
        "    await assert.rejects(persistirEnderecoClienteGrupoLegado(source,{transaction}),/LEGACY_ADDRESS_SCOPE_INVALID/);\n  }\n  assert.equal(permissionCalls,0);\n  assert.equal(execFileSync('git',['diff',\"e36231b3a7e546aa9fd2529abb8d5edb61d8189c\",'--','server/migrations','server/src/app.ts','server/src/api/router.ts'],{encoding:'utf8'}),'');\n});\n"
      ]
    ]
  },
  "server/tests/bulk-consolidacao.test.ts": {
    "hash": "910dd442f00405b6c40b36c76093abeb79869bc15f32a5e3df72b95cdc4b4885",
    "hunks": [
      [
        "import { clienteConferenciaRemainder } from '../../tests/helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { createHash } from 'node:crypto';\n",
        "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { createHash } from 'node:crypto';\n"
      ],
      [
        "  const path = 'src/services/clienteService.ts';\n  const original = execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:server/${path}`], { encoding: 'utf8' });\n  const parse = (source: string) => ts.createSourceFile(path, source.replaceAll('\\r\\n', '\\n'), ts.ScriptTarget.Latest, true);\n  const before = parse(original), after = parse(clienteConferenciaRemainder('server/'+path, fs.readFileSync(path, 'utf8')));\n  const members = (file: ts.SourceFile) => {\n    const declaration = file.statements.find(ts.isClassDeclaration);\n    assert(declaration);\n",
        "  const path = 'src/services/clienteService.ts';\n  const original = execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:server/${path}`], { encoding: 'utf8' });\n  const parse = (source: string) => ts.createSourceFile(path, source.replaceAll('\\r\\n', '\\n'), ts.ScriptTarget.Latest, true);\n  const before = parse(original), after = parse(fs.readFileSync(path, 'utf8'));\n  const members = (file: ts.SourceFile) => {\n    const declaration = file.statements.find(ts.isClassDeclaration);\n    assert(declaration);\n"
      ]
    ]
  },
  "src/api/httpApiClient.js": {
    "hash": "c0350d35d527c4af546efc459f7b8566377537a5c2870b1a274480be0c56b4c1",
    "hunks": [
      ["    /**\n     * Lista canônica de locais do cliente (BFF `/clientes/:id/locais`).\n     * Leitura para Completo/Cadastros — sem storage paralelo; escrita MASTER continua fail-closed.\n     * @param {string} clienteId\n     * @param {{ limit?: number, offset?: number, ativo?: boolean, signal?: AbortSignal }} [options]\n     */\n    async listLocais(clienteId, { limit = 50, offset = 0, ativo, signal } = {}) {\n      const id = String(clienteId ?? '').trim();\n      if (!id) {\n        const err = /** @type {Error & { status: number, code: string }} */ (\n          new Error('clienteId obrigatório para listLocais')\n        );\n        err.status = 422;\n        err.code = 'VALIDATION_ERROR';\n        throw err;\n      }\n      const page = await request(`/api/v1/clientes/${encodeURIComponent(id)}/locais`, {\n        query: {\n          limit,\n          offset,\n          ...(ativo === undefined ? {} : { ativo: ativo ? 'true' : 'false' }),\n          order_by: 'nome',\n        },\n        signal,\n        unwrap: false,\n      });\n      const rows = page && typeof page === 'object' && Array.isArray(/** @type {{ data?: unknown }} */ (page).data)\n        ? /** @type {{ data: unknown[] }} */ (page).data\n        : [];\n      return rows;\n    },\n    /**\n     * Cria local canônico (POST `/clientes/:id/locais`) — sem storage paralelo.\n     * @param {string} clienteId\n     * @param {Record<string, unknown>} body\n     * @param {{ signal?: AbortSignal }} [options]\n     */\n    async createLocal(clienteId, body, { signal } = {}) {\n      const id = String(clienteId ?? '').trim();\n      if (!id) {\n        const err = /** @type {Error & { status: number, code: string }} */ (\n          new Error('clienteId obrigatório para createLocal')\n        );\n        err.status = 422;\n        err.code = 'VALIDATION_ERROR';\n        throw err;\n      }\n      const page = await request(`/api/v1/clientes/${encodeURIComponent(id)}/locais`, {\n        method: 'POST',\n        body,\n        signal,\n        unwrap: false,\n      });\n      return page && typeof page === 'object' && 'data' in /** @type {object} */ (page)\n        ? /** @type {{ data: unknown }} */ (page).data\n        : page;\n    },\n    /**\n     * Atualiza local canônico (PATCH `/clientes/:id/locais/:localId`).\n     * @param {string} clienteId\n     * @param {string} localId\n     * @param {Record<string, unknown>} body\n     * @param {{ signal?: AbortSignal }} [options]\n     */\n    async updateLocal(clienteId, localId, body, { signal } = {}) {\n      const cid = String(clienteId ?? '').trim();\n      const lid = String(localId ?? '').trim();\n      if (!cid || !lid) {\n        const err = /** @type {Error & { status: number, code: string }} */ (\n          new Error('clienteId/localId obrigatórios para updateLocal')\n        );\n        err.status = 422;\n        err.code = 'VALIDATION_ERROR';\n        throw err;\n      }\n      const page = await request(\n        `/api/v1/clientes/${encodeURIComponent(cid)}/locais/${encodeURIComponent(lid)}`,\n        { method: 'PATCH', body, signal, unwrap: false },\n      );\n      return page && typeof page === 'object' && 'data' in /** @type {object} */ (page)\n        ? /** @type {{ data: unknown }} */ (page).data\n        : page;\n    },\n    /**\n     * Soft-delete local canônico (DELETE `/clientes/:id/locais/:localId`).\n     * @param {string} clienteId\n     * @param {string} localId\n     * @param {{ signal?: AbortSignal }} [options]\n     */\n    async softDeleteLocal(clienteId, localId, { signal } = {}) {\n      const cid = String(clienteId ?? '').trim();\n      const lid = String(localId ?? '').trim();\n      if (!cid || !lid) {\n        const err = /** @type {Error & { status: number, code: string }} */ (\n          new Error('clienteId/localId obrigatórios para softDeleteLocal')\n        );\n        err.status = 422;\n        err.code = 'VALIDATION_ERROR';\n        throw err;\n      }\n      const page = await request(\n        `/api/v1/clientes/${encodeURIComponent(cid)}/locais/${encodeURIComponent(lid)}`,\n        { method: 'DELETE', signal, unwrap: false },\n      );\n      return page && typeof page === 'object' && 'data' in /** @type {object} */ (page)\n        ? /** @type {{ data: unknown }} */ (page).data\n        : page;\n    },\n    /**\n     * Substitui finalidades do local (PUT `.../finalidades`).\n     * @param {string} clienteId\n     * @param {string} localId\n     * @param {unknown} finalidades\n     * @param {{ signal?: AbortSignal }} [options]\n     */\n    async setFinalidades(clienteId, localId, finalidades, { signal } = {}) {\n      const cid = String(clienteId ?? '').trim();\n      const lid = String(localId ?? '').trim();\n      if (!cid || !lid) {\n        const err = /** @type {Error & { status: number, code: string }} */ (\n          new Error('clienteId/localId obrigatórios para setFinalidades')\n        );\n        err.status = 422;\n        err.code = 'VALIDATION_ERROR';\n        throw err;\n      }\n      const page = await request(\n        `/api/v1/clientes/${encodeURIComponent(cid)}/locais/${encodeURIComponent(lid)}/finalidades`,\n        { method: 'PUT', body: { finalidades }, signal, unwrap: false },\n      );\n      return page && typeof page === 'object' && 'data' in /** @type {object} */ (page)\n        ? /** @type {{ data: unknown }} */ (page).data\n        : page;\n    },\n",""],
      [
        "  const comercialMasters = {\n    /** @param {{clienteSearch?:string,produtoSearch?:string,signal?:AbortSignal}} [options] */\n    async list({ clienteSearch = '', produtoSearch = '', signal } = {}) {\n      const before = Object.freeze({ ...(getScope() || {}) });\n      const matches = current => current.token === before.token && current.groupId === before.groupId\n        && current.empresaId === before.empresaId && current.actorId === before.actorId;\n      const failure = (status, code) => createHttpError(status, { error: { code } }, undefined);\n      if (!before.token || !before.groupId || !before.empresaId || !before.actorId) throw failure(401, 'AUTH_COMPANY_REQUIRED');\n      if ([clienteSearch, produtoSearch].some(value => typeof value !== 'string' || value.length > 200 || value !== value.trim())) {\n        throw failure(422, 'VALIDATION_ERROR');\n      }\n      if (signal?.aborted) throw failure(409, 'CONTEXT_CHANGED');\n      let pages, caught;\n      try {\n        pages = await Promise.all([\n          request('/api/v1/clientes', { query: { operacao: true, ativo: true, search: clienteSearch, limit: 50, offset: 0, order_by: 'codigo' }, signal, unwrap: false }, before),\n          request('/api/v1/produtos', { query: { operacao: true, ativo: true, search: produtoSearch, limit: 50, offset: 0 }, signal, unwrap: false }, before),\n          request('/api/v1/condicoes-pagamento', { query: { ativo: true, limit: 200, offset: 0 }, signal, unwrap: false }, before),\n          request('/api/v1/unidades-medida', { query: { ativo: true, limit: 200 }, signal, unwrap: false }, before),\n          request('/api/v1/tabelas-preco', { query: { ativo: true, limit: 200, offset: 0 }, signal, unwrap: false }, before),\n        ]);\n      } catch (error) { caught = error; }\n      if (signal?.aborted || !matches(getScope() || {})) throw failure(409, 'CONTEXT_CHANGED');\n      if (caught) throw caught;\n      if (!pages) throw failure(502, 'COMERCIAL_MASTERS_INVALID');\n      return { clientes: pages[0], produtos: pages[1], condicoes: pages[2], unidades: pages[3], tabelas: pages[4] };\n    },\n  };\n\n  const orcamentos = {\n",
        "  const orcamentos = {\n"
      ],
      [
        "    comercialMasters,\n    orcamentos,\n    pedidos,\n    expedicao,",
        "    orcamentos,\n    pedidos,\n    expedicao,"
      ],
      [
        "import { toClienteMasterHttpPayload, hydrateClienteHttpRowForUi } from './clienteHttpPayload.js';\n",
        "import { toClienteMasterHttpPayload } from './clienteHttpPayload.js';\n"
      ],
      [
        "    Cliente: (() => {\n      const base = createCrudEntity('/api/v1/clientes', {\n        searchKeys: ['search', 'nome', 'razao_social', 'nome_fantasia', 'documento', 'cnpj', 'codigo'],\n        // NÃO usar \"status\" aqui: filtros multiempresa / colunas status:\"Ativo\"\n        // quebravam parseAtivoQuery → ativo=false → grade vazia com API n>0.\n        ativoKeys: ['ativo', 'ativa'],\n      });\n      return {\n        ...base,\n        async get(id) {\n          return hydrateClienteHttpRowForUi(await base.get(id));\n        },\n        async list(orderBy, limit = 100) {\n          const rows = await base.list(orderBy, limit);\n          return Array.isArray(rows) ? rows.map(hydrateClienteHttpRowForUi) : rows;\n        },\n        async filter(query = {}, orderBy, limit = 100, skip = 0) {\n          const rows = await base.filter(query, orderBy, limit, skip);\n          return Array.isArray(rows) ? rows.map(hydrateClienteHttpRowForUi) : rows;\n        },\n        async create(data) {\n          return hydrateClienteHttpRowForUi(await base.create(toClienteMasterHttpPayload(data)));\n        },\n        async update(id, data) {\n          return hydrateClienteHttpRowForUi(await base.update(id, toClienteMasterHttpPayload(data)));\n        },\n      };\n    })(),\n",
        "    Cliente: (() => {\n      const base = createCrudEntity('/api/v1/clientes', {\n        searchKeys: ['search', 'nome', 'razao_social', 'nome_fantasia', 'documento', 'cnpj', 'codigo'],\n        // NÃO usar \"status\" aqui: filtros multiempresa / colunas status:\"Ativo\"\n        // quebravam parseAtivoQuery → ativo=false → grade vazia com API n>0.\n        ativoKeys: ['ativo', 'ativa'],\n      });\n      return {\n        ...base,\n        async create(data) {\n          return base.create(toClienteMasterHttpPayload(data));\n        },\n        async update(id, data) {\n          return base.update(id, toClienteMasterHttpPayload(data));\n        },\n      };\n    })(),\n"
      ],
      [
        "          if (['1', 'true', 'yes', 'ativo', 'ativa', 'active'].includes(raw)) ativoQuery = true;\n          else if (['0', 'false', 'no', 'inativo', 'inativa', 'inactive'].includes(raw)) ativoQuery = false;\n        }\n        const exact = {};\n        if (basePath === '/api/v1/clientes') {\n          for (const key of ['documento','codigo']) {\n            if (!Object.prototype.hasOwnProperty.call(query,key)) continue;\n            const value = query[key];\n            if (typeof value !== 'string' || !value || value !== value.trim() || value.length > (key === 'documento' ? 32 : 80)\n              || (key === 'documento' && (!/^[0-9.\\/\\- ]+$/.test(value) || ![11,14].includes(value.replace(/\\D/g,'').length)))) {\n              throw createHttpError(422,{error:{code:'VALIDATION_ERROR',message:'Explicit exact selector required'}}, undefined);\n            }\n            exact[key] = value;\n          }\n        }\n        return request(basePath, {\n          query: { limit, offset, search, ativo: ativoQuery, ...exact, ...normalizeOrderByQuery(orderBy) },\n          unwrap,\n        });\n    }\n",
        "          if (['1', 'true', 'yes', 'ativo', 'ativa', 'active'].includes(raw)) ativoQuery = true;\n          else if (['0', 'false', 'no', 'inativo', 'inativa', 'inactive'].includes(raw)) ativoQuery = false;\n        }\n        return request(basePath, {\n          query: { limit, offset, search, ativo: ativoQuery, ...normalizeOrderByQuery(orderBy) },\n          unwrap,\n        });\n    }\n"
      ],
      [
        "  };\n\n  const clientes = {\n    /** Read exact cohort inside the application; never exports the session.\n     * @param {{identidades: Array<Record<string,string>>}} input\n     * @param {{signal?: AbortSignal}} [options]\n     */\n    async conferirLegado(input, { signal } = {}) {\n      const fail = (status, code) => createHttpError(status, { error: { code, message: code } }, undefined);\n      const before = Object.freeze({ ...(getScope() || {}) });\n      const matches = current => current.groupId === before.groupId && current.actorId === before.actorId\n        && (current.empresaId || null) === null && current.token === before.token;\n      if (typeof before.token !== 'string' || !before.token.trim()\n        || typeof before.groupId !== 'string' || !before.groupId.trim()\n        || typeof before.actorId !== 'string' || !before.actorId.trim() || before.empresaId) throw fail(401, 'AUTH_GROUP_REQUIRED');\n      if (!input || Object.keys(input).some(k => k !== 'identidades') || !Array.isArray(input.identidades)\n        || input.identidades.length < 1 || input.identidades.length > 100) throw fail(422, 'VALIDATION_ERROR');\n      const body = JSON.parse(JSON.stringify(input));\n      for (const item of body.identidades) {\n        if (!item || typeof item !== 'object' || Array.isArray(item)\n          || Object.keys(item).some(k => !['documento','sourceSystem','codigoLegado'].includes(k))\n          || (!item.documento && !(item.sourceSystem && item.codigoLegado))\n          || Boolean(item.sourceSystem) !== Boolean(item.codigoLegado)\n          || Object.values(item).some(v => typeof v !== 'string' || !v || v !== v.trim() || v.length > 80)\n          || (item.documento && (!/^[0-9.\\/\\- ]{1,32}$/.test(item.documento)\n            || ![11,14].includes(item.documento.replace(/\\D/g,'').length)))) throw fail(422,'VALIDATION_ERROR');\n      }\n      if (signal?.aborted) throw fail(409, 'CONTEXT_CHANGED');\n      let result, failure;\n      try { result = await request('/api/v1/clientes/conferencia-legado', { method:'POST', body, signal }, before); }\n      catch (error) { failure = error; }\n      if (signal?.aborted || !matches(getScope() || {})) throw fail(409, 'CONTEXT_CHANGED');\n      if (failure) throw failure;\n      if (!Array.isArray(result) || result.length !== body.identidades.length) throw fail(502,'INVALID_RESPONSE');\n      return result.map((row, indice) => {\n        if (row?.indice !== indice || Object.keys(row).some(k=>!['indice','documento','legado'].includes(k))) throw fail(502,'INVALID_RESPONSE');\n        const match = value => {\n          if (value === null) return null;\n          if (!value || Object.keys(value).some(k=>!['id','codigo','ativo'].includes(k))\n            || typeof value.id !== 'string' || typeof value.codigo !== 'string' || typeof value.ativo !== 'boolean') throw fail(502,'INVALID_RESPONSE');\n          return { id:value.id, codigo:value.codigo, ativo:value.ativo };\n        };\n        return { indice, documento:match(row.documento), legado:match(row.legado) };\n      });\n    },\n    /**\n     * Read-model Central Cliente 360 (opt-in UI via VITE_ERP_HTTP_CLIENTE_360).\n     * Paginação canônica por bloco: *_limit / *_offset (servidor já valida).\n",
        "  };\n\n  const clientes = {\n    /**\n     * Read-model Central Cliente 360 (opt-in UI via VITE_ERP_HTTP_CLIENTE_360).\n     * Paginação canônica por bloco: *_limit / *_offset (servidor já valida).\n"
      ],
      [
        "export const a1CertificateApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).a1Certificates;\nexport const bankStatementApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).bankStatements;\nexport const financialMovementApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).financialMovements;\n\nexport const clienteConferenciaApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).clientes;\n",
        "export const a1CertificateApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).a1Certificates;\nexport const bankStatementApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).bankStatements;\nexport const financialMovementApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).financialMovements;\n"
      ]
    ]
  }
};

export const clienteSelectedReferenceHunks={
  "server/src/api/router.ts": {
    "hash": "3eef1ca66fa0b15aa06f55d5c05f6b7c90ea886a858895fc2150f930549e0db5",
    "hunks": [
      [
        "  const relationshipPath = '/api/v1/clientes/:clienteId/empresas';\n  const operationalClienteQuery = z.object({\n    operacao: z.literal('true'), ativo: z.literal('true').optional(),\n    cliente_empresa_id: z.string().uuid().optional(),\n    search: z.string().trim().max(200).optional(),\n    order_by: z.enum(['codigo','nome']).optional(), order_dir: z.enum(['asc','desc']).optional(),\n    limit: z.string().regex(/^[1-9]\\d{0,2}$/).transform(Number).refine(n => n <= 200).optional(),\n",
        "  const relationshipPath = '/api/v1/clientes/:clienteId/empresas';\n  const operationalClienteQuery = z.object({\n    operacao: z.literal('true'), ativo: z.literal('true').optional(),\n    search: z.string().trim().max(200).optional(),\n    order_by: z.enum(['codigo','nome']).optional(), order_dir: z.enum(['asc','desc']).optional(),\n    limit: z.string().regex(/^[1-9]\\d{0,2}$/).transform(Number).refine(n => n <= 200).optional(),\n"
      ],
      [
        "      const orderDir = orderDirRaw === 'desc' || orderDirRaw === 'asc' ? orderDirRaw : undefined;\n      const page = await service.list(ctxFromReq(req), {\n        operacao,\n        clienteEmpresaId: typeof req.query.cliente_empresa_id === 'string' ? req.query.cliente_empresa_id : undefined,\n        ativo: parseAtivoQuery(req.query.ativo),\n        search: req.query.search ? String(req.query.search) : undefined,\n        codigo: req.query.codigo ? String(req.query.codigo) : undefined,\n",
        "      const orderDir = orderDirRaw === 'desc' || orderDirRaw === 'asc' ? orderDirRaw : undefined;\n      const page = await service.list(ctxFromReq(req), {\n        operacao,\n        ativo: parseAtivoQuery(req.query.ativo),\n        search: req.query.search ? String(req.query.search) : undefined,\n        codigo: req.query.codigo ? String(req.query.codigo) : undefined,\n"
      ]
    ]
  },
  "server/src/services/clienteService.ts": {
    "hash": "2c711fb1d47d5ba53e2c0e0099ec75d816a3746bcc583b77df6d0d0d0517578f",
    "hunks": [
      [
        "import { correctInactiveLegacyName, enrichLegacyContacts } from './clienteLegacyNameCorrection.js';\nimport { assertClienteContatosVersion, assertContactReferences, withClienteContatosVersion } from './clienteContatos.js';\nimport { exportClientes } from './clienteExport.js';\n",
        "import { correctInactiveLegacyName } from './clienteLegacyNameCorrection.js';\nimport { exportClientes } from './clienteExport.js';\n"
      ],
      [
        "    return correctInactiveLegacyName({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard }, ctx, input);\n  }\n\n  enrichLegacyContacts(ctx: RequestContext, input: unknown) {\n    return enrichLegacyContacts({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard }, ctx, input);\n  }\n\n  async get(ctx: RequestContext, id: string) {\n    ctx = { ...ctx };\n    this.assertScope(ctx);\n    await this.assertPermission(ctx, 'visualizar');\n    const row = await this.repo.getById({ groupId: ctx.groupId, empresaId: ctx.empresaId }, id);\n",
        "    return correctInactiveLegacyName({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard }, ctx, input);\n  }\n\n  async get(ctx: RequestContext, id: string) {\n    this.assertScope(ctx);\n    await this.assertPermission(ctx, 'visualizar');\n    const row = await this.repo.getById({ groupId: ctx.groupId, empresaId: ctx.empresaId }, id);\n"
      ],
      [
        "  }\n\n  async update(ctx: RequestContext, id: string, payload: unknown) {\n    ctx = { ...ctx };\n    const parsed = clienteUpdateSchema.safeParse(payload);\n    this.assertScope(ctx);\n    await this.assertPermission(ctx, 'editar');\n    this.rejectForbiddenFields(payload);\n    if (!parsed.success) {\n      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Cliente payload', parsed.error.flatten());\n    }\n",
        "  }\n\n  async update(ctx: RequestContext, id: string, payload: unknown) {\n    this.assertScope(ctx);\n    await this.assertPermission(ctx, 'editar');\n    this.rejectForbiddenFields(payload);\n    const parsed = clienteUpdateSchema.safeParse(payload);\n    if (!parsed.success) {\n      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Cliente payload', parsed.error.flatten());\n    }\n"
      ],
      [
        "    if (!row || row.ativo === false) {\n      throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');\n    }\n    await this.assertPermission(ctx, 'visualizar');\n    return withClienteContatosVersion(ctx, row);\n  }",
        "    if (!row || row.ativo === false) {\n      throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');\n    }\n    return row;\n  }"
      ],
      [
        "          await this.empresaOperations.auditCreatedLink(ctx, link, executor);\n        }\n        return withClienteContatosVersion(ctx, created);\n      });",
        "          await this.empresaOperations.auditCreatedLink(ctx, link, executor);\n        }\n        return created;\n      });"
      ],
      [
        "    if (!parsed.success) {\n      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Cliente payload', parsed.error.flatten());\n    }\n    if (parsed.data.contatos !== undefined) {\n      assertContactReferences(parsed.data.contatos);\n    }\n    const empresaId = parsed.data.empresa_id ?? ctx.empresaId ?? null;\n",
        "    if (!parsed.success) {\n      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Cliente payload', parsed.error.flatten());\n    }\n    const empresaId = parsed.data.empresa_id ?? ctx.empresaId ?? null;\n"
      ],
      [
        "      if (!before || before.ativo === false) {\n        throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');\n      }\n      if (parsed.data.contatos !== undefined) {\n        assertClienteContatosVersion(ctx, before, parsed.data.expectedVersion);\n        assertContactReferences(parsed.data.contatos);\n        await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId, executor);\n      }\n      if (before.source_system && before.codigo_legado && (['origem','source_system','codigo_legado','legacy_id','migration_batch'] as const)",
        "      if (!before || before.ativo === false) {\n        throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');\n      }\n      if (before.source_system && before.codigo_legado && (['origem','source_system','codigo_legado','legacy_id','migration_batch'] as const)"
      ],
      [
        "      let updated: Cliente | null;\n      try {\n        const { expectedVersion: _version, ...fields } = parsed.data;\n        updated = await this.repo.update(scope, id, fields,executor);\n      } catch (error) {\n        this.rethrowConflict(error);\n        throw error;\n      }",
        "      let updated: Cliente | null;\n      try {\n        updated = await this.repo.update(scope, id, parsed.data,executor);\n      } catch (error) {\n        this.rethrowConflict(error);\n        throw error;\n      }"
      ],
      [
        "        ipAddress: ctx.ipAddress,\n      },executor);\n      await this.assertPermission(ctx, 'editar', executor);\n      return withClienteContatosVersion(ctx, updated);\n    });\n  }\n\n  async softDelete",
        "        ipAddress: ctx.ipAddress,\n      },executor);\n      return updated;\n    });\n  }\n\n  async softDelete"
      ],
      [
        "import type { ClienteRepository } from '../repositories/inMemoryClienteRepository.js';\nimport {\n  CLIENTE_FORBIDDEN_FIELDS,\n  clienteOperacaoLinkSchema,\n  clienteCreateSchema,\n  clienteUpdateSchema,\n  type Cliente,\n",
        "import type { ClienteRepository } from '../repositories/inMemoryClienteRepository.js';\nimport {\n  CLIENTE_FORBIDDEN_FIELDS,\n  clienteCreateSchema,\n  clienteUpdateSchema,\n  type Cliente,\n"
      ],
      [
        "\nexport type ClienteListOptions = {\n  operacao?: boolean;\n  clienteEmpresaId?: string;\n  ativo?: boolean;\n  search?: string;\n  codigo?: string;\n",
        "\nexport type ClienteListOptions = {\n  operacao?: boolean;\n  ativo?: boolean;\n  search?: string;\n  codigo?: string;\n"
      ],
      [
        "  async list(ctx: RequestContext, options: ClienteListOptions = {}) {\n    this.assertScope(ctx);\n    await this.assertPermission(ctx, 'visualizar');\n    if (options.clienteEmpresaId !== undefined && (!options.operacao\n      || !clienteOperacaoLinkSchema.shape.id.safeParse(options.clienteEmpresaId).success\n      || Boolean(options.search || options.codigo || options.documento)\n      || (options.offset ?? 0) !== 0)) {\n      throw new AppError(422, 'VALIDATION_ERROR', 'Invalid exact operational customer selector');\n    }\n    if (options.operacao) {\n      if (!ctx.empresaId) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');\n      if (options.ativo === false || (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1 || options.limit > 200))\n",
        "  async list(ctx: RequestContext, options: ClienteListOptions = {}) {\n    this.assertScope(ctx);\n    await this.assertPermission(ctx, 'visualizar');\n    if (options.operacao) {\n      if (!ctx.empresaId) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');\n      if (options.ativo === false || (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1 || options.limit > 200))\n"
      ],
      [
        "      groupId: ctx.groupId,\n      empresaId: ctx.empresaId,\n      operacao: options.operacao,\n      clienteEmpresaId: options.clienteEmpresaId,\n      ativo,\n      search: options.search,\n      codigo: options.codigo,\n",
        "      groupId: ctx.groupId,\n      empresaId: ctx.empresaId,\n      operacao: options.operacao,\n      ativo,\n      search: options.search,\n      codigo: options.codigo,\n"
      ]
    ]
  },
  "server/src/repositories/inMemoryClienteRepository.ts": {
    "hash": "cb2811d0bcb37f4f5f114955d4de9ff5766fdddfe3e3a92aca1a55bda9fc0db5",
    "hunks": [
      [
        "\nexport type ClienteListFilter = Scope & ListOptions & {\n  operacao?: boolean;\n  clienteEmpresaId?: string;\n  offset?: number;\n  codigo?: string;\n  documento?: string;\n",
        "\nexport type ClienteListFilter = Scope & ListOptions & {\n  operacao?: boolean;\n  offset?: number;\n  codigo?: string;\n  documento?: string;\n"
      ],
      [
        "    celular: data.celular ?? null,\n    contatos: null,\n    status: data.status ?? 'Ativo',\n",
        "    celular: data.celular ?? null,\n    status: data.status ?? 'Ativo',\n"
      ],
      [
        "  async listPage(filter: ClienteListFilter): Promise<{ rows: ClienteListItem[]; total: number }> {\n    if (filter.clienteEmpresaId && !filter.operacao) {\n      throw new AppError(422, 'VALIDATION_ERROR', 'Exact relationship requires operational scope');\n    }\n    let all: ClienteListItem[] = [...this.rows.values()].filter((r) => this.matches(filter, r));\n    if (filter.operacao) {\n      if (!filter.empresaId || filter.ativo === false) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');\n      all = all.flatMap(row => {\n        const links = [...this.empresaLinks.values()].filter(link => link.group_id === filter.groupId\n          && link.empresa_id === filter.empresaId && link.cliente_id === row.id && link.elegivel_operacao);\n        if (filter.clienteEmpresaId && !links.some(link => link.id === filter.clienteEmpresaId)) return [];\n        if (links.length > 1) throw new AppError(409, 'CLIENTE_OPERATIONAL_LINK_AMBIGUOUS', 'Ambiguous operational customer link');\n        return links.length === 1 ? [{ ...row, empresa_operacao: clienteOperacaoLinkSchema.parse(links[0]) }] : [];\n      });\n",
        "  async listPage(filter: ClienteListFilter): Promise<{ rows: ClienteListItem[]; total: number }> {\n    let all: ClienteListItem[] = [...this.rows.values()].filter((r) => this.matches(filter, r));\n    if (filter.operacao) {\n      if (!filter.empresaId || filter.ativo === false) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');\n      all = all.flatMap(row => {\n        const links = [...this.empresaLinks.values()].filter(link => link.group_id === filter.groupId\n          && link.empresa_id === filter.empresaId && link.cliente_id === row.id && link.elegivel_operacao);\n        if (links.length > 1) throw new AppError(409, 'CLIENTE_OPERATIONAL_LINK_AMBIGUOUS', 'Ambiguous operational customer link');\n        return links.length === 1 ? [{ ...row, empresa_operacao: clienteOperacaoLinkSchema.parse(links[0]) }] : [];\n      });\n"
      ],
      [
        "  async getById(scope: Scope, id: string,_executor?:DbQueryExecutor,_options?:{forUpdate?:boolean}): Promise<Cliente | null> {\n    const row = this.rows.get(id);\n    if (!row || row.group_id !== scope.groupId) return null;\n    return structuredClone(row);\n  }",
        "  async getById(scope: Scope, id: string,_executor?:DbQueryExecutor,_options?:{forUpdate?:boolean}): Promise<Cliente | null> {\n    const row = this.rows.get(id);\n    if (!row || row.group_id !== scope.groupId) return null;\n    return row;\n  }"
      ],
      [
        "    const next: Cliente = {\n      ...current,\n      ...Object.fromEntries(\n        Object.entries(data)\n          .filter(([k, v]) => k !== 'cpf_cnpj' && k !== 'documento' && k !== 'expectedVersion' && v !== undefined)\n          .map(([k, v]) => [k, structuredClone(v)]),\n      ),\n      updated_at: new Date(Math.max(Date.now(), Date.parse(current.updated_at) + 1)).toISOString(),\n    } as Cliente;",
        "    const next: Cliente = {\n      ...current,\n      ...Object.fromEntries(\n        Object.entries(data).filter(([k]) => k !== 'cpf_cnpj' && k !== 'documento'),\n      ),\n      updated_at: nowIso(),\n    } as Cliente;"
      ],
      [
        "    this.rows.set(id, next);\n    return structuredClone(next);\n  }\n\n  softDelete(scope: Scope, id: string,executor?:DbQueryExecutor) {",
        "    this.rows.set(id, next);\n    return next;\n  }\n\n  softDelete(scope: Scope, id: string,executor?:DbQueryExecutor) {"
      ]
    ]
  },
  "server/src/repositories/postgresClienteRepository.ts": {
    "hash": "f0b68691a479dc10758c2680ff4e2c0a40b0142ffcdaa02af19a1a9e038ab348",
    "hunks": [
      [
        "import { clienteOperacaoLinksSchema, clienteContatosReplaceSchema } from './clienteTypes.js';\nimport { foldSearchText, sqlFoldAccentExpr } from '../domain/searchTextNormalize.js';\n",
        "import { clienteOperacaoLinksSchema } from './clienteTypes.js';\n"
      ],
      [
        "function mapCliente(row: Record<string, unknown>): Cliente {\n  return {\n    // Coluna ausente ≠ []; NULL permanece NULL; storage inválido falha fechado.\n    ...(Object.hasOwn(row, 'contatos')\n      ? {\n          contatos: row.contatos === null\n            ? null\n            : clienteContatosReplaceSchema.parse({\n              contatos: row.contatos,\n              expectedVersion: '0'.repeat(64),\n            }).contatos,\n        }\n      : {}),\n    id: String(row.id),\n",
        "function mapCliente(row: Record<string, unknown>): Cliente {\n  return {\n    id: String(row.id),\n"
      ],
      [
        "    created_at: String(row.created_at),\n    updated_at: String(row.contatos === undefined\n      ? row.updated_at\n      : row.cliente_updated_at_canonical ?? row.updated_at),\n  };\n}",
        "    created_at: String(row.created_at),\n    updated_at: String(row.updated_at),\n  };\n}"
      ],
      [
        "  async listPage(filter: ClienteListFilter, executor?: DbQueryExecutor,\n    exportOptions?: { ids?: readonly string[]; exactEmpresa: true }): Promise<{ rows: ClienteListItem[]; total: number }> {\n    if (exportOptions && !executor) throw new Error('CLIENTE_EXPORT_TRANSACTION_REQUIRED');\n    if (filter.clienteEmpresaId && !filter.operacao) {\n      throw new AppError(422, 'VALIDATION_ERROR', 'Exact relationship requires operational scope');\n    }\n    const query = executor ?? this.db;\n    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);\n    const offset = Math.max(filter.offset ?? 0, 0);\n",
        "  async listPage(filter: ClienteListFilter, executor?: DbQueryExecutor,\n    exportOptions?: { ids?: readonly string[]; exactEmpresa: true }): Promise<{ rows: ClienteListItem[]; total: number }> {\n    if (exportOptions && !executor) throw new Error('CLIENTE_EXPORT_TRANSACTION_REQUIRED');\n    const query = executor ?? this.db;\n    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);\n    const offset = Math.max(filter.offset ?? 0, 0);\n"
      ],
      [
        "    if (filter.search) {\n      const q = `%${foldSearchText(filter.search)}%`;\n      const docQ = normalizeDocumento(filter.search);\n      params.push(q);\n      const searchIdx = params.length;\n      const foldedMatch = (\n        `${sqlFoldAccentExpr(\"coalesce(nome,'')\")} LIKE $${searchIdx}`\n        + ` OR ${sqlFoldAccentExpr(\"coalesce(razao_social,'')\")} LIKE $${searchIdx}`\n        + ` OR ${sqlFoldAccentExpr(\"coalesce(nome_fantasia,'')\")} LIKE $${searchIdx}`\n        + ` OR ${sqlFoldAccentExpr(\"coalesce(email,'')\")} LIKE $${searchIdx}`\n        + ` OR ${sqlFoldAccentExpr(\"coalesce(telefone,'')\")} LIKE $${searchIdx}`\n        + ` OR ${sqlFoldAccentExpr(\"coalesce(celular,'')\")} LIKE $${searchIdx}`\n        + ` OR ${sqlFoldAccentExpr('codigo')} LIKE $${searchIdx}`\n      );\n      if (docQ) {\n        params.push(`%${docQ}%`);\n        where.push(`(\n          ${foldedMatch}\n          OR documento_normalizado LIKE $${params.length}\n        )`);\n      } else {\n        where.push(`(\n          ${foldedMatch}\n        )`);\n      }\n    }\n",
        "    if (filter.search) {\n      const q = `%${filter.search.toLowerCase()}%`;\n      const docQ = normalizeDocumento(filter.search);\n      params.push(q);\n      const searchIdx = params.length;\n      if (docQ) {\n        params.push(`%${docQ}%`);\n        where.push(`(\n          lower(coalesce(nome,'')) LIKE $${searchIdx}\n          OR lower(coalesce(razao_social,'')) LIKE $${searchIdx}\n          OR lower(coalesce(nome_fantasia,'')) LIKE $${searchIdx}\n          OR lower(coalesce(email,'')) LIKE $${searchIdx}\n          OR lower(coalesce(telefone,'')) LIKE $${searchIdx}\n          OR lower(coalesce(celular,'')) LIKE $${searchIdx}\n          OR lower(codigo) LIKE $${searchIdx}\n          OR documento_normalizado LIKE $${params.length}\n        )`);\n      } else {\n        where.push(`(\n          lower(coalesce(nome,'')) LIKE $${searchIdx}\n          OR lower(coalesce(razao_social,'')) LIKE $${searchIdx}\n          OR lower(coalesce(nome_fantasia,'')) LIKE $${searchIdx}\n          OR lower(coalesce(email,'')) LIKE $${searchIdx}\n          OR lower(coalesce(telefone,'')) LIKE $${searchIdx}\n          OR lower(coalesce(celular,'')) LIKE $${searchIdx}\n          OR lower(codigo) LIKE $${searchIdx}\n        )`);\n      }\n    }\n"
      ],
      [
        "      params.push(filter.empresaId);\n      operationalLinksSql = `ce.group_id=clientes.group_id AND ce.cliente_id=clientes.id AND ce.empresa_id=$${params.length}\n        AND ce.ativo=true AND ce.situacao_comercial='ATIVO' AND ce.habilitado_operacao=true AND ce.bloqueado=false`;\n      if (filter.clienteEmpresaId) {\n        params.push(filter.clienteEmpresaId);\n        where.push(`EXISTS (SELECT 1 FROM cliente_empresas ce WHERE ${operationalLinksSql} AND ce.id=$${params.length}::uuid)`);\n      }\n      where.push(`EXISTS (SELECT 1 FROM cliente_empresas ce WHERE ${operationalLinksSql})`);\n    }\n    const whereSql = where.join(' AND ');\n",
        "      params.push(filter.empresaId);\n      operationalLinksSql = `ce.group_id=clientes.group_id AND ce.cliente_id=clientes.id AND ce.empresa_id=$${params.length}\n        AND ce.ativo=true AND ce.situacao_comercial='ATIVO' AND ce.habilitado_operacao=true AND ce.bloqueado=false`;\n      where.push(`EXISTS (SELECT 1 FROM cliente_empresas ce WHERE ${operationalLinksSql})`);\n    }\n    const whereSql = where.join(' AND ');\n"
      ],
      [
        "    const result = await (executor??this.db).query(\n      `SELECT c.*, to_char(c.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS cliente_updated_at_canonical\n       FROM clientes c WHERE group_id = $1 AND id = $2${options?.forUpdate?' FOR UPDATE':''}`,\n      [scope.groupId, id],\n    );",
        "    const result = await (executor??this.db).query(\n      `SELECT * FROM clientes WHERE group_id = $1 AND id = $2${options?.forUpdate?' FOR UPDATE':''}`,\n      [scope.groupId, id],\n    );"
      ],
      [
        "        ) RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS cliente_updated_at_canonical`,\n        [\n          scope.groupId,\n          empresaId,",
        "        ) RETURNING *`,\n        [\n          scope.groupId,\n          empresaId,"
      ],
      [
        "    const current = await this.getById(scope, id,executor,{forUpdate:true});\n    if (!current) return null;\n    if (data.contatos !== undefined && current.contatos === undefined) {\n      throw new AppError(503, 'CLIENTE_CONTATOS_STORAGE_REQUIRED', 'Reviewed contacts schema required');\n    }\n    const rawDoc = data.documento !== undefined || data.cpf_cnpj !== undefined",
        "    const current = await this.getById(scope, id,executor,{forUpdate:true});\n    if (!current) return null;\n    const rawDoc = data.documento !== undefined || data.cpf_cnpj !== undefined"
      ],
      [
        "    // Omissão de contatos não regrava a coluna; NULL ≠ []; [] = limpeza explícita.\n    const result = await executor.query(\n      `UPDATE clientes SET\n        empresa_id=$1, tipo=$2, documento=$3, documento_normalizado=$4,\n        nome=$5, razao_social=$6, nome_fantasia=$7, nome_social=$8,\n        inscricao_estadual=$9, inscricao_municipal=$10, email=$11, telefone=$12, celular=$13,\n        status=$14, origem=$15, codigo_legado=$16, legacy_id=$17, source_system=$18,\n        migration_batch=$19, observacoes=$20, ativo=$21${data.contatos === undefined ? '' : ', contatos=$24::jsonb'}\n       WHERE group_id=$22 AND id=$23\n       RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS cliente_updated_at_canonical`,\n      [\n        next.empresa_id, next.tipo, next.documento, next.documento_normalizado,\n        next.nome, next.razao_social, next.nome_fantasia, next.nome_social,\n        next.inscricao_estadual, next.inscricao_municipal, next.email, next.telefone, next.celular,\n        next.status, next.origem, next.codigo_legado, next.legacy_id, next.source_system,\n        next.migration_batch, next.observacoes, next.ativo,\n        scope.groupId, id,\n        ...(data.contatos === undefined ? [] : [data.contatos === null ? null : JSON.stringify(data.contatos)]),\n      ],\n    );",
        "    const result = await executor.query(\n      `UPDATE clientes SET\n        empresa_id=$1, tipo=$2, documento=$3, documento_normalizado=$4,\n        nome=$5, razao_social=$6, nome_fantasia=$7, nome_social=$8,\n        inscricao_estadual=$9, inscricao_municipal=$10, email=$11, telefone=$12, celular=$13,\n        status=$14, origem=$15, codigo_legado=$16, legacy_id=$17, source_system=$18,\n        migration_batch=$19, observacoes=$20, ativo=$21\n       WHERE group_id=$22 AND id=$23\n       RETURNING *`,\n      [\n        next.empresa_id, next.tipo, next.documento, next.documento_normalizado,\n        next.nome, next.razao_social, next.nome_fantasia, next.nome_social,\n        next.inscricao_estadual, next.inscricao_municipal, next.email, next.telefone, next.celular,\n        next.status, next.origem, next.codigo_legado, next.legacy_id, next.source_system,\n        next.migration_batch, next.observacoes, next.ativo,\n        scope.groupId, id,\n      ],\n    );"
      ]
    ]
  },
  "src/api/httpApiClient.js": {
    "hash": "c4d8e6c5eb1cae7f37d111656d3f48c9a7f1ba50421a0d4a0be6d4a38afa75df",
    "hunks": [
      [
        "    /**\n     * Lookup leve de vínculo operacional (somente /clientes).\n     * Evita fan-out N×5 do list() completo na hidratação de labels por linha.\n     * @param {{clienteEmpresaId?:string,signal?:AbortSignal}} [options]\n     */\n    async resolveClienteEmpresa({ clienteEmpresaId, signal } = {}) {\n      const before = Object.freeze({ ...(getScope() || {}) });\n      const matches = current => current.token === before.token && current.groupId === before.groupId\n        && current.empresaId === before.empresaId && current.actorId === before.actorId;\n      const failure = (status, code) => createHttpError(status, { error: { code } }, undefined);\n      if (!before.token || !before.groupId || !before.empresaId || !before.actorId) throw failure(401, 'AUTH_COMPANY_REQUIRED');\n      if (typeof clienteEmpresaId !== 'string'\n        || clienteEmpresaId.length !== 36 || clienteEmpresaId !== clienteEmpresaId.trim()) {\n        throw failure(422, 'VALIDATION_ERROR');\n      }\n      if (signal?.aborted) throw failure(409, 'CONTEXT_CHANGED');\n      let page, caught;\n      try {\n        page = await request('/api/v1/clientes', {\n          query: {\n            operacao: true, ativo: true, cliente_empresa_id: clienteEmpresaId,\n            search: '', limit: 1, offset: 0, order_by: 'codigo',\n          },\n          signal, unwrap: false,\n        }, before);\n      } catch (error) { caught = error; }\n      if (signal?.aborted || !matches(getScope() || {})) throw failure(409, 'CONTEXT_CHANGED');\n      if (caught) throw caught;\n      if (!page) throw failure(502, 'COMERCIAL_MASTERS_INVALID');\n      return { clientes: page };\n    },\n",
        ""
      ],
      [
        "    /** @param {{ limit?: number, offset?: number, search?: string, status?: string, clienteEmpresaId?: string, clienteId?: string, tipoOperacao?: string, signal?: AbortSignal }} [options] */\n    list({ limit = 50, offset = 0, search, status, clienteEmpresaId, clienteId, tipoOperacao, signal } = {}) {\n      return request('/api/v1/pedidos', { query: { limit, offset, search, status, clienteEmpresaId, clienteId, tipoOperacao }, signal, unwrap: false });\n    },\n",
        "    /** @param {{ limit?: number, offset?: number, search?: string, status?: string, clienteEmpresaId?: string, tipoOperacao?: string, signal?: AbortSignal }} [options] */\n    list({ limit = 50, offset = 0, search, status, clienteEmpresaId, tipoOperacao, signal } = {}) {\n      return request('/api/v1/pedidos', { query: { limit, offset, search, status, clienteEmpresaId, tipoOperacao }, signal, unwrap: false });\n    },\n"
      ],
      [
        "  };\n\n  const comercialMasters = {\n    /** @param {{clienteSearch?:string,produtoSearch?:string,clienteEmpresaId?:string,signal?:AbortSignal}} [options] */\n    async list({ clienteSearch = '', produtoSearch = '', clienteEmpresaId, signal } = {}) {\n      const before = Object.freeze({ ...(getScope() || {}) });\n      const matches = current => current.token === before.token && current.groupId === before.groupId\n        && current.empresaId === before.empresaId && current.actorId === before.actorId;\n",
        "  };\n\n  const comercialMasters = {\n    /** @param {{clienteSearch?:string,produtoSearch?:string,signal?:AbortSignal}} [options] */\n    async list({ clienteSearch = '', produtoSearch = '', signal } = {}) {\n      const before = Object.freeze({ ...(getScope() || {}) });\n      const matches = current => current.token === before.token && current.groupId === before.groupId\n        && current.empresaId === before.empresaId && current.actorId === before.actorId;\n"
      ],
      [
        "        throw failure(422, 'VALIDATION_ERROR');\n      }\n      if (signal?.aborted) throw failure(409, 'CONTEXT_CHANGED');\n      if (clienteEmpresaId !== undefined && (typeof clienteEmpresaId !== 'string'\n        || clienteEmpresaId.length !== 36 || clienteEmpresaId !== clienteEmpresaId.trim() || clienteSearch)) {\n        throw failure(422, 'VALIDATION_ERROR');\n      }\n      let pages, caught;\n      try {\n        pages = await Promise.all([\n          request('/api/v1/clientes', { query: { operacao: true, ativo: true, cliente_empresa_id: clienteEmpresaId, search: clienteSearch, limit: clienteEmpresaId ? 1 : 50, offset: 0, order_by: 'codigo' }, signal, unwrap: false }, before),\n          request('/api/v1/produtos', { query: { operacao: true, ativo: true, search: produtoSearch, limit: 50, offset: 0 }, signal, unwrap: false }, before),\n          request('/api/v1/condicoes-pagamento', { query: { ativo: true, limit: 200, offset: 0 }, signal, unwrap: false }, before),\n          request('/api/v1/unidades-medida', { query: { ativo: true, limit: 200 }, signal, unwrap: false }, before),\n",
        "        throw failure(422, 'VALIDATION_ERROR');\n      }\n      if (signal?.aborted) throw failure(409, 'CONTEXT_CHANGED');\n      let pages, caught;\n      try {\n        pages = await Promise.all([\n          request('/api/v1/clientes', { query: { operacao: true, ativo: true, search: clienteSearch, limit: 50, offset: 0, order_by: 'codigo' }, signal, unwrap: false }, before),\n          request('/api/v1/produtos', { query: { operacao: true, ativo: true, search: produtoSearch, limit: 50, offset: 0 }, signal, unwrap: false }, before),\n          request('/api/v1/condicoes-pagamento', { query: { ativo: true, limit: 200, offset: 0 }, signal, unwrap: false }, before),\n          request('/api/v1/unidades-medida', { query: { ativo: true, limit: 200 }, signal, unwrap: false }, before),\n"
      ],
      [
        "        async create(data) {\n          return hydrateClienteHttpRowForUi(\n            await base.create(toClienteMasterHttpPayload(data, { mode: 'create' })),\n          );\n        },\n        async update(id, data) {\n          return hydrateClienteHttpRowForUi(\n            await base.update(id, toClienteMasterHttpPayload(data, { mode: 'update' })),\n          );\n        },",
        "        async create(data) {\n          return hydrateClienteHttpRowForUi(await base.create(toClienteMasterHttpPayload(data)));\n        },\n        async update(id, data) {\n          return hydrateClienteHttpRowForUi(await base.update(id, toClienteMasterHttpPayload(data)));\n        },"
      ]
    ]
  }
};
