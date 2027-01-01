import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import crypto from 'node:crypto';

const report='src/components/relatorios/AgendamentoRelatorios.jsx';
const backup='src/components/sistema/ConfiguracaoBackup.jsx';
const monitor='src/components/sistema/ConfiguracaoMonitoramento.jsx';
const preferences='src/pages/ConfiguracoesUsuario.jsx';
// Exact interface changes reviewed against 79e5a061.
const reviewedPresentation = new Map([
  [report, [
    [
      "        });\n        throw new Error('Selecione grupo/empresa e confirme permissão para salvar agendamentos.');\n      }",
      "        });\n        throw new Error('Selecione grupo/empresa e confirme permissao para salvar agendamentos.');\n      }",
    ],
    [
      "        });\n        throw new Error('Salvamento do agendamento cancelado pelo usuário.');\n      }",
      "        });\n        throw new Error('Salvamento do agendamento cancelado pelo usuario.');\n      }",
    ],
    [
      "    onError: (error) => {\n      toast({ title: 'Agendamento não salvo', description: error?.message || 'Verifique contexto e permissões.', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: 'Agendamento nao salvo', description: error?.message || 'Verifique contexto e permissoes.', variant: 'destructive' });\n    }",
    ],
    [
      "            <AlertDescription>\n              Selecione grupo ou empresa e confirme permissão para visualizar agendamentos de relatórios.\n            </AlertDescription>",
      "            <AlertDescription>\n              Selecione grupo ou empresa e confirme permissao para visualizar agendamentos de relatorios.\n            </AlertDescription>",
    ],
    [
      "            data-context-required=\"group-or-company\"\n            aria-label=\"Ativar Envio Automático\" />\n        </div>",
      "            data-context-required=\"group-or-company\"\n          />\n        </div>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"agendamentorelatori-relatorio\">Relatório</Label>\n                <Select",
      "              <div>\n                <Label>Relatório</Label>\n                <Select",
    ],
    [
      "                >\n                  <SelectTrigger id=\"agendamentorelatori-relatorio\"><SelectValue /></SelectTrigger>\n                  <SelectContent>\n                    <SelectItem value=\"dre\">DRE Mensal</SelectItem>\n                    <SelectItem value=\"inadimplência\">Inadimplência</SelectItem>\n                    <SelectItem value=\"fluxo_caixa\">Fluxo de Caixa</SelectItem>",
      "                >\n                  <SelectTrigger><SelectValue /></SelectTrigger>\n                  <SelectContent>\n                    <SelectItem value=\"dre\">DRE Mensal</SelectItem>\n                    <SelectItem value=\"inadimplencia\">Inadimplência</SelectItem>\n                    <SelectItem value=\"fluxo_caixa\">Fluxo de Caixa</SelectItem>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"agendamentorelatori-frequencia\">Frequência</Label>\n                <Select",
      "              <div>\n                <Label>Frequência</Label>\n                <Select",
    ],
    [
      "                >\n                  <SelectTrigger id=\"agendamentorelatori-frequencia\"><SelectValue /></SelectTrigger>\n                  <SelectContent>",
      "                >\n                  <SelectTrigger><SelectValue /></SelectTrigger>\n                  <SelectContent>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"agendamento-horario-envio\">Horário de Envio</Label>\n                <Input\n                  id=\"agendamento-horario-envio\"\n                  type=\"time\"",
      "              <div>\n                <Label>Horário de Envio</Label>\n                <Input\n                  type=\"time\"",
    ],
    [
      "                  onChange={(e) => setAgendamento({...agendamento, horario: e.target.value})}\n                  aria-label=\"Horário de Envio\"\n                />",
      "                  onChange={(e) => setAgendamento({...agendamento, horario: e.target.value})}\n                />",
    ],
    [
      "                onCheckedChange={(v) => setAgendamento({...agendamento, incluir_graficos: v})}\n                aria-label=\"Incluir Gráficos\" />\n            </div>",
      "                onCheckedChange={(v) => setAgendamento({...agendamento, incluir_graficos: v})}\n              />\n            </div>",
    ],
  ]],
  [backup, [
    [
      "    if (!podeEditarBackup) {\n      toast.error('Sem permissão para editar configurações de backup.');\n      return;",
      "    if (!podeEditarBackup) {\n      toast.error('Sem permissao para editar configuracoes de backup.');\n      return;",
    ],
    [
      "    if (!podeExecutarBackup) {\n      toast.error('Sem permissão para executar backup manual.');\n      return;",
      "    if (!podeExecutarBackup) {\n      toast.error('Sem permissao para executar backup manual.');\n      return;",
    ],
    [
      "      <Tabs defaultValue=\"geral\" className=\"w-full\">\n        <TabsList className=\"grid w-full grid-cols-4\" aria-label=\"Abas de configuração de backup\">\n          <TabsTrigger value=\"geral\" data-action=\"Backup.tab.geral\">",
      "      <Tabs defaultValue=\"geral\" className=\"w-full\">\n        <TabsList className=\"grid w-full grid-cols-4\">\n          <TabsTrigger value=\"geral\" data-action=\"Backup.tab.geral\">",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, ativo: checked})}\n                  aria-label=\"Backup Automático\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, ativo: checked})}\n                />\n              </div>",
    ],
    [
      "                    <Label className=\"text-base\">{campo.replace(/_/g, ' ')}</Label>\n                    <p className=\"text-sm text-slate-600\">Obrigatório para virada de produção</p>\n                  </div>",
      "                    <Label className=\"text-base\">{campo.replace(/_/g, ' ')}</Label>\n                    <p className=\"text-sm text-slate-600\">Obrigatorio para virada de producao</p>\n                  </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({ ...formData, [campo]: checked })}\n                    aria-label=\"Obrigatório para virada de produção\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({ ...formData, [campo]: checked })}\n                  />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaoback-frequencia\">Frequência</Label>\n                  <Select",
      "                <div>\n                  <Label>Frequência</Label>\n                  <Select",
    ],
    [
      "                  >\n                    <SelectTrigger data-action=\"Backup.frequencia\" id=\"configuracaoback-frequencia\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger data-action=\"Backup.frequencia\">\n                      <SelectValue />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaobackup-horario-de-execucao\">Horário de Execução</Label>\n                  <Input id=\"configuracaobackup-horario-de-execucao\"\n                    type=\"time\"",
      "                <div>\n                  <Label>Horário de Execução</Label>\n                  <Input\n                    type=\"time\"",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"configuracaoback-dia-da-semana\">Dia da Semana</Label>\n                    <Select",
      "                  <div>\n                    <Label>Dia da Semana</Label>\n                    <Select",
    ],
    [
      "                    >\n                      <SelectTrigger data-action=\"Backup.diaSemana\" id=\"configuracaoback-dia-da-semana\">\n                        <SelectValue />",
      "                    >\n                      <SelectTrigger data-action=\"Backup.diaSemana\">\n                        <SelectValue />",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"configuracaobackup-dia-do-mes\">Dia do Mês</Label>\n                    <Input id=\"configuracaobackup-dia-do-mes\"\n                      type=\"number\" inputMode=\"numeric\"\n                      min=\"1\"",
      "                  <div>\n                    <Label>Dia do Mês</Label>\n                    <Input\n                      type=\"number\"\n                      min=\"1\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaoback-tipo-de-backup\">Tipo de Backup</Label>\n                  <Select",
      "                <div>\n                  <Label>Tipo de Backup</Label>\n                  <Select",
    ],
    [
      "                  >\n                    <SelectTrigger data-action=\"Backup.tipoBackupPadrao\" id=\"configuracaoback-tipo-de-backup\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger data-action=\"Backup.tipoBackupPadrao\">\n                      <SelectValue />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaobackup-retencao-dias\">Retenção (dias)</Label>\n                  <Input id=\"configuracaobackup-retencao-dias\"\n                    type=\"number\" inputMode=\"numeric\"\n                    min=\"7\"",
      "                <div>\n                  <Label>Retenção (dias)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"7\"",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, incluir_anexos: checked})}\n                    aria-label=\"Incluir Anexos\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, incluir_anexos: checked})}\n                  />\n                </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, incluir_logs: checked})}\n                    aria-label=\"Incluir Logs de Auditoria\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, incluir_logs: checked})}\n                  />\n                </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, validar_integridade: checked})}\n                    aria-label=\"Validar Integridade\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, validar_integridade: checked})}\n                  />\n                </div>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"configuracaoback-provedor\">Provedor</Label>\n                <Select",
      "              <div>\n                <Label>Provedor</Label>\n                <Select",
    ],
    [
      "                >\n                  <SelectTrigger data-action=\"Backup.providerStorage\" id=\"configuracaoback-provedor\">\n                    <SelectValue />",
      "                >\n                  <SelectTrigger data-action=\"Backup.providerStorage\">\n                    <SelectValue />",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"configuracaobackup-bucket-name\" className=\"text-xs\">Bucket Name</Label>\n                      <Input id=\"configuracaobackup-bucket-name\"\n                        placeholder=\"my-backups\"",
      "                    <div>\n                      <Label className=\"text-xs\">Bucket Name</Label>\n                      <Input\n                        placeholder=\"my-backups\"",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"configuracaobackup-region\" className=\"text-xs\">Region</Label>\n                      <Input id=\"configuracaobackup-region\"\n                        placeholder=\"us-east-1\"",
      "                    <div>\n                      <Label className=\"text-xs\">Region</Label>\n                      <Input\n                        placeholder=\"us-east-1\"",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"configuracaobackup-access-key-id\" className=\"text-xs\">Access Key ID</Label>\n                      <Input id=\"configuracaobackup-access-key-id\"\n                        type=\"password\" autoComplete=\"off\"\n                        placeholder=\"AKIA…\"\n                        value={formData.aws_s3_config?.access_key_id || ''}",
      "                    <div>\n                      <Label className=\"text-xs\">Access Key ID</Label>\n                      <Input\n                        type=\"password\"\n                        placeholder=\"AKIA...\"\n                        value={formData.aws_s3_config?.access_key_id || ''}",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"configuracaobackup-secret-access-key\" className=\"text-xs\">Secret Access Key</Label>\n                      <Input id=\"configuracaobackup-secret-access-key\"\n                        type=\"password\" autoComplete=\"off\"\n                        placeholder=\"***\"",
      "                    <div>\n                      <Label className=\"text-xs\">Secret Access Key</Label>\n                      <Input\n                        type=\"password\"\n                        placeholder=\"***\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, replicacao_geografica: checked})}\n                  aria-label=\"Replicação Geográfica\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, replicacao_geografica: checked})}\n                />\n              </div>",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, criptografia_ativa: checked})}\n                  aria-label=\"Criptografia\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, criptografia_ativa: checked})}\n                />\n              </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, compressao_ativa: checked})}\n                    aria-label=\"Compressão\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, compressao_ativa: checked})}\n                  />\n                </div>",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"configuracaoback-algoritmo\" className=\"text-xs\">Algoritmo</Label>\n                      <Select",
      "                    <div>\n                      <Label className=\"text-xs\">Algoritmo</Label>\n                      <Select",
    ],
    [
      "                      >\n                        <SelectTrigger className=\"text-sm\" data-action=\"Backup.algoritmoCompressao\" id=\"configuracaoback-algoritmo\">\n                          <SelectValue />",
      "                      >\n                        <SelectTrigger className=\"text-sm\" data-action=\"Backup.algoritmoCompressao\">\n                          <SelectValue />",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"configuracaobackup-nivel-1-9\" className=\"text-xs\">Nível (1-9)</Label>\n                      <Input id=\"configuracaobackup-nivel-1-9\"\n                        type=\"number\" inputMode=\"numeric\"\n                        min=\"1\"",
      "                    <div>\n                      <Label className=\"text-xs\">Nível (1-9)</Label>\n                      <Input\n                        type=\"number\"\n                        min=\"1\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, notificar_email: checked})}\n                  aria-label=\"Notificar por E-mail\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, notificar_email: checked})}\n                />\n              </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaobackup-e-mails-para-notificacao\">E-mails para Notificação</Label>\n                  <Input id=\"configuracaobackup-e-mails-para-notificacao\"\n                    placeholder=\"admin@empresa.com, ti@empresa.com\"",
      "                <div>\n                  <Label>E-mails para Notificação</Label>\n                  <Input\n                    placeholder=\"admin@empresa.com, ti@empresa.com\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, notificar_apenas_erro: checked})}\n                  aria-label=\"Notificar Apenas Erros\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, notificar_apenas_erro: checked})}\n                />\n              </div>",
    ],
  ]],
  [monitor, [
    [
      "    if (!podeEditarMonitoramento) {\n      toast.error('Sem permissão para editar configurações de monitoramento.');\n      return;",
      "    if (!podeEditarMonitoramento) {\n      toast.error('Sem permissao para editar configuracoes de monitoramento.');\n      return;",
    ],
    [
      "      <Tabs defaultValue=\"geral\" className=\"w-full\">\n        <TabsList className=\"grid w-full grid-cols-4\" aria-label=\"Abas de configuração de monitoramento\">\n          <TabsTrigger value=\"geral\" data-action=\"Monitoramento.tab.geral\">",
      "      <Tabs defaultValue=\"geral\" className=\"w-full\">\n        <TabsList className=\"grid w-full grid-cols-4\">\n          <TabsTrigger value=\"geral\" data-action=\"Monitoramento.tab.geral\">",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, ativo: checked})}\n                  aria-label=\"Monitoramento Ativo\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, ativo: checked})}\n                />\n              </div>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"configuracaomoni-nivel-de-monitoramento\">Nível de Monitoramento</Label>\n                <Select",
      "              <div>\n                <Label>Nível de Monitoramento</Label>\n                <Select",
    ],
    [
      "                >\n                  <SelectTrigger data-action=\"Monitoramento.nivel\" id=\"configuracaomoni-nivel-de-monitoramento\">\n                    <SelectValue />",
      "                >\n                  <SelectTrigger data-action=\"Monitoramento.nivel\">\n                    <SelectValue />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-intervalo-de-coleta-segundos\">Intervalo de Coleta (segundos)</Label>\n                  <Input id=\"configuracaomonito-intervalo-de-coleta-segundos\"\n                    type=\"number\" inputMode=\"numeric\"\n                    min=\"10\"",
      "                <div>\n                  <Label>Intervalo de Coleta (segundos)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"10\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-retencao-de-logs-dias\">Retenção de Logs (dias)</Label>\n                  <Input id=\"configuracaomonito-retencao-de-logs-dias\"\n                    type=\"number\" inputMode=\"numeric\"\n                    min=\"7\"",
      "                <div>\n                  <Label>Retenção de Logs (dias)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"7\"",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_queries: checked})}\n                    aria-label=\"Monitorar Queries\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_queries: checked})}\n                  />\n                </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_apis: checked})}\n                    aria-label=\"Monitorar APIs\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_apis: checked})}\n                  />\n                </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_integracao: checked})}\n                    aria-label=\"Monitorar Integrações\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_integracao: checked})}\n                  />\n                </div>",
    ],
    [
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_exports: checked})}\n                    aria-label=\"Monitorar Exportações\" />\n                </div>",
      "                    onCheckedChange={(checked) => setFormData({...formData, monitorar_exports: checked})}\n                  />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-query-lenta-ms\" className=\"text-xs\">Query Lenta (ms)</Label>\n                  <Input id=\"configuracaomonito-query-lenta-ms\"\n                    type=\"number\" inputMode=\"numeric\"\n                    value={formData.thresholds?.query_lenta_ms || 1000}",
      "                <div>\n                  <Label className=\"text-xs\">Query Lenta (ms)</Label>\n                  <Input\n                    type=\"number\"\n                    value={formData.thresholds?.query_lenta_ms || 1000}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-api-lenta-ms\" className=\"text-xs\">API Lenta (ms)</Label>\n                  <Input id=\"configuracaomonito-api-lenta-ms\"\n                    type=\"number\" inputMode=\"numeric\"\n                    value={formData.thresholds?.api_lenta_ms || 2000}",
      "                <div>\n                  <Label className=\"text-xs\">API Lenta (ms)</Label>\n                  <Input\n                    type=\"number\"\n                    value={formData.thresholds?.api_lenta_ms || 2000}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-page-load-lenta-ms\" className=\"text-xs\">Page Load Lenta (ms)</Label>\n                  <Input id=\"configuracaomonito-page-load-lenta-ms\"\n                    type=\"number\" inputMode=\"numeric\"\n                    value={formData.thresholds?.page_load_lenta_ms || 3000}",
      "                <div>\n                  <Label className=\"text-xs\">Page Load Lenta (ms)</Label>\n                  <Input\n                    type=\"number\"\n                    value={formData.thresholds?.page_load_lenta_ms || 3000}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-export-lento-ms\" className=\"text-xs\">Export Lento (ms)</Label>\n                  <Input id=\"configuracaomonito-export-lento-ms\"\n                    type=\"number\" inputMode=\"numeric\"\n                    value={formData.thresholds?.export_lento_ms || 10000}",
      "                <div>\n                  <Label className=\"text-xs\">Export Lento (ms)</Label>\n                  <Input\n                    type=\"number\"\n                    value={formData.thresholds?.export_lento_ms || 10000}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-cpu-alta\" className=\"text-xs\">CPU Alta (%)</Label>\n                  <Input id=\"configuracaomonito-cpu-alta\"\n                    type=\"number\" inputMode=\"decimal\"\n                    min=\"50\"",
      "                <div>\n                  <Label className=\"text-xs\">CPU Alta (%)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"50\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-memoria-alta\" className=\"text-xs\">Memória Alta (%)</Label>\n                  <Input id=\"configuracaomonito-memoria-alta\"\n                    type=\"number\" inputMode=\"decimal\"\n                    min=\"50\"",
      "                <div>\n                  <Label className=\"text-xs\">Memória Alta (%)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"50\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-taxa-de-erro-maxima\" className=\"text-xs\">Taxa de Erro Máxima (%)</Label>\n                  <Input id=\"configuracaomonito-taxa-de-erro-maxima\"\n                    type=\"number\" inputMode=\"decimal\"\n                    min=\"0\"",
      "                <div>\n                  <Label className=\"text-xs\">Taxa de Erro Máxima (%)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"0\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-disponibilidade-minima\" className=\"text-xs\">Disponibilidade Mínima (%)</Label>\n                  <Input id=\"configuracaomonito-disponibilidade-minima\"\n                    type=\"number\" inputMode=\"decimal\"\n                    min=\"90\"",
      "                <div>\n                  <Label className=\"text-xs\">Disponibilidade Mínima (%)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"90\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, gerar_alertas_automaticos: checked})}\n                  aria-label=\"Gerar Alertas Automáticos\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, gerar_alertas_automaticos: checked})}\n                />\n              </div>",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, notificar_email: checked})}\n                  aria-label=\"Notificar por E-mail\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, notificar_email: checked})}\n                />\n              </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-e-mails-para-notificacao\">E-mails para Notificação</Label>\n                  <Input id=\"configuracaomonito-e-mails-para-notificacao\"\n                    placeholder=\"admin@empresa.com, ti@empresa.com\"",
      "                <div>\n                  <Label>E-mails para Notificação</Label>\n                  <Input\n                    placeholder=\"admin@empresa.com, ti@empresa.com\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, agrupar_alertas_similares: checked})}\n                  aria-label=\"Agrupar Alertas Similares\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, agrupar_alertas_similares: checked})}\n                />\n              </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-janela-de-agrupamento-minutos\">Janela de Agrupamento (minutos)</Label>\n                  <Input id=\"configuracaomonito-janela-de-agrupamento-minutos\"\n                    type=\"number\" inputMode=\"numeric\"\n                    min=\"5\"",
      "                <div>\n                  <Label>Janela de Agrupamento (minutos)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"5\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, alertar_apenas_criticos: checked})}\n                  aria-label=\"Alertar Apenas Críticos\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, alertar_apenas_criticos: checked})}\n                />\n              </div>",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, detectar_anomalias_ia: checked})}\n                  aria-label=\"Detectar Anomalias com IA\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, detectar_anomalias_ia: checked})}\n                />\n              </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-confianca-minima-ia\">Confiança Mínima IA (%)</Label>\n                  <Input id=\"configuracaomonito-confianca-minima-ia\"\n                    type=\"number\" inputMode=\"decimal\"\n                    min=\"50\"",
      "                <div>\n                  <Label>Confiança Mínima IA (%)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"50\"",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, profiling_ativo: checked})}\n                  aria-label=\"Profiling Ativo\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, profiling_ativo: checked})}\n                />\n              </div>",
    ],
    [
      "                  onCheckedChange={(checked) => setFormData({...formData, samplear_requisicoes: checked})}\n                  aria-label=\"Samplear Requisições\" />\n              </div>",
      "                  onCheckedChange={(checked) => setFormData({...formData, samplear_requisicoes: checked})}\n                />\n              </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configuracaomonito-taxa-de-amostragem\">Taxa de Amostragem (%)</Label>\n                  <Input id=\"configuracaomonito-taxa-de-amostragem\"\n                    type=\"number\" inputMode=\"decimal\"\n                    min=\"1\"",
      "                <div>\n                  <Label>Taxa de Amostragem (%)</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"1\"",
    ],
  ]],
  [preferences, [
    [
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"space-y-6\">\n        <TabsList className=\"bg-white border shadow-sm\" aria-label=\"Abas de configurações do usuário\">\n          <TabsTrigger value=\"notificacoes\" className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">",
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"space-y-6\">\n        <TabsList className=\"bg-white border shadow-sm\">\n          <TabsTrigger value=\"notificacoes\" className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">",
    ],
    [
      "                  }\n                  aria-label=\"Ativar ou desativar todas as notificações do sistema\" />\n              </div>",
      "                  }\n                />\n              </div>",
    ],
    [
      "                          }\n                          aria-label=\"Notificações dentro do sistema\" />\n                      </div>",
      "                          }\n                        />\n                      </div>",
    ],
    [
      "                          }\n                          aria-label=\"Receber notificações por e-mail\" />\n                      </div>",
      "                          }\n                        />\n                      </div>",
    ],
    [
      "                            disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                            aria-label=\"Push Desktop\"\n                          />",
      "                            disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                          />",
    ],
    [
      "                              disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                              aria-label={cat.label}\n                            />",
      "                              disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                            />",
    ],
    [
      "                              disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                              aria-label={`Prioridade ${prio.label}`}\n                            />",
      "                              disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                            />",
    ],
    [
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                          aria-label=\"Pausar notificações em horários específicos\" />\n                      </div>",
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                        />\n                      </div>",
    ],
    [
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                          aria-label=\"Receba um resumo das notificações por e-mail\" />\n                      </div>",
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                        />\n                      </div>",
    ],
    [
      "                            >\n                              <SelectTrigger id=\"frequencia\">\n                                <SelectValue />",
      "                            >\n                              <SelectTrigger>\n                                <SelectValue />",
    ],
    [
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                          aria-label=\"Reproduzir som ao receber notificação\" />\n                      </div>",
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                        />\n                      </div>",
    ],
    [
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                          aria-label=\"Mostrar notificações mesmo quando não estiver no sistema\" />\n                      </div>",
      "                          disabled={!preferencesForm.preferencias_notificacoes.notificacoes_ativadas}\n                        />\n                      </div>",
    ],
    [
      "                  >\n                    <SelectTrigger id=\"tema\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger>\n                      <SelectValue />",
    ],
    [
      "                  >\n                    <SelectTrigger id=\"idioma\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger>\n                      <SelectValue />",
    ],
    [
      "                  >\n                    <SelectTrigger id=\"formato_data\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger>\n                      <SelectValue />",
    ],
    [
      "                  >\n                    <SelectTrigger id=\"formato_moeda\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger>\n                      <SelectValue />",
    ],
    [
      "                  >\n                    <SelectTrigger id=\"timezone\">\n                      <SelectValue />",
      "                  >\n                    <SelectTrigger>\n                      <SelectValue />",
    ],
  ]],
]);

