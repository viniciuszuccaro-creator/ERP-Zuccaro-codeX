/**
 * Abertura única de Visualizador de Cadastros Gerais.
 * Usa uniqueKey do WindowManager para impedir duas janelas no mesmo clique
 * (Card + botão Abrir / duplo clique). O WindowManager registra a chave
 * antes de atualizar o estado das janelas.
 */

/**
 * @param {(component: unknown, props?: object, options?: object) => string} openWindow
 * @param {object} args
 * @param {unknown} args.component
 * @param {string} args.entityName
 * @param {string} args.title
 * @param {object} [args.props]
 * @param {number} [args.width]
 * @param {number} [args.height]
 */
export function openCadastroEntityWindow(openWindow, {
  component,
  entityName,
  title,
  props = {},
  width = 1400,
  height = 800,
}) {
  if (component == null) throw new TypeError('Componente de cadastro obrigatorio.');
  const entity = String(entityName || '').trim();
  const uniqueKey = entity ? `Cadastros.${entity}.visualizador` : `Cadastros.${String(title || 'janela')}`;
  return openWindow(component, props, {
    title: title || entity || 'Cadastro',
    width,
    height,
    uniqueKey,
  });
}
