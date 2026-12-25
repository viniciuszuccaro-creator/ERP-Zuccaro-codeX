import { useState } from "react";
import { base44 } from "@/api/base44Client";
import usePermissions from "@/components/lib/usePermissions";
import { toast } from "sonner";

/**
 * Hook extraído de ProdutoFormV22_Completo para encapsular funções de IA.
 */
export default function useProdutoIA({ formData = {}, setFormData, podeUsarIA } = {}) {
  const [iaSugestao, setIaSugestao] = useState(null);
  const [processandoIA, setProcessandoIA] = useState(false);
  const [sugestoesIA, setSugestoesIA] = useState({});
  const [gerandoDescricaoSEO, setGerandoDescricaoSEO] = useState(false);
  const [gerandoImagem, setGerandoImagem] = useState(false);

  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canUseAI =
    typeof podeUsarIA === "boolean"
      ? podeUsarIA
      : !permLoading && (canCreate("Cadastros", "Produto") || canEdit("Cadastros", "Produto"));

  const analisarDescricaoIA = async (descricao) => {
    if (!canUseAI) {
      toast.error("Sem permissão para usar IA no cadastro de produto.");
      return;
    }
    if (!descricao || descricao.length < 5) return;

    setProcessandoIA(true);
    try {
      const resultado = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise esta descrição de produto: "${descricao}".

Se for uma bitola de aço (ex: "Barra 8mm 12m CA-50", "Vergalhão 10mm"), retorne:
- eh_bitola: true
- peso_teorico_kg_m: peso teórico em kg/m
- bitola_diametro_mm: diâmetro em mm
- tipo_aco: CA-25, CA-50 ou CA-60
- ncm: "7214.20.00"
- grupo_produto: "Bitola"
- comprimento_barra_m: 12
- unidade_principal: "KG"
- unidades_secundarias: ["PÇ", "KG", "MT"]
- confianca: número de 0-100

Caso contrário, sugira: grupo_produto, ncm, unidade_principal, unidades_secundarias, confianca.`,
        response_json_schema: {
          type: "object",
          properties: {
            eh_bitola: { type: "boolean" },
            peso_teorico_kg_m: { type: "number" },
            bitola_diametro_mm: { type: "number" },
            tipo_aco: { type: "string" },
            ncm: { type: "string" },
            grupo_produto: { type: "string" },
            comprimento_barra_m: { type: "number" },
            unidade_principal: { type: "string" },
            unidades_secundarias: {
              type: "array",
              items: { type: "string" },
            },
            confianca: { type: "number" },
            explicacao: { type: "string" },
          },
        },
      });

      setIaSugestao(resultado);
      setSugestoesIA((prev) => ({
        ...prev,
        classificacao_confianca: resultado?.confianca,
      }));
      toast.success("IA analisou o produto!");
    } catch (error) {
      toast.error(error?.message || "Erro ao processar IA");
    } finally {
      setProcessandoIA(false);
    }
  };

  const aplicarSugestaoIA = () => {
    if (!iaSugestao) return;
    if (!canUseAI) {
      toast.error("Sem permissão para aplicar sugestões da IA.");
      return;
    }

    setFormData?.((prev) => ({
      ...prev,
      eh_bitola: iaSugestao.eh_bitola || false,
      peso_teorico_kg_m: iaSugestao.peso_teorico_kg_m || 0,
      bitola_diametro_mm: iaSugestao.bitola_diametro_mm || 0,
      tipo_aco: iaSugestao.tipo_aco || "CA-50",
      ncm: iaSugestao.ncm || "",
      grupo: iaSugestao.grupo_produto || prev.grupo,
      comprimento_barra_padrao_m: iaSugestao.comprimento_barra_m || 12,
      unidade_principal: iaSugestao.unidade_principal || "KG",
      unidades_secundarias: iaSugestao.unidades_secundarias || ["KG"],
    }));

    toast.success("Sugestões aplicadas!");
    setIaSugestao(null);
  };

  const gerarDescricaoSEO = async () => {
    if (!canUseAI) {
      toast.error("Sem permissão para gerar descrição SEO com IA.");
      return;
    }
    if (!formData.descricao) {
      toast.error("Preencha a descrição básica primeiro");
      return;
    }

    setGerandoDescricaoSEO(true);
    try {
      const descricaoSEO = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é um especialista em SEO para e-commerce.
Crie uma descrição detalhada e otimizada para SEO para este produto: "${formData.descricao}"
NCM: ${formData.ncm || "Não informado"}
Grupo: ${formData.grupo || "Não informado"}
É bitola: ${formData.eh_bitola ? "Sim" : "Não"}
Retorne apenas o texto da descrição.`,
      });

      setFormData?.((prev) => ({
        ...prev,
        descricao_seo: descricaoSEO,
      }));
      toast.success("Descrição SEO gerada!");
    } catch (error) {
      toast.error(error?.message || "Erro ao gerar descrição");
    } finally {
      setGerandoDescricaoSEO(false);
    }
  };

  const gerarImagemIA = async () => {
    if (!canUseAI) {
      toast.error("Sem permissão para gerar imagem com IA.");
      return;
    }
    if (!formData.descricao) {
      toast.error("Preencha a descrição do produto primeiro");
      return;
    }

    setGerandoImagem(true);
    try {
      const { url } = await base44.integrations.Core.GenerateImage({
        prompt: `Product photography of ${formData.descricao}, professional lighting, white background, high quality, detailed, 4k`,
      });

      setFormData?.((prev) => ({
        ...prev,
        foto_produto_url: url,
      }));
      toast.success("Imagem gerada pela IA!");
    } catch (error) {
      toast.error(error?.message || "Erro ao gerar imagem");
    } finally {
      setGerandoImagem(false);
    }
  };

  return {
    iaSugestao,
    setIaSugestao,
    processandoIA,
    sugestoesIA,
    setSugestoesIA,
    gerandoDescricaoSEO,
    gerandoImagem,
    analisarDescricaoIA,
    aplicarSugestaoIA,
    gerarDescricaoSEO,
    gerarImagemIA,
  };
}