// Reviewed account settings consolidation from PRs #1313 and #1315.
const settingsEdits = [
  ["import { toast } from \"sonner\";\nimport ConfigTabSeguranca from \"@/components/configuracoes-usuario/ConfigTabSeguranca\";\n\n", "import { toast } from \"sonner\";\n\n"],
  ["  if (!(\"Notification\" in window)) {\n    toast.error(\"Este navegador não suporta notificações push\");\n    return false;\n", "  if (!(\"Notification\" in window)) {\n    alert(\"Este navegador não suporta notificações push\");\n    return false;\n"],
  ["        <TabsContent value=\"seguranca\">\n          <ConfigTabSeguranca user={user} />\n        </TabsContent>\n", "        <TabsContent value=\"seguranca\">\n          <div className=\"space-y-6\">\n            <Card className=\"border-0 shadow-md\">\n              <CardHeader className=\"border-b bg-slate-50\">\n                <CardTitle>Segurança da Conta</CardTitle>\n              </CardHeader>\n              <CardContent className=\"p-6 space-y-4\">\n                <div className=\"p-4 bg-blue-50 rounded-lg\">\n                  <p className=\"text-sm text-blue-900 font-semibold mb-2\">Informações da Conta</p>\n                  <div className=\"space-y-1 text-sm text-blue-800\">\n                    <p><strong>E-mail:</strong> {user?.email}</p>\n                    <p><strong>Função:</strong> {user?.role === 'admin' ? 'Administrador' : 'Usuário'}</p>\n                    <p><strong>Conta criada em:</strong> {user?.created_date ? new Date(user.created_date).toLocaleDateString('pt-BR') : 'N/A'}</p>\n                  </div>\n                </div>\n\n                <div className=\"pt-4\">\n                  <Button variant=\"outline\" className=\"w-full\" disabled>\n                    <Lock className=\"w-4 h-4 mr-2\" />\n                    Alterar Senha\n                  </Button>\n                  <p className=\"text-xs text-slate-500 mt-2 text-center\">\n                    Entre em contato com o administrador do sistema\n                  </p>\n                </div>\n              </CardContent>\n            </Card>\n\n            <Card className=\"border-0 shadow-md\">\n              <CardHeader className=\"border-b bg-slate-50\">\n                <CardTitle>Sessões Ativas</CardTitle>\n              </CardHeader>\n              <CardContent className=\"p-6\">\n                <div className=\"p-4 border rounded-lg\">\n                  <div className=\"flex items-center justify-between\">\n                    <div>\n                      <p className=\"font-medium text-slate-900\">Sessão Atual</p>\n                      <p className=\"text-sm text-slate-600\">Navegador Web</p>\n                    </div>\n                    <Badge className=\"bg-green-100 text-green-700\">Ativa</Badge>\n                  </div>\n                </div>\n              </CardContent>\n            </Card>\n          </div>\n        </TabsContent>\n"]
];

