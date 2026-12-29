import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import ts from 'typescript';
import {readBoundaryRemainder} from './helpers/readBoundaryRemainder.js';
import {restoreDashboardCadastroCounts} from './helpers/restoreDashboardCadastroCounts.js';
import {restoreDashboardIaAvailability} from './helpers/restoreDashboardIaAvailability.js';

const files = {
  cache: ['src/components/lib/useIndexedDBCache.jsx', '26d395ddbdc117fcb9d79311412d66b1388a1f41638ba111306eba045824fb0c'],
  modal: ['src/components/lib/WindowModal.jsx', '07f332c08bb465c50b3f4baaf74d93a7edddde99fbcf3597afb457426d069373'],
  driver: ['src/components/mobile/AppEntregasMotorista.jsx', 'ef9273614d17281d675643ab484faee93a78ea762afccdbcca582ab9dd039532'],
  dre: ['src/components/relatorios/DREComparativo.jsx', '7d9cc13ab4c7c13dd4190cfbf9a3b57f9e170f52f6a0219958225a74d8bb7434'],
  export: ['src/components/ui/ExportMenu.jsx', 'ea9ec90fcaddc2b5a461443bd95a288c8ca4627b2bdc7411040ecb4f91f0f3bf'],
  dashboard: ['src/pages/Dashboard.jsx', '5b8ddf19ed369ceb076cd9a80cbc08ae7009eb30fd0a40ffe277135c3f01d00a'],
  quote: ['src/pages/OrcamentoSite.jsx', 'c8a2db58e48fe10416f1b270f48701f36f2ba90124c4ae59094edfb22754525b'],
};
const source = key => fs.readFileSync(files[key][0], 'utf8').replace(/\r\n/g, '\n');
const ast = key => ts.createSourceFile(files[key][0], source(key), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function nodes(key, predicate) {
  const tree = ast(key), found = [];
  function visit(node) { if (predicate(node, tree)) found.push(node); ts.forEachChild(node, visit); }
  visit(tree); return {tree, found};
}
function variable(key, name) {
  const {tree, found} = nodes(key, node => ts.isVariableDeclaration(node) && node.name.getText() === name);
  assert.equal(found.length, 1, name); return {tree, node: found[0]};
}
function bind(key, name, dependencies) {
  const {tree, node} = variable(key, name);
  return new Function(...Object.keys(dependencies), `return (${node.initializer.getText(tree)});`)(...Object.values(dependencies));
}
function replaceExact(text, after, before, count = 1) {
  assert.equal(text.split(after).length - 1, count, after);
  return text.split(after).join(before);
}
// Exact UI changes reviewed against 79e5a061. Dashboard composition is enumerated separately.
const reviewedPresentation = {
  modal: [
    ["  const { closeWindow, minimizeWindow, toggleMaximize, bringToFront, updateWindow } = useWindowManager();\n  const windowRef = useRef(null);\n  const activePointer = useRef(null);\n  const [isDragging, setIsDragging] = useState(false);\n  const [isResizing, setIsResizing] = useState(false);\n", "  const { closeWindow, minimizeWindow, toggleMaximize, bringToFront, updateWindow } = useWindowManager();\n  const windowRef = useRef(null);\n  const [isDragging, setIsDragging] = useState(false);\n  const [isResizing, setIsResizing] = useState(false);\n"],
    ["      };\n\n  // Captura o ponteiro para manter o gesto fora do cabeçalho.\n  const handleDragPointerDown = (e) => {\n    if (window.isMaximized || e.target.closest('.window-controls') || e.button !== 0 || activePointer.current !== null) return;\n    \n    e.preventDefault();\n    e.stopPropagation();\n    \n    e.currentTarget.setPointerCapture(e.pointerId);\n    activePointer.current = e.pointerId;\n    setIsDragging(true);\n    setDragStart({\n", "      };\n\n  // Iniciar drag - MELHORADO\n  const handleMouseDown = (e) => {\n    if (window.isMaximized || e.target.closest('.window-controls')) return;\n    \n    e.preventDefault();\n    e.stopPropagation();\n    \n    setIsDragging(true);\n    setDragStart({\n"],
    ["  };\n\n  const handleResizePointerDown = (e) => {\n    if (window.isMaximized || e.button !== 0 || activePointer.current !== null) return;\n    \n    e.preventDefault();\n    e.stopPropagation();\n    \n    e.currentTarget.setPointerCapture(e.pointerId);\n    activePointer.current = e.pointerId;\n    setIsResizing(true);\n    setResizeStart({\n", "  };\n\n  // Iniciar resize - MELHORADO\n  const handleResizeMouseDown = (e) => {\n    if (window.isMaximized) return;\n    \n    e.preventDefault();\n    e.stopPropagation();\n    \n    setIsResizing(true);\n    setResizeStart({\n"],
    ["  };\n\n  useEffect(() => {\n    const handlePointerMove = (e) => {\n      if (e.pointerId !== activePointer.current) return;\n      if (isDragging) {\n        e.preventDefault();\n", "  };\n\n  // Movimento do mouse - CORRIGIDO PARA USAR WINDOW GLOBAL\n  useEffect(() => {\n    const handleMouseMove = (e) => {\n      if (isDragging) {\n        e.preventDefault();\n"],
    ["    };\n\n    const handlePointerEnd = (e) => {\n      if (e.pointerId !== activePointer.current) return;\n      activePointer.current = null;\n      setIsDragging(false);\n      setIsResizing(false);\n", "    };\n\n    const handleMouseUp = () => {\n      setIsDragging(false);\n      setIsResizing(false);\n"],
    ["\n    if (isDragging || isResizing) {\n      globalThis.window.addEventListener('pointermove', handlePointerMove);\n      globalThis.window.addEventListener('pointerup', handlePointerEnd);\n      globalThis.window.addEventListener('pointercancel', handlePointerEnd);\n      globalThis.window.addEventListener('lostpointercapture', handlePointerEnd);\n      return () => {\n        globalThis.window.removeEventListener('pointermove', handlePointerMove);\n        globalThis.window.removeEventListener('pointerup', handlePointerEnd);\n        globalThis.window.removeEventListener('pointercancel', handlePointerEnd);\n        globalThis.window.removeEventListener('lostpointercapture', handlePointerEnd);\n      };\n    }\n", "\n    if (isDragging || isResizing) {\n      globalThis.window.addEventListener('mousemove', handleMouseMove);\n      globalThis.window.addEventListener('mouseup', handleMouseUp);\n      return () => {\n        globalThis.window.removeEventListener('mousemove', handleMouseMove);\n        globalThis.window.removeEventListener('mouseup', handleMouseUp);\n      };\n    }\n"],
    ["      <div\n        className=\"bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 flex items-center justify-between cursor-move select-none active:cursor-grabbing\"\n        onPointerDown={handleDragPointerDown}\n        style={{ touchAction: 'none', userSelect: 'none' }}\n      >\n", "      <div\n        className=\"bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 flex items-center justify-between cursor-move select-none active:cursor-grabbing\"\n        onMouseDown={handleMouseDown}\n        style={{ touchAction: 'none', userSelect: 'none' }}\n      >\n"],
    ["              minimizeWindow(window.id);\n            }}\n            className=\"inline-flex h-11 w-11 items-center justify-center hover:bg-blue-800 rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white\"\n            title=\"Minimizar\"\n            aria-label=\"Minimizar\"\n", "              minimizeWindow(window.id);\n            }}\n            className=\"p-1.5 hover:bg-blue-800 rounded transition-colors\"\n            title=\"Minimizar\"\n            aria-label=\"Minimizar\"\n"],
    ["              toggleMaximize(window.id);\n            }}\n            className=\"inline-flex h-11 w-11 items-center justify-center hover:bg-blue-800 rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white\"\n            title={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n            aria-label={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n", "              toggleMaximize(window.id);\n            }}\n            className=\"p-1.5 hover:bg-blue-800 rounded transition-colors\"\n            title={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n            aria-label={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n"],
    ["          <button\n            type=\"button\"\n            onPointerDown={(e) => e.stopPropagation()}\n            onClick={(e) => {\n              e.preventDefault();\n", "          <button\n            type=\"button\"\n            onPointerDown={(e) => {\n              e.preventDefault();\n              e.stopPropagation();\n            }}\n            onClick={(e) => {\n              e.preventDefault();\n"],
    ["              closeWindow(window.id);\n            }}\n            className=\"inline-flex h-11 w-11 items-center justify-center hover:bg-red-600 rounded transition-colors relative z-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white\"\n            title=\"Fechar\"\n            aria-label=\"Fechar janela\"\n", "              closeWindow(window.id);\n            }}\n            className=\"p-1.5 hover:bg-red-600 rounded transition-colors relative z-30\"\n            title=\"Fechar\"\n            aria-label=\"Fechar janela\"\n"],
    ["        <div\n          className=\"absolute bottom-0 right-0 w-6 h-6 cursor-se-resize hover:bg-blue-200 transition-colors z-50 group\"\n          onPointerDown={handleResizePointerDown}\n          title=\"Arrastar para redimensionar\"\n          style={{ pointerEvents: 'auto', touchAction: 'none' }}\n        >\n          <div className=\"w-full h-full flex items-end justify-end p-0.5\">\n", "        <div\n          className=\"absolute bottom-0 right-0 w-6 h-6 cursor-se-resize hover:bg-blue-200 transition-colors z-50 group\"\n          onMouseDown={handleResizeMouseDown}\n          title=\"Arrastar para redimensionar\"\n          style={{ pointerEvents: 'auto' }}\n        >\n          <div className=\"w-full h-full flex items-end justify-end p-0.5\">\n"],
    [
      "            title=\"Minimizar\"\n            aria-label=\"Minimizar\"\n          >\n            <Minus className=\"w-4 h-4\" aria-hidden />\n          </button>",
      "            title=\"Minimizar\"\n          >\n            <Minus className=\"w-4 h-4\" />\n          </button>",
    ],
    [
      "            title={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n            aria-label={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n          >\n            {window.isMaximized ? (\n              <Minimize2 className=\"w-4 h-4\" aria-hidden />\n            ) : (\n              <Maximize2 className=\"w-4 h-4\" aria-hidden />\n            )}",
      "            title={window.isMaximized ? 'Restaurar' : 'Maximizar'}\n          >\n            {window.isMaximized ? (\n              <Minimize2 className=\"w-4 h-4\" />\n            ) : (\n              <Maximize2 className=\"w-4 h-4\" />\n            )}",
    ],
  ],
  driver: [
    [
      "    const move = (x, y) => { if (!drawing) return; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lastX, lastY); ctx.lineTo(x, y); ctx.stroke(); lastX = x; lastY = y; };\n    const end = () => { drawing = false; try { setAssinaturaBase64(canvas.toDataURL('image/png')); } catch (error) { console.error('[Entrega] Falha ao capturar assinatura.', error); toast.error('Não foi possível capturar a assinatura.'); } };\n    const getPos = (e) => { if (e.touches?.[0]) { const rect = canvas.getBoundingClientRect(); return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top }; } const rect = canvas.getBoundingClientRect(); return { x: e.offsetX ?? 0, y: e.offsetY ?? 0 }; };",
      "    const move = (x, y) => { if (!drawing) return; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lastX, lastY); ctx.lineTo(x, y); ctx.stroke(); lastX = x; lastY = y; };\n    const end = () => { drawing = false; try { setAssinaturaBase64(canvas.toDataURL('image/png')); } catch (error) { console.error('[Entrega] Falha ao capturar assinatura.', error); toast.error('Nao foi possivel capturar a assinatura.'); } };\n    const getPos = (e) => { if (e.touches?.[0]) { const rect = canvas.getBoundingClientRect(); return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top }; } const rect = canvas.getBoundingClientRect(); return { x: e.offsetX ?? 0, y: e.offsetY ?? 0 }; };",
    ],
    [
      "      });\n      throw new Error('Contexto ou permissão obrigatória para ação do motorista.');\n    }",
      "      });\n      throw new Error('Contexto ou permissao obrigatoria para acao do motorista.');\n    }",
    ],
    [
      "        await auditMotorista({ acao: 'Motorista.inicio.bloqueado', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', entregaId: entrega?.id });\n        throw new Error('Contexto ou permissão obrigatória para iniciar entrega.');\n      }",
      "        await auditMotorista({ acao: 'Motorista.inicio.bloqueado', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', entregaId: entrega?.id });\n        throw new Error('Contexto ou permissao obrigatoria para iniciar entrega.');\n      }",
    ],
    [
      "    } catch (error) {\n      toast.error(error?.message || 'Não foi possível iniciar a entrega');\n    }",
      "    } catch (error) {\n      toast.error(error?.message || 'Nao foi possivel iniciar a entrega');\n    }",
    ],
    [
      "            setFotoComprovante(String(reader.result || ''));\n            toast.success('Foto salva offline (será enviada no sync)');\n          };",
      "            setFotoComprovante(String(reader.result || ''));\n            toast.success('Foto salva offline (sera enviada no sync)');\n          };",
    ],
    [
      "      const canvas = document.getElementById('assinatura-canvas');\n      if (canvas && !(canvas instanceof HTMLCanvasElement)) throw new Error('Elemento de assinatura inválido.');\n      if (canvas instanceof HTMLCanvasElement) assinatura = canvas.toDataURL('image/png');",
      "      const canvas = document.getElementById('assinatura-canvas');\n      if (canvas && !(canvas instanceof HTMLCanvasElement)) throw new Error('Elemento de assinatura invalido.');\n      if (canvas instanceof HTMLCanvasElement) assinatura = canvas.toDataURL('image/png');",
    ],
    [
      "      console.error('[Entrega] Falha ao preparar assinatura.', error);\n      toast.error('Não foi possível preparar a assinatura da entrega.');\n      return;",
      "      console.error('[Entrega] Falha ao preparar assinatura.', error);\n      toast.error('Nao foi possivel preparar a assinatura da entrega.');\n      return;",
    ],
    [
      "            <p className=\"font-semibold\">App Motorista bloqueado</p>\n            <p>Selecione grupo e empresa e garanta permissão de entrega/motorista.</p>\n          </CardContent>",
      "            <p className=\"font-semibold\">App Motorista bloqueado</p>\n            <p>Selecione grupo e empresa e garanta permissao de entrega/motorista.</p>\n          </CardContent>",
    ],
    [
      "              <div className=\"mt-2 grid grid-cols-1 md:grid-cols-3 gap-2\">\n                <Input placeholder=\"Número do gateway SMS (ex.: 28900)\" value={smsNumero} onChange={(e)=>setSmsNumero(e.target.value)} aria-label=\"Número do gateway SMS (ex.: 28900)\" />\n                <Button variant=\"outline\" onClick={()=>{",
      "              <div className=\"mt-2 grid grid-cols-1 md:grid-cols-3 gap-2\">\n                <Input placeholder=\"Número do gateway SMS (ex.: 28900)\" value={smsNumero} onChange={(e)=>setSmsNumero(e.target.value)} />\n                <Button variant=\"outline\" onClick={()=>{",
    ],
    [
      "              <Truck className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n              <p className=\"text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma entrega pendente</p>\n            </div>",
      "              <Truck className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n              <p className=\"text-slate-500\">Nenhuma entrega pendente</p>\n            </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"appentregasmotoris-nome-de-quem-recebeu\">Nome de Quem Recebeu *</Label>\n            <Input id=\"appentregasmotoris-nome-de-quem-recebeu\"\n              value={nomeRecebedor}\n              onChange={(e) => setNomeRecebedor(e.target.value)}\n              placeholder=\"Nome completo…\"\n              className=\"mt-1\"",
      "          <div>\n            <Label>Nome de Quem Recebeu *</Label>\n            <Input\n              value={nomeRecebedor}\n              onChange={(e) => setNomeRecebedor(e.target.value)}\n              placeholder=\"Nome completo...\"\n              className=\"mt-1\"",
    ],
    [
      "          <div>\n            <Label htmlFor=\"appentregasmotoris-cpf-rg-opcional\">CPF/RG (Opcional)</Label>\n            <Input id=\"appentregasmotoris-cpf-rg-opcional\"\n              value={documentoRecebedor}",
      "          <div>\n            <Label>CPF/RG (Opcional)</Label>\n            <Input\n              value={documentoRecebedor}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"appentregasmotoris-quantidade-entregue\">Quantidade entregue *</Label>\n              <Input id=\"appentregasmotoris-quantidade-entregue\"\n                type=\"number\" inputMode=\"numeric\"\n                value={qtdParcial}",
      "            <div>\n              <Label>Quantidade entregue *</Label>\n              <Input\n                type=\"number\"\n                value={qtdParcial}",
    ],
    [
      "            <div className=\"mt-2 grid grid-cols-1 md:grid-cols-3 gap-2\">\n              <Input placeholder=\"Número do gateway SMS\" value={smsNumero} onChange={(e)=>setSmsNumero(e.target.value)} aria-label=\"Número do gateway SMS\" />\n              <Button variant=\"outline\" onClick={()=>{",
      "            <div className=\"mt-2 grid grid-cols-1 md:grid-cols-3 gap-2\">\n              <Input placeholder=\"Número do gateway SMS\" value={smsNumero} onChange={(e)=>setSmsNumero(e.target.value)} />\n              <Button variant=\"outline\" onClick={()=>{",
    ],
    [
      "            <label className=\"text-xs text-slate-600\">Motivo</label>\n            <select className=\"w-full border rounded p-2\" value={reversaMotivo} onChange={(e)=>setReversaMotivo(e.target.value)} aria-label=\"Motivo da logística reversa\">\n              <option>Recusa Total</option>",
      "            <label className=\"text-xs text-slate-600\">Motivo</label>\n            <select className=\"w-full border rounded p-2\" value={reversaMotivo} onChange={(e)=>setReversaMotivo(e.target.value)}>\n              <option>Recusa Total</option>",
    ],
    [
      "                <label className=\"text-xs text-slate-600\">Quantidade Devolvida</label>\n                <input type=\"number\" inputMode=\"numeric\" className=\"w-full border rounded p-2\" value={reversaQtd} onChange={(e)=>setReversaQtd(parseFloat(e.target.value)||0)} />\n              </div>",
      "                <label className=\"text-xs text-slate-600\">Quantidade Devolvida</label>\n                <input type=\"number\" className=\"w-full border rounded p-2\" value={reversaQtd} onChange={(e)=>setReversaQtd(parseFloat(e.target.value)||0)} />\n              </div>",
    ],
    [
      "                <label className=\"text-xs text-slate-600\">Valor Devolvido (R$)</label>\n                <input type=\"number\" inputMode=\"decimal\" step=\"0.01\" className=\"w-full border rounded p-2\" value={reversaValor} onChange={(e)=>setReversaValor(parseFloat(e.target.value)||0)} />\n              </div>",
      "                <label className=\"text-xs text-slate-600\">Valor Devolvido (R$)</label>\n                <input type=\"number\" step=\"0.01\" className=\"w-full border rounded p-2\" value={reversaValor} onChange={(e)=>setReversaValor(parseFloat(e.target.value)||0)} />\n              </div>",
    ],
  ],
  dre: [
    [
      "          <AlertTriangle className=\"h-5 w-5 text-amber-600\" />\n          <AlertDescription>Selecione grupo ou empresa e confirme permissão para visualizar o DRE comparativo.</AlertDescription>\n        </Alert>",
      "          <AlertTriangle className=\"h-5 w-5 text-amber-600\" />\n          <AlertDescription>Selecione grupo ou empresa e confirme permissao para visualizar o DRE comparativo.</AlertDescription>\n        </Alert>",
    ],
    [
      "          <Select value={periodo} onValueChange={setPeriodo}>\n            <SelectTrigger className=\"w-32\" aria-label=\"Filtro do DRE comparativo\">\n              <SelectValue />",
      "          <Select value={periodo} onValueChange={setPeriodo}>\n            <SelectTrigger className=\"w-32\">\n              <SelectValue />",
    ],
    [
      "          <Select value={tipoGrafico} onValueChange={setTipoGrafico}>\n            <SelectTrigger className=\"w-32\" aria-label=\"Filtro do DRE comparativo (2)\">\n              <SelectValue />",
      "          <Select value={tipoGrafico} onValueChange={setTipoGrafico}>\n            <SelectTrigger className=\"w-32\">\n              <SelectValue />",
    ],
    [
      "          <div className=\"overflow-x-auto\">\n            <Table aria-label=\"Tabela DRE comparativo\">\n              <TableHeader>",
      "          <div className=\"overflow-x-auto\">\n            <Table>\n              <TableHeader>",
    ],
  ],
  export: [
    [
      "  fileName = \"relatorio\",\n  title = \"Relatório\",\n  module = \"Sistema\",",
      "  fileName = \"relatorio\",\n  title = \"Relatorio\",\n  module = \"Sistema\",",
    ],
    [
      "      });\n      alert(\"Selecione grupo/empresa e confirme permissão para exportar.\");\n      return false;",
      "      });\n      alert(\"Selecione grupo/empresa e confirme permissao para exportar.\");\n      return false;",
    ],
    [
      "    if (!safeData.length) {\n      alert(\"Não há dados para exportar\");\n      return false;",
      "    if (!safeData.length) {\n      alert(\"Nao ha dados para exportar\");\n      return false;",
    ],
    [
      "    if (!printWindow) {\n      alert(\"Não foi possível abrir a janela de impressão.\");\n      return;",
      "    if (!printWindow) {\n      alert(\"Nao foi possivel abrir a janela de impressao.\");\n      return;",
    ],
    [
      "      <DropdownMenuTrigger asChild>\n        <Button\n          variant=\"outline\"\n          size=\"sm\"\n          disabled={blocked}\n          aria-label={`Exportar ${title}`}\n          data-action={`${section}.exportar`}\n          data-context-required=\"group-or-company\"\n          data-sensitive=\"true\"\n        >\n          <Download className=\"w-4 h-4 mr-2\" aria-hidden />\n          Exportar",
      "      <DropdownMenuTrigger asChild>\n        <Button variant=\"outline\" size=\"sm\" disabled={blocked} data-action={`${section}.exportar`} data-context-required=\"group-or-company\" data-sensitive=\"true\">\n          <Download className=\"w-4 h-4 mr-2\" />\n          Exportar",
    ],
    [
      "        <DropdownMenuItem onClick={exportToExcel} disabled={blocked}>\n          <FileSpreadsheet className=\"w-4 h-4 mr-2 text-green-600\" aria-hidden />\n          Exportar Excel (CSV)",
      "        <DropdownMenuItem onClick={exportToExcel} disabled={blocked}>\n          <FileSpreadsheet className=\"w-4 h-4 mr-2 text-green-600\" />\n          Exportar Excel (CSV)",
    ],
    [
      "        <DropdownMenuItem onClick={exportToPDF} disabled={blocked}>\n          <FileText className=\"w-4 h-4 mr-2 text-red-600\" aria-hidden />\n          Exportar PDF (Imprimir)",
      "        <DropdownMenuItem onClick={exportToPDF} disabled={blocked}>\n          <FileText className=\"w-4 h-4 mr-2 text-red-600\" />\n          Exportar PDF (Imprimir)",
    ],
  ],
  quote: [
    [
      "    if (!isProdutoDisponivelSite(enriched, qty)) {\n      toast.error(\"Produto indisponível no estoque online ou sem preço.\");\n      return;",
      "    if (!isProdutoDisponivelSite(enriched, qty)) {\n      toast.error(\"Produto indisponivel no estoque online ou sem preco.\");\n      return;",
    ],
    [
      "          <div>\n            <h1 className=\"text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2\"><Store className=\"w-6 h-6 text-blue-600\" aria-hidden /> Catálogo • OrcamentoSite</h1>\n            <p className=\"text-slate-600 text-sm lg:text-base\">Multiempresa • Estoque por filial • Tabelas de preço</p>",
      "          <div>\n            <h1 className=\"text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2\"><Store className=\"w-6 h-6 text-blue-600\"/> Catálogo • OrcamentoSite</h1>\n            <p className=\"text-slate-600 text-sm lg:text-base\">Multiempresa • Estoque por filial • Tabelas de preço</p>",
    ],
    [
      "            <div className=\"relative\">\n              <Search className=\"w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400\" aria-hidden />\n              <Input\n                type=\"search\"\n                autoComplete=\"off\"\n                spellCheck={false}\n                aria-label=\"Buscar produtos do catálogo do site\"\n                value={busca}\n                onChange={(e) => setBusca(e.target.value)}\n                placeholder=\"Buscar produtos…\"\n                className=\"pl-9 w-[260px]\"\n                data-action=\"orcamento-site-busca-produtos\"\n              />\n            </div>\n            <Select value={tabelaId} onValueChange={setTabelaId}>\n              <SelectTrigger className=\"w-[220px]\" aria-label=\"Selecionar tabela de preço\">\n                <SelectValue placeholder=\"Tabela de preço…\" />\n              </SelectTrigger>",
      "            <div className=\"relative\">\n              <Search className=\"w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400\" />\n              <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder=\"Buscar produtos...\" className=\"pl-9 w-[260px]\" />\n            </div>\n            <Select value={tabelaId} onValueChange={setTabelaId}>\n              <SelectTrigger className=\"w-[220px]\">\n                <SelectValue placeholder=\"Tabela de preço\" />\n              </SelectTrigger>",
    ],
    [
      "            {isLoading ? (\n              <div className=\"p-6 text-slate-500\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando produtos...</div>\n            ) : produtosFiltrados.length === 0 ? (\n              <div className=\"p-6 text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhum produto encontrado.</div>\n            ) : (",
      "            {isLoading ? (\n              <div className=\"p-6 text-slate-500\">Carregando produtos...</div>\n            ) : produtosFiltrados.length === 0 ? (\n              <div className=\"p-6 text-slate-500\">Nenhum produto encontrado.</div>\n            ) : (",
    ],
    [
      "                        <div className=\"flex items-center gap-2 w-full\">\n                          <Input type=\"number\" inputMode=\"numeric\" min={1} defaultValue={1} className=\"w-20\" onChange={(e) => { const v = Math.max(1, Number(e.target.value)||1); e.target.dataset.q = String(v); }} aria-label=\"Campo — OrcamentoSite\" />\n                          <Button",
      "                        <div className=\"flex items-center gap-2 w-full\">\n                          <Input type=\"number\" min={1} defaultValue={1} className=\"w-20\" onChange={(e) => { const v = Math.max(1, Number(e.target.value)||1); e.target.dataset.q = String(v); }} />\n                          <Button",
    ],
    [
      "                        <span className=\"text-xs\">Qtd.</span>\n                        <Input type=\"number\" inputMode=\"numeric\" min={0} value={it.qty} className=\"w-20 h-8\" onChange={(e) => updateQty(it.produto.id, e.target.value)} aria-label=\"Campo — OrcamentoSite (2)\" />\n                        <Button size=\"sm\" variant=\"ghost\" onClick={() => removeItem(it.produto.id)}>Remover</Button>",
      "                        <span className=\"text-xs\">Qtd.</span>\n                        <Input type=\"number\" min={0} value={it.qty} className=\"w-20 h-8\" onChange={(e) => updateQty(it.produto.id, e.target.value)} />\n                        <Button size=\"sm\" variant=\"ghost\" onClick={() => removeItem(it.produto.id)}>Remover</Button>",
    ],
    [
      "                <div className=\"space-y-2 pt-2 border-t\">\n                  <Input type=\"text\" autoComplete=\"name\" spellCheck={false} aria-label=\"Nome do contato\" placeholder=\"Nome…\" value={contato.nome} onChange={(e) => setContato((c) => ({ ...c, nome: e.target.value }))} />\n                  <Input type=\"email\" autoComplete=\"email\" spellCheck={false} aria-label=\"E-mail do contato\" placeholder=\"E-mail…\" value={contato.email} onChange={(e) => setContato((c) => ({ ...c, email: e.target.value }))} />\n                  <Input type=\"tel\" inputMode=\"tel\" autoComplete=\"tel\" spellCheck={false} aria-label=\"Telefone do contato\" placeholder=\"Telefone…\" value={contato.telefone} onChange={(e) => setContato((c) => ({ ...c, telefone: e.target.value }))} />\n                  <Input type=\"text\" inputMode=\"numeric\" autoComplete=\"off\" spellCheck={false} aria-label=\"CPF ou CNPJ do contato\" placeholder=\"CPF/CNPJ…\" value={contato.documento} onChange={(e) => setContato((c) => ({ ...c, documento: e.target.value }))} />\n                </div>",
      "                <div className=\"space-y-2 pt-2 border-t\">\n                  <Input placeholder=\"Nome\" value={contato.nome} onChange={(e) => setContato((c) => ({ ...c, nome: e.target.value }))} />\n                  <Input placeholder=\"E-mail\" value={contato.email} onChange={(e) => setContato((c) => ({ ...c, email: e.target.value }))} />\n                  <Input placeholder=\"Telefone\" value={contato.telefone} onChange={(e) => setContato((c) => ({ ...c, telefone: e.target.value }))} />\n                  <Input placeholder=\"CPF/CNPJ\" value={contato.documento} onChange={(e) => setContato((c) => ({ ...c, documento: e.target.value }))} />\n                </div>",
    ],
  ],
};

for (const [key, [,hash]] of Object.entries(files)) test(`${key}: only enumerated browser boundary edits; all other executable code unchanged`, () => {
  let text = source(key);
  if (key === 'dashboard') text = restoreDashboardIaAvailability(text);
  for (const [current, previous] of reviewedPresentation[key] || []) {
    text = replaceExact(text, current, previous);
  }
  text = readBoundaryRemainder(files[key][0], text);
  if (key === 'cache') {
    text = replaceExact(text, 'req.onupgradeneeded = () => {\n      const db = req.result;', 'req.onupgradeneeded = (e) => {\n      const db = e.target.result;');
    text = replaceExact(text, 'req.onsuccess = () => { _db = req.result; resolve(_db); };', 'req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };');
  }
  if (key === 'modal') text = replaceExact(text, "e.target instanceof Element && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)", "['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)");
  if (key === 'driver') {
    text = replaceExact(text, 'useState(/** @returns {false | number} */ () => false)', 'useState(false)');
    text = replaceExact(text, "if (!(canvas instanceof HTMLCanvasElement)) return;\n    const ctx = canvas.getContext('2d');\n    if (!ctx) return;", "if (!canvas) return;\n    const ctx = canvas.getContext('2d');");
    text = replaceExact(text, "('connection' in navigator && navigator.connection && typeof navigator.connection === 'object' && 'effectiveType' in navigator.connection && typeof navigator.connection.effectiveType === 'string' && navigator.connection.effectiveType) || '4G'", "navigator.connection?.effectiveType || '4G'");
    text = replaceExact(text, 'input.files?.[0]', 'e.target.files[0]');
    text = replaceExact(text, "if (canvas && !(canvas instanceof HTMLCanvasElement)) throw new Error('Elemento de assinatura invalido.');\n      if (canvas instanceof HTMLCanvasElement) assinatura = canvas.toDataURL('image/png');", "if (canvas) assinatura = canvas.toDataURL('image/png');");
    text = replaceExact(text, "                  if (!(canvas instanceof HTMLCanvasElement)) return;\n", '');
    text = replaceExact(text, "                  if (!ctx) return;\n", '');
  }
  if (key === 'dashboard') {
    text = restoreDashboardCadastroCounts(text);
    text = replaceExact(text, '<p className="text-sm text-slate-600" role="status" aria-live="polite">', '<p className="text-sm text-slate-600">');
    let count = 0;
    text = text.replace(/Number\((otd|aproveitamentoBarra|taxaInadimplencia)\)(?= (?:>=|<) \d)/g, (_, value) => { count++; return value; });
    assert.equal(count, 12);
  }
  if (key === 'quote') text = replaceExact(text, '                              if (!(qtyInput instanceof HTMLInputElement)) return;\n', '');
  const emitted = ts.transpileModule(text, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.React, removeComments: true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'), hash);
});

test('IndexedDB upgrade/success use the owned request, not a foreign event target; open failure rejects', async () => {
  const tree = ast('cache');
  const fn = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'openDB');
  for (const fail of [false, true]) {
    const calls = [], db = {objectStoreNames: {contains: () => false}, createObjectStore: (...args) => {calls.push(args); return {createIndex: (...index) => calls.push(index)};}};
    const req = {result: db, error: new Error('synthetic open failure')};
    const open = new Function('indexedDB', `let _db=null; const DB_NAME='synthetic', DB_VERSION=1, STORE_NAME='query_cache'; ${fn.getText(tree)}; return openDB;`)({open: () => req});
    const result = open();
    if (fail) { req.onerror(); await assert.rejects(result, /synthetic open failure/); }
    else { req.onupgradeneeded({target: {result: null}}); req.onsuccess({target: null}); assert.equal(await result, db); assert.equal(await open(), db); assert.equal(calls.length, 2); }
  }
});

class SyntheticCanvas {
  constructor(context = {}) { this.context = context; this.handlers = new Map(); this.width = 600; this.height = 150; }
  getContext() { return this.context; }
  toDataURL() { return 'data:image/png;synthetic-signature'; }
  getBoundingClientRect() { return {left: 10, top: 20}; }
  addEventListener(name, fn) { this.handlers.set(name, fn); }
  removeEventListener(name, fn) { assert.equal(this.handlers.get(name), fn); this.handlers.delete(name); }
}
function signatureEffect(canvas, values) {
  const {tree, found} = nodes('driver', node => ts.isCallExpression(node) && node.expression.getText() === 'React.useEffect' && node.arguments[0]?.getText().includes("getElementById('assinatura-canvas')"));
  assert.equal(found.length, 1);
  return new Function('document', 'HTMLCanvasElement', 'setAssinaturaBase64', 'console', 'toast', `return (${found[0].arguments[0].getText(tree)})();`)(
    {getElementById: () => canvas}, SyntheticCanvas, value => values.push(value), {error: () => {}}, {error: () => values.push('error')});
}
test('signature effect rejects missing/wrong canvas or unavailable 2D context and cleans all six listeners', () => {
  for (const canvas of [null, {}, new SyntheticCanvas(null)]) assert.equal(signatureEffect(canvas, []), undefined);
  const strokes = [], values = [], canvas = new SyntheticCanvas({beginPath() {}, moveTo(...p) {strokes.push(p);}, lineTo(...p) {strokes.push(p);}, stroke() {}});
  const cleanup = signatureEffect(canvas, values); assert.equal(canvas.handlers.size, 6);
  canvas.handlers.get('mousedown')({offsetX: 1, offsetY: 2});
  canvas.handlers.get('mousemove')({offsetX: 3, offsetY: 4, preventDefault() {}});
  canvas.handlers.get('mouseup')(); assert.deepEqual(strokes, [[1,2],[3,4]]); assert.deepEqual(values, ['data:image/png;synthetic-signature']);
  cleanup(); assert.equal(canvas.handlers.size, 0);
});
test('preparing signature preserves the previous value if absent and blocks wrong canvas or encoder failure', () => {
  const {tree, node} = variable('driver', 'confirmarEntrega');
  const prelude = node.initializer.body.statements.slice(0, 2).map(n => n.getText(tree)).join('\n');
  for (const [canvas, expected, errors] of [[null, 'synthetic-previous', 0], [{}, undefined, 1], [new SyntheticCanvas(), 'data:image/png;synthetic-signature', 0], [{...new SyntheticCanvas()}, undefined, 1]]) {
    const notices = [];
    const result = new Function('document', 'HTMLCanvasElement', 'assinaturaBase64', 'console', 'toast', `${prelude}\nreturn assinatura;`)(
      {getElementById: () => canvas}, SyntheticCanvas, 'synthetic-previous', {error() {}}, {error: () => notices.push('error')});
    assert.equal(result, expected); assert.equal(notices.length, errors);
  }
});
test('GPS accepts the numeric browser watch ID, keeps current scoped payload and never invokes real geolocation', () => {
  for (const connection of [undefined, {}, {effectiveType: 'wifi'}, {effectiveType: 123}]) {
    const watches = [], rows = [], notices = [];
    const navigator = {geolocation: {watchPosition: success => {success({coords: {latitude: 1, longitude: 2, accuracy: 3, speed: 0}}); return 12;}}, ...(connection === undefined ? {} : {connection})};
    bind('driver', 'iniciarRastreamento', {navigator, setLocalizacao() {}, entregaAtual: {id: 'synthetic-delivery', empresa_id: 'synthetic-company'}, contextoValido: true,
      base44: {entities: {PosicaoVeiculo: {create: async row => rows.push(row)}}}, groupId: 'synthetic-group', empresaId: 'synthetic-company', user: {id: 'synthetic-user'},
      setRastreando: id => watches.push(id), toast: {success() {}, error: value => notices.push(value)}, console: {error() {}}})();
    assert.deepEqual(watches, [12]); assert.equal(rows[0].empresa_id, 'synthetic-company'); assert.equal(rows[0].group_id, 'synthetic-group');
    assert.equal(rows[0].conectividade, connection?.effectiveType === 'wifi' ? 'wifi' : '4G'); assert.deepEqual(notices, []);
  }
  const errors = []; bind('driver', 'iniciarRastreamento', {navigator: {}, toast: {error: value => errors.push(value)}})(); assert.equal(errors.length, 1);
});
test('indicator threshold conversions preserve all twelve expressions at numeric strings, zeros and invalid values', () => {
  const {tree, node} = variable('dashboard', 'kpisOperacionais');
  let count = 0;
  function visit(n) {
    if (ts.isBinaryExpression(n) && ts.isCallExpression(n.left) && n.left.expression.getText() === 'Number') {
      count++; const current = n.getText(tree), previous = current.replace(/Number\((\w+)\)/, '$1');
      for (const value of [0, 1, 4.99, 5, 9.99, 10, 69.99, 70, 79.99, 80, 89.99, 90, 100, '0', '5.0', '70.0', '90.0', 'NaN', 'Infinity']) {
        const deps = {otd: value, aproveitamentoBarra: value, taxaInadimplencia: value};
        const evaluate = text => new Function(...Object.keys(deps), `return ${text};`)(...Object.values(deps));
        assert.equal(evaluate(current), evaluate(previous));
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(node.initializer); assert.equal(count, 12);
});
test('export guard still denies permission/context/empty data/cancellation and awaits optional veto callback', async () => {
  const scenarios = [
    {blocked: true, safeData: [{}], expected: false, auditCount: 1},
    {blocked: false, safeData: [], expected: false, auditCount: 0},
    {blocked: false, safeData: [{}], confirm: false, expected: false, auditCount: 1},
    {blocked: false, safeData: [{}], onBeforeExport: async () => false, expected: false, auditCount: 0},
    {blocked: false, safeData: [{}], onBeforeExport: async () => true, expected: true, auditCount: 0},
    {blocked: false, safeData: [{}], confirm: true, expected: true, auditCount: 0},
  ];
  for (const scenario of scenarios) {
    const audits = [];
    const fn = bind('export', 'ensureCanExport', {blocked: scenario.blocked, safeData: scenario.safeData, section: 'Synthetic', title: 'Synthetic', audit: async row => audits.push(row),
      alert() {}, onBeforeExport: scenario.onBeforeExport, window: {confirm: () => scenario.confirm}});
    assert.equal(await fn('CSV'), scenario.expected); assert.equal(audits.length, scenario.auditCount);
  }
});

test('photo callback reads only its owned input, handles cancel and awaits a synthetic upload', async () => {
  const uploads = [], photos = [], file = new Blob(['synthetic image'], {type: 'image/png'});
  const input = {files: [], click() {}};
  const capture = bind('driver', 'tirarFoto', {document: {createElement: () => input}, navigator: {onLine: true},
    base44: {integrations: {Core: {UploadFile: async payload => {uploads.push(payload); return {file_url: 'synthetic-local-result'};}}}},
    setFotoComprovante: value => photos.push(value), toast: {success() {}, error() {}}});
  await capture(); await input.onchange({target: {files: [file]}}); assert.deepEqual(uploads, []);
  input.files = [file]; await input.onchange({target: null});
  assert.equal(uploads.length, 1); assert.equal(uploads[0].file, file); assert.deepEqual(photos, ['synthetic-local-result']);
});
test('window activation recognizes interactive Elements but not text/non-Elements', () => {
  const {tree, node} = variable('modal', 'isInteractiveElement');
  class Element { constructor(tagName) { this.tagName = tagName; } }
  const expression = new Function('e', 'Element', `return ${node.initializer.getText(tree)};`);
  for (const tag of ['INPUT','TEXTAREA','SELECT','BUTTON']) assert.equal(expression({target: new Element(tag)}, Element), true);
  for (const target of [null, {}, {tagName: 'INPUT'}, new Element('DIV')]) assert.equal(expression({target}, Element), false);
});
test('quote quantity guard does not add an item when the expected numeric input is absent or wrong', () => {
  const {tree, found} = nodes('quote', node => ts.isArrowFunction(node) && ts.isBlock(node.body) && node.body.getText().includes('const qtyInput =') && node.parameters[0]?.name.getText() === 'e');
  assert.equal(found.length, 1);
  class HTMLInputElement { constructor(value, q) { this.value = value; this.dataset = {q}; } }
  for (const [input, expected] of [[null, undefined], [{value: '2'}, undefined], [new HTMLInputElement('3'), 3], [new HTMLInputElement('3', '4'), 4]]) {
    const added = [];
    new Function('HTMLInputElement', 'addToCart', 'p', 'preco', 'isProdutoDisponivelSite', 'toast', `return (${found[0].getText(tree)});`)(
      HTMLInputElement, (product, qty) => added.push(qty), {id: 'synthetic-product'}, 1, () => true, {success() {}})({currentTarget: {parentElement: {querySelector: () => input}}});
    assert.deepEqual(added, expected === undefined ? [] : [expected]);
  }
});
test('actual export props accept optional callbacks and only the existing export action; no permission selector', () => {
  const tree = ast('export'), fn = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'ExportMenu');
  const docs = fn.jsDoc.map(doc => doc.getText(tree)).join('\n');
  const fixture = `${docs}\nfunction menu(${fn.parameters.map(p => p.getText(tree)).join(',')}) {}\n` +
    `menu({data: [], action: 'exportar'});\nmenu({data: [], onBeforeExport: async event => event.quantidade > 0, onExport: async event => { String(event.formato); }});\n` +
    `menu({data: [], action: 'pagar'});\nmenu({data: [], onBeforeExport: event => 'invalid'});\n`;
  const filename = path.resolve('tests/synthetic-export-contract.js');
  const options = {allowJs: true, checkJs: true, noEmit: true, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true};
  const host = ts.createCompilerHost(options), read = host.readFile; host.readFile = file => path.resolve(file) === filename ? fixture : read(file);
  const errors = ts.createProgram([filename], options, host).getSemanticDiagnostics().filter(e => e.file && path.resolve(e.file.fileName) === filename);
  assert.equal(errors.length, 2, errors.map(e => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('\n'));
  assert.ok(errors.every(e => e.file.text.slice(e.file.getPositionOfLineAndCharacter(e.file.getLineAndCharacterOfPosition(e.start).line, 0)).startsWith('menu({data: [], action: \'pagar\'});') ||
    e.file.text.slice(e.file.getPositionOfLineAndCharacter(e.file.getLineAndCharacterOfPosition(e.start).line, 0)).startsWith("menu({data: [], onBeforeExport: event => 'invalid'});")));
});

test('Dashboard uses the canonical inadimplencia key for indicator state and report navigation', () => {
  const dashboard = source('dashboard');
  assert.match(dashboard, /key: "inadimplencia",/);
  assert.match(dashboard, /indicatorState: vmStates\.inadimplencia,/);
  assert.match(dashboard, /drillDownUrl: dashboardViewModel\.drillDownUrls\.inadimplencia,/);
  assert.match(dashboard, /tab: 'financeiro', kpi: 'inadimplencia'/);
  assert.doesNotMatch(dashboard, /(?:vmStates|drillDownUrls)\.inadimplência/);
});

test('window drag captures the initiating pointer and ignores other contacts until cancellation', () => {
  const activePointer = { current: null };
  const window = { id: 'window-1', x: 12, y: 18 };
  const calls = [];
  const start = bind('modal', 'handleDragPointerDown', {
    window,
    activePointer,
    setIsDragging: value => calls.push(['drag', value]),
    setDragStart: value => calls.push(['start', value]),
    bringToFront: id => calls.push(['front', id]),
  });
  const end = bind('modal', 'handlePointerEnd', {
    activePointer,
    setIsDragging: value => calls.push(['drag', value]),
    setIsResizing: value => calls.push(['resize', value]),
  });
  const event = {
    button: 0,
    pointerId: 7,
    clientX: 30,
    clientY: 50,
    target: { closest: () => null },
    currentTarget: { setPointerCapture: id => calls.push(['capture', id]) },
    preventDefault() {},
    stopPropagation() {},
  };

  start(event);
  start({ ...event, pointerId: 8 });
  end({ pointerId: 8 });
  assert.equal(activePointer.current, 7);
  assert.deepEqual(calls, [
    ['capture', 7], ['drag', true], ['start', { x: 18, y: 32 }], ['front', 'window-1'],
  ]);
  end({ pointerId: 7 });
  assert.equal(activePointer.current, null);
  assert.deepEqual(calls.slice(-2), [['drag', false], ['resize', false]]);
});
