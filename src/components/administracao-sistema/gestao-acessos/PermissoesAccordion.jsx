import React from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CheckSquare } from "lucide-react";
import { ESTRUTURA_SISTEMA, ACOES, COR_CLASS } from "./permissionsConfig";

/**
 * @typedef {{ nome: string, abas?: string[] }} SecaoPermissao
 * @typedef {{ nome: string, cor: string, icone: string | React.ElementType, secoes: Record<string, SecaoPermissao> }} ModuloPermissao
 * @typedef {{ id: string, nome: string, icone: string | React.ElementType }} AcaoPermissao
 */

/**
 * @param {{
 *   formPermissoes: Record<string, Record<string, string[]>>,
 *   onTogglePermissao: (modulo: string, secao: string, acao: string) => void,
 *   onToggleSecao: (modulo: string, secao: string) => void,
 *   onToggleModulo: (modulo: string) => void,
 *   modulosExpandidos: string[],
 *   onModulosExpandidosChange: (modulos: string[]) => void,
 *   disabled?: boolean,
 *   estruturaSistema?: Record<string, ModuloPermissao>,
 *   acoes?: AcaoPermissao[],
 *   cores?: Record<string, string>,
 *   permissaoEdicao?: string,
 * }} props
 */
export default function PermissoesAccordion({
  formPermissoes,
  onTogglePermissao,
  onToggleSecao,
  onToggleModulo,
  modulosExpandidos,
  onModulosExpandidosChange,
  disabled = false,
  estruturaSistema = ESTRUTURA_SISTEMA,
  acoes = ACOES,
  cores = COR_CLASS,
  permissaoEdicao = undefined,

}) {
  const temPermissao = (modulo, secao, acao) =>
    formPermissoes?.[modulo]?.[secao]?.includes(acao) || false;

  const contarPermissoesModulo = (modulo) =>
    Object.values(formPermissoes?.[modulo] || {}).reduce(
      (t, s) => t + (s?.length || 0),
      0
    );

  return (
    <div className="border rounded-lg bg-slate-50 max-h-[50vh] overflow-auto">
      <TooltipProvider>
      <Accordion
        type="multiple"
        value={modulosExpandidos}
        onValueChange={onModulosExpandidosChange}
      >
        {Object.entries(estruturaSistema).map(([modId, mod]) => {
          const qtd = contarPermissoesModulo(modId);
          const IconeModulo = typeof mod.icone === "string" ? null : mod.icone;

          return (
            <AccordionItem key={modId} value={modId} className="border-b">
              <div className="flex items-center gap-2">
                <AccordionTrigger className="min-h-11 px-3 py-2 hover:bg-white/50 flex-1">
                  <div className="flex items-center gap-2 flex-1">
                    {IconeModulo ? (
                      <IconeModulo className={`w-4 h-4 ${cores[mod.cor] || "text-gray-600"}`} aria-hidden />
                    ) : (
                      <span className={`w-4 h-4 ${cores[mod.cor] || "text-gray-600"}`} aria-hidden>⊙</span>
                    )}
                    <span className="text-sm font-medium">{mod.nome}</span>
                    {qtd > 0 && (
                      <Badge className="bg-blue-100 text-blue-700 text-xs">{qtd}</Badge>
                    )}
                  </div>
                </AccordionTrigger>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mr-2 min-h-11 min-w-11 shrink-0 px-2 text-xs"
                  aria-label={`Alternar todas as permissões de ${mod.nome}`}
                  disabled={disabled}
                  data-permission={permissaoEdicao}
                  data-sensitive={permissaoEdicao ? true : undefined}
                  data-action={`RBAC.Permissoes.modulo.${modId}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleModulo(modId);
                  }}
                >
                  <CheckSquare className="w-3 h-3 mr-1" />
                  Tudo
                </Button>
              </div>
              <AccordionContent className="px-3 pb-3">
                <div className="space-y-2">
                  {Object.entries(mod.secoes).map(([secId, sec]) => {
                    const qtdSec = formPermissoes?.[modId]?.[secId]?.length || 0;

                    return (
                      <Card key={secId} className="border bg-white">
                        <CardHeader className="bg-slate-50 border-b py-2 px-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-semibold">{sec.nome}</p>
                              {sec.abas?.length > 0 && (
                                <p className="text-xs text-slate-400">
                                  {sec.abas.join(", ")}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              {qtdSec > 0 && (
                                <Badge className="bg-green-100 text-green-700 text-xs">
                                  {qtdSec}
                                </Badge>
                              )}
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="min-h-11 min-w-11 px-2 text-xs"
                                aria-label={`Alternar todas as permissões de ${sec.nome}`}
                                disabled={disabled}
                                data-permission={permissaoEdicao}
                                data-sensitive={permissaoEdicao ? true : undefined}
                                data-action={`RBAC.Permissoes.secao.${modId}.${secId}`}
                                onClick={() => onToggleSecao(modId, secId)}
                              >
                                <CheckSquare className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-2">
                          <div className="flex flex-wrap gap-1">
                            {acoes.map((acao) => {
                              const marcado = temPermissao(modId, secId, acao.id);
                              const IconeAcao = typeof acao.icone === "string" ? null : acao.icone;

                              return (
                                <label
                                  key={acao.id}
                                  className={`flex items-center gap-1 cursor-pointer px-2 py-1 rounded border text-xs transition-all ${
                                    marcado
                                      ? "bg-blue-100 border-blue-300 text-blue-700 font-semibold"
                                      : "bg-white border-slate-200 hover:bg-slate-50"
                                  }`}
                                >
                                  <Checkbox
                                    aria-label={acao.nome}
                                    checked={marcado}
                                    disabled={disabled}
                                    data-permission={permissaoEdicao}
                                    data-sensitive={permissaoEdicao ? true : undefined}
                                    data-action={`RBAC.Permissao.${modId}.${secId}.${acao.id}`}
                                    onCheckedChange={() =>
                                      onTogglePermissao(modId, secId, acao.id)
                                    }
                                  />
                                  {IconeAcao ? <IconeAcao className="w-3 h-3" aria-hidden /> : <span aria-hidden>⊙</span>}
                                  {acao.nome}
                                </label>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
      </TooltipProvider>
    </div>
  );
}