for(const [file,hash] of [
  [report,'9a82460dfe4943f24497ee134b980934fad2d5f67dedc496ad030edf1d521d0f'],
  [backup,'5df6765b7cdb241db299b5a0069f7a4f3a6c6021f749eefa86472bae71d605bf'],
  [monitor,'5a87ca5d2df7f7023171bf36131c6b0d0241abc94c1dcc1424f5083b4184cf97'],
  // #591: onError toast em updateMe — hash atualizado sem enfraquecer demais pins.
  [preferences,'f4586e4309672ef5419260ca92746778aad2d8a38793173b820bd5dd231aff4b'],
])test(`${file}: full executable runtime unchanged by annotations`,()=>{
  let source = fs.readFileSync(file,'utf8').replace(/\r\n/g, '\n');
  if (file === preferences && source.includes('ConfigTabSeguranca')) {
    for (const [current, previous] of settingsEdits) {
      assert.equal(source.split(current).length, 2, 'Exact account settings change');
      source = source.replace(current, () => previous);
    }
  }

  for (const [current, previous] of reviewedPresentation.get(file) || []) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  const emitted=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),hash);
});
function parse(file){return ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);}
function find(ast,name){
  let result;
  function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(ast)===name){assert.equal(result,undefined);result=node;}ts.forEachChild(node,visit);}
  visit(ast);assert.ok(result);return result;
}
function member(file,name,key){const ast=parse(file),config=find(ast,name).initializer.arguments[0];
  const fn=config.properties.find(p=>p.name?.getText(ast)===key)?.initializer;assert.ok(fn);return {ast,fn};}
