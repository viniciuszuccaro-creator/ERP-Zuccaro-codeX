import React, { useState, useEffect, useRef } from "react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { readErpHttpSession } from "@/api/erpHttpSession";
import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, Users, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import useContextoGrupoEmpresa from "@/components/lib/useContextoGrupoEmpresa";
import { normalizeCadastroSearch } from "@/components/cadastros/cadastrosSearchFilter";

/**
 * Componente seletor de contexto: GRUPO ou EMPRESA
 * Aparece no header/topo do sistema
 * Permite trocar entre visão consolidada (grupo) e visão individual (empresa)
 */
export default function EmpresaSwitcher() {
  const {
    user,
    contexto,
    grupoAtual,
    empresaAtual,
    empresasDoGrupo,
    podeOperarEmGrupo,
    trocarParaGrupo,
    trocarParaEmpresa,
    isLoading
  } = useContextoGrupoEmpresa();

  const [open, setOpen] = useState(false);
  const [termo, setTermo] = useState("");
  const trocaEmCurso = useRef(false);
  const trocando = trocarParaGrupo.isPending || trocarParaEmpresa.isPending;

  // Buscar grupos disponíveis para o usuário (somente vínculos; sem listagem global)
  const { data: gruposDisponiveis = [] } = useQuery({
    queryKey: ['grupos-usuario', user?.id, grupoAtual?.id],
    queryFn: async () => {
      if (isHttpBackendMode) return grupoAtual ? [grupoAtual] : [];
      if (!user?.grupos_vinculados || user.grupos_vinculados.length === 0) {
        return [];
      }

      const grupos = [];
      for (const vinculo of user.grupos_vinculados) {
        if (vinculo.ativo !== false && vinculo.grupo_id) {
          try {
            const grupo = await base44.entities.GrupoEmpresarial.get(vinculo.grupo_id);
            if (grupo && (!grupo.status || grupo.status === 'Ativo')) {
              grupos.push(grupo);
            }
          } catch (error) {
            console.warn(`Grupo ${vinculo.grupo_id} não encontrado:`, error);
          }
        }
      }
      return grupos;
    },
    enabled: !!user,
  });

  const httpSession = isHttpBackendMode ? readErpHttpSession() : null;
  const httpGroupId = user?.grupo_atual_id || grupoAtual?.id;
  const httpBound = Boolean(httpSession && httpSession.actorId === user?.id && httpSession.groupId === httpGroupId);
  const httpCompaniesKey = JSON.stringify(user?.empresas_para_troca ?? httpSession?.empresas ?? []);
  // Empresas disponíveis: somente empresas_vinculadas do usuario (sem Empresa.list global)
  const { data: empresasDisponiveis = [] } = useQuery({
    queryKey: ['empresas-usuario', user?.id, user?.grupo_atual_id,
      isHttpBackendMode ? [httpSession?.actorId, httpSession?.groupId, httpCompaniesKey] : empresasDoGrupo],
    queryFn: async () => {
      if (isHttpBackendMode) {
        const active = readErpHttpSession();
        if (!active || active.actorId !== user?.id || active.groupId !== httpGroupId) return [];
        // Empty/revoked server membership must never revive an older mirror.
        return (user?.empresas_para_troca ?? active.empresas ?? []).filter(e => e.group_id === active.groupId && e.status === 'Ativa');
      }
      if (user?.empresas_vinculadas && user.empresas_vinculadas.length > 0) {
        const empresas = [];
        for (const rawVinculo of user.empresas_vinculadas) {
          const vinculo = typeof rawVinculo === 'string'
            ? { empresa_id: rawVinculo, ativo: true }
            : rawVinculo;
          if (vinculo?.ativo !== false && vinculo?.empresa_id) {
            try {
              const empresa = await base44.entities.Empresa.get(vinculo.empresa_id);
              if (empresa && empresa.status === 'Ativa') {
                empresas.push({
                  ...empresa,
                  nivel_acesso: vinculo.nivel_acesso || 'Operacional'
                });
              }
            } catch (error) {
              console.warn(`Empresa ${vinculo.empresa_id} não encontrada:`, error);
            }
          }
        }
        return empresas;
      }

      return [];
    },
    enabled: !!user,
  });

  const termoNormalizado = normalizeCadastroSearch(termo);
  const empresasListadas = (isHttpBackendMode && !httpBound ? [] : empresasDisponiveis || [])
    .filter((empresa) => empresa?.id && (
      !termoNormalizado
      || normalizeCadastroSearch(empresa.nome_fantasia || empresa.razao_social).includes(termoNormalizado)
      || normalizeCadastroSearch(empresa.cnpj).includes(termoNormalizado)
    ))
    .sort((a, b) => String(a.nome_fantasia || a.razao_social || "")
      .localeCompare(String(b.nome_fantasia || b.razao_social || ""), 'pt-BR'));

   if (isLoading || !user) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-lg animate-pulse">
        <div className="w-32 h-8 bg-slate-200 rounded"></div>
      </div>
    );
  }

  const valorAtual = contexto === 'grupo'
    ? `grupo:${grupoAtual?.id}`
    : `empresa:${empresaAtual?.id}`;

  const handleSelecaoContexto = async (value) => {
    if (trocaEmCurso.current || value === valorAtual) return;
    const [tipo, id] = value.split(':');
    if (!id || (tipo !== 'grupo' && tipo !== 'empresa')) return;

    const mutation = tipo === 'grupo' ? trocarParaGrupo : trocarParaEmpresa;
    trocaEmCurso.current = true;
    setOpen(false);
    try {
      await mutation.mutateAsync(id);
      setTermo('');
    } catch {
      // A mutação já apresenta o erro e o valor continua vindo do contexto ativo.
    } finally {
      trocaEmCurso.current = false;
    }
  };

  const nomeAtual = contexto === 'grupo'
    ? grupoAtual?.nome_do_grupo
    : (empresaAtual?.nome_fantasia || empresaAtual?.razao_social);

  return (
    <div className="relative">
      <Select disabled={trocando} value={valorAtual} onValueChange={handleSelecaoContexto} open={open} onOpenChange={setOpen}>
        <SelectTrigger
          className="min-h-11 w-full sm:w-64 md:w-72 lg:w-[280px] bg-white border-slate-300 hover:bg-slate-50 transition-colors"
          data-action="empresa-switcher"
          aria-label="Seletor de grupo ou empresa"
          aria-busy={trocando}
        >
          <div className="flex items-center gap-2 w-full pointer-events-none">
            {contexto === 'grupo' ? (
              <Users className="w-4 h-4 text-blue-600" />
            ) : (
              <Building2 className="w-4 h-4 text-purple-600" />
            )}
            <div className="flex flex-col items-start flex-1 min-w-0">
              <span className="text-xs text-slate-500 uppercase font-semibold">
                {contexto === 'grupo' ? 'Grupo Corporativo' : 'Empresa operacional'}
              </span>
              <span className="text-sm font-medium text-slate-900 truncate w-full">
                {trocando ? 'Alterando contexto…' : nomeAtual || '—'}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" aria-hidden />
          </div>
        </SelectTrigger>
        
        <SelectContent className="w-[var(--radix-select-trigger-width)]">
           <div className="p-2 sticky top-0 bg-white border-b border-slate-200">
             <Input
               type="search"
               autoComplete="off"
               spellCheck={false}
               aria-label="Buscar empresa por nome ou CNPJ"
               value={termo}
               onChange={(e) => setTermo(e.target.value)}
               placeholder="Buscar empresa por nome ou CNPJ…"
               className="h-8 text-sm"
               data-action="empresa-switcher-busca"
             />
           </div>
          {/* GRUPOS DISPONÍVEIS */}
          {podeOperarEmGrupo && gruposDisponiveis.length > 0 && (
            <SelectGroup>
              <SelectLabel className="flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase">
                <Users className="w-4 h-4" />
                Grupos Corporativos
              </SelectLabel>
              {gruposDisponiveis.map((grupo) => (
                <SelectItem 
                  key={`grupo:${grupo.id}`} 
                  value={`grupo:${grupo.id}`}
                  className="cursor-pointer"
                  data-scope="grupo"
                  data-group-id={grupo.id}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span className="font-medium">{grupo.nome_do_grupo}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono ml-6 truncate max-w-[200px]" title={grupo.id}>
                        id {String(grupo.id || '').slice(0, 8)}…
                      </span>
                    </div>
                    {contexto === 'grupo' && grupoAtual?.id === grupo.id && (
                      <Badge className="bg-blue-100 text-blue-700 text-xs">Atual</Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectGroup>
          )}

          {/* EMPRESAS DISPONÍVEIS */}
          {empresasListadas.length > 0 && (
            <SelectGroup>
              <SelectLabel className="flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase mt-2">
                <Building2 className="w-4 h-4" />
                Empresas / Filiais
              </SelectLabel>
              {empresasListadas.map((empresa) => (
                <SelectItem 
                  key={`empresa:${empresa.id}`} 
                  value={`empresa:${empresa.id}`}
                  className="cursor-pointer"
                  data-scope="empresa"
                  data-empresa-id={empresa.id}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-purple-600" />
                        <span className="font-medium">
                          Empresa · {empresa.nome_fantasia || empresa.razao_social}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 ml-6 flex-wrap">
                        <span className="text-xs text-slate-500">{empresa.cnpj || 'CNPJ ausente'}</span>
                        <span className="text-[10px] text-slate-400 font-mono" title={empresa.id}>
                          id {String(empresa.id || '').slice(0, 8)}…
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {empresa.tipo}
                        </Badge>
                        {empresa.nivel_acesso ? (
                          <Badge variant="outline" className="text-xs">
                            {empresa.nivel_acesso}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                    {contexto === 'empresa' && empresaAtual?.id === empresa.id && (
                      <Badge className="bg-purple-100 text-purple-700 text-xs">Atual</Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectGroup>
          )}

          {/* MENSAGEM SE NÃO TIVER ACESSO */}
          {!podeOperarEmGrupo && gruposDisponiveis.length === 0 && empresasDisponiveis.length === 0 && (
            <div className="p-4 text-center text-sm text-slate-500">
              <p>Você não tem acesso a grupos ou empresas.</p>
              <p className="text-xs mt-1">Entre em contato com o administrador.</p>
            </div>
          )}
        </SelectContent>
      </Select>

      {/* INDICADOR DE CONTEXTO ATUAL — não captura clique do seletor */}
      <div className="absolute -bottom-6 left-0 right-0 flex justify-center pointer-events-none">
        <Badge 
          className={`text-[10px] ${
            contexto === 'grupo' 
              ? 'bg-blue-100 text-blue-700 border-blue-300' 
              : 'bg-purple-100 text-purple-700 border-purple-300'
          }`}
        >
          {contexto === 'grupo' ? 'Visão Consolidada' : 'Visão Individual'}
        </Badge>
      </div>
    </div>
  );
}