function bind(file,name,key,deps){const {ast,fn}=member(file,name,key);return new Function(...Object.keys(deps),`return (${fn.getText(ast)});`)(...Object.values(deps));}
function initial(file,name){
  const ast=parse(file);let result;
  function visit(node){if(ts.isVariableDeclaration(node)&&ts.isArrayBindingPattern(node.name)&&node.name.elements[0]?.getText(ast)===name)result=node.initializer.arguments[0].getText(ast);ts.forEachChild(node,visit);}
  visit(ast);assert.ok(result);return result;
}

test('four actual configuration command parameters retain concrete form types or extensible unknown records',()=>{
  const cases=[
    [report,'salvarMutation','agendamento',"{...agendamento,ativo:'invalid'}"],
    [backup,'salvarMutation','{custom:true,retencao_dias:30}','123'],
    [monitor,'salvarMutation','{custom:true,thresholds:{query_lenta_ms:1000}}','123'],
    [preferences,'updateUserMutation','preferencesForm',"{...preferencesForm,configuracoes_sistema:{}}"],
  ];
  let source=`import {useMutation} from '@tanstack/react-query';\nconst agendamento=${initial(report,'agendamento')};\nconst preferencesForm=${initial(preferences,'preferencesForm')};\n`;
  for(const [i,[file,name,good]] of cases.entries()){
    const {ast,fn}=member(file,name,'mutationFn');assert.equal(fn.parameters.length,1);
    source+=`const c${i}=useMutation({mutationFn:async (${fn.parameters[0].getFullText(ast)})=>{}});\nc${i}.mutate(${good});\n`;
  }
  const firstNegative=source.split('\n').length-1;
  for(const [i,[,,,bad]] of cases.entries())source+=`c${i}.mutate(${bad});\n`;
  const filename=path.resolve('tests/synthetic-configuration-command.js');
  const options={allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true};
  const host=ts.createCompilerHost(options),read=host.readFile;
  host.readFile=file=>path.resolve(file)===filename?source:read(file);
  const errors=ts.createProgram([filename],options,host).getSemanticDiagnostics().filter(e=>e.file&&path.resolve(e.file.fileName)===filename);
  assert.equal(errors.length,4,JSON.stringify(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n'))));
  assert.deepEqual(errors.map(e=>e.file.getLineAndCharacterOfPosition(e.start).line),cases.map((_,i)=>firstNegative+i));
  assert.ok(errors.every(e=>[2322,2345,2739].includes(e.code)));
});

function reportDeps(overrides={}){
  const calls=[],audits=[];
  const deps={contextoValido:true,canEditAgendamento:true,user:{id:'synthetic-user'},
    empresaSelecionadaId:'synthetic-a',groupId:'synthetic-group',
    base44:{entities:{AuditLog:{create:async p=>audits.push(p)}}},
    sanitizeEmails:value=>String(value||'').replace(/[<>]/g,'').split(',').map(v=>v.trim()).filter(Boolean).join(', '),
    window:{confirm:()=>true},filterInContext:async()=>[],
    createInContext:async(...args)=>{calls.push(['create',...args]);return {id:'synthetic-config'};},
    updateInContext:async(...args)=>{calls.push(['update',...args]);return {id:'synthetic-config'};},...overrides};
  return {deps,calls,audits};
}
const reportData=()=>new Function(`return (${initial(report,'agendamento')});`)();
test('report command preserves context/RBAC denial, recipient requirement and explicit confirmation',async()=>{
  for(const scenario of [
    {override:{contextoValido:false},data:reportData(),audit:true},
    {override:{canEditAgendamento:false},data:reportData(),audit:true},
    {override:{},data:{...reportData(),ativo:true},audit:false},
    {override:{window:{confirm:()=>false}},data:reportData(),audit:true},
  ]){
    const {deps,calls,audits}=reportDeps(scenario.override);
    await assert.rejects(bind(report,'salvarMutation','mutationFn',deps)(scenario.data));
    assert.equal(calls.length,0);assert.equal(audits.length,scenario.audit?1:0);
  }
});

test('report command preserves create/update choice, scoped payload and post-write audit',async()=>{
  for(const existing of [false,true]){
    const {deps,calls,audits}=reportDeps({filterInContext:async()=>existing?[{id:'synthetic-old'}]:[]});
    const data={...reportData(),ativo:true,destinatarios:' a@example.invalid, b@example.invalid '};
    assert.deepEqual(await bind(report,'salvarMutation','mutationFn',deps)(data),{id:'synthetic-config'});
    assert.equal(calls.length,1);assert.equal(calls[0][0],existing?'update':'create');
    const stamped=calls[0].at(-1);assert.equal(stamped.empresa_id,'synthetic-a');assert.equal(stamped.group_id,'synthetic-group');
    assert.equal(stamped.configuracoes_sistema.destinatarios,'a@example.invalid, b@example.invalid');
    assert.equal(audits.length,1);assert.equal(audits[0].sucesso,true);
  }
});

test('report query and audit failures propagate instead of being reported as success',async()=>{
  const query=reportDeps({filterInContext:async()=>{throw new Error('synthetic query');}});
  await assert.rejects(bind(report,'salvarMutation','mutationFn',query.deps)(reportData()),/synthetic query/);assert.equal(query.calls.length,0);
  const audit=reportDeps({base44:{entities:{AuditLog:{create:async()=>{throw new Error('synthetic audit');}}}}});
  await assert.rejects(bind(report,'salvarMutation','mutationFn',audit.deps)(reportData()),/synthetic audit/);
  assert.equal(audit.calls.length,1); // Existing UI command is not a database transaction.
});

test('backup command keeps mandatory group guard before authentication or writes',async()=>{
  let calls=0;
  const run=bind(backup,'salvarMutation','mutationFn',{grupoAtivoId:null,base44:{auth:{me:async()=>calls++}}});
  await assert.rejects(run({ativo:false}),/Selecione o grupo/);assert.equal(calls,0);
});

test('monitor configuration preserves context stamping and create/update branches',async()=>{
  for(const existing of [false,true]){
    const calls=[];const write=async(...args)=>{calls.push(args);return {id:'synthetic-monitor'};};
    const run=bind(monitor,'salvarMutation','mutationFn',{
      empresaAtivaId:'synthetic-a',grupoAtivoId:'synthetic-group',config:existing?{id:'synthetic-old'}:null,
      createInContext:write,updateInContext:write,base44:{auth:{me:async()=>({id:'synthetic-user'})}},
    });
    const data={ativo:false,thresholds:{query_lenta_ms:123}};
    assert.deepEqual(await run(data),{id:'synthetic-monitor'});
    assert.equal(calls.length,2);assert.equal(calls[0][0],'ConfiguracaoMonitoramento');
    assert.deepEqual(calls[0].at(-1),{...data,empresa_id:'synthetic-a',group_id:'synthetic-group'});
    assert.equal(calls[1][0],'AuditLog');assert.equal(calls[1].at(-1).usuario_id,'synthetic-user');
  }
});

test('preferences command forwards the existing nested payload and propagates authentication failure',async()=>{
  const data=new Function(`return (${initial(preferences,'preferencesForm')});`)(),calls=[];
  const run=bind(preferences,'updateUserMutation','mutationFn',{base44:{auth:{updateMe:async p=>{calls.push(p);return {id:'synthetic-user'};}}}});
  assert.deepEqual(await run(data),{id:'synthetic-user'});assert.equal(calls[0],data);
  const denied=bind(preferences,'updateUserMutation','mutationFn',{base44:{auth:{updateMe:async()=>{throw new Error('synthetic authentication denial');}}}});
  await assert.rejects(denied(data),/synthetic authentication denial/);
});
