import assert from 'node:assert/strict';

// Exact message and accessibility changes reviewed against 79e5a061.
const reviewedPresentation = [
    [
      "    if (!podeSalvar) {\n      toast.error(dadosIniciais?.id ? \"Seu perfil não permite editar empresas.\" : \"Seu perfil não permite criar empresas.\");\n      return;",
      "    if (!podeSalvar) {\n      toast.error(dadosIniciais?.id ? \"Seu perfil nao permite editar empresas.\" : \"Seu perfil nao permite criar empresas.\");\n      return;",
    ],
    [
      "    if (dadosIniciais?.id && payload.id !== dadosIniciais.id) {\n      toast.error(\"ID da empresa não pode ser alterado.\");\n      return;",
      "    if (dadosIniciais?.id && payload.id !== dadosIniciais.id) {\n      toast.error(\"ID da empresa nao pode ser alterado.\");\n      return;",
    ],
    [
      "    if (!payload.razao_social || !payload.cnpj) {\n      toast.error(\"Razão Social e CNPJ são obrigatórios.\");\n      return;",
      "    if (!payload.razao_social || !payload.cnpj) {\n      toast.error(\"Razao Social e CNPJ sao obrigatorios.\");\n      return;",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-razao-social\">Razao Social *</Label>\n          <Input id=\"empresa-razao-social\" value={formData.razao_social} onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-razao-social-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Razao Social *</Label>\n          <Input value={formData.razao_social} onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-razao-social-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-nome-fantasia\">Nome Fantasia</Label>\n          <Input id=\"empresa-nome-fantasia\" value={formData.nome_fantasia} onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-nome-fantasia-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Nome Fantasia</Label>\n          <Input value={formData.nome_fantasia} onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-nome-fantasia-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-cnpj\">CNPJ *</Label>\n          <Input id=\"empresa-cnpj\" value={formData.cnpj} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0000-00…\" disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-cnpj-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>CNPJ *</Label>\n          <Input value={formData.cnpj} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0000-00\" disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-cnpj-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-inscricao-estadual\">Inscricao Estadual</Label>\n          <Input id=\"empresa-inscricao-estadual\" value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarFiscal || saveBlocked || !supportsIE} data-permission={fiscalPermission} data-action=\"editar-inscricao-estadual-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarFiscal || saveBlocked || !supportsIE} data-permission={fiscalPermission} data-action=\"editar-inscricao-estadual-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"empresa-regime-tributario\">Regime Tributario</Label>\n        <Select value={formData.regime_tributario} onValueChange={(v) => setFormData({ ...formData, regime_tributario: v })} disabled={!podeEditarFiscal || saveBlocked || !supportsRegime}>\n          <SelectTrigger data-permission={fiscalPermission} data-action=\"selecionar-regime-tributario-empresa\" data-sensitive id=\"empresa-regime-tributario\">\n            <SelectValue />",
      "      <div>\n        <Label>Regime Tributario</Label>\n        <Select value={formData.regime_tributario} onValueChange={(v) => setFormData({ ...formData, regime_tributario: v })} disabled={!podeEditarFiscal || saveBlocked || !supportsRegime}>\n          <SelectTrigger data-permission={fiscalPermission} data-action=\"selecionar-regime-tributario-empresa\" data-sensitive>\n            <SelectValue />",
    ],
    [
      "          {!vault.scopeMatches && <p role=\"status\" className=\"text-xs text-amber-800\">Contexto da empresa indisponivel para o certificado.</p>}\n          {vault.scopeMatches && !vault.allowed && <p role=\"status\" className=\"text-xs text-amber-800\">Sem permissão para certificados.</p>}\n          {vault.scopeMatches && vault.allowed && vault.certificateQuery.isError && <p role=\"alert\" className=\"text-xs text-red-700\">Cofre A1 indisponivel. Nenhum envio confirmado.</p>}",
      "          {!vault.scopeMatches && <p role=\"status\" className=\"text-xs text-amber-800\">Contexto da empresa indisponivel para o certificado.</p>}\n          {vault.scopeMatches && !vault.allowed && <p role=\"status\" className=\"text-xs text-amber-800\">Sem permissao para certificados.</p>}\n          {vault.scopeMatches && vault.allowed && vault.certificateQuery.isError && <p role=\"alert\" className=\"text-xs text-red-700\">Cofre A1 indisponivel. Nenhum envio confirmado.</p>}",
    ],
    [
      "          <div>\n            <Label htmlFor=\"empresa-data-de-validade\">Data de Validade</Label>\n            <Input id=\"empresa-data-de-validade\" type=\"date\" value={formData.certificado_digital?.data_validade || \"\"} onChange={(e) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, data_validade: e.target.value } })} disabled={!podeEditarCertificado || saveBlocked} data-permission={permissaoCertificado} data-action=\"editar-validade-certificado\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Data de Validade</Label>\n            <Input type=\"date\" value={formData.certificado_digital?.data_validade || \"\"} onChange={(e) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, data_validade: e.target.value } })} disabled={!podeEditarCertificado || saveBlocked} data-permission={permissaoCertificado} data-action=\"editar-validade-certificado\" data-sensitive />\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"empresa-tipo\">Tipo</Label>\n            <Select value={formData.certificado_digital?.tipo || \"A1\"} onValueChange={(v) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, tipo: v } })} disabled={!podeEditarCertificado || saveBlocked}>\n              <SelectTrigger data-permission={permissaoCertificado} data-action=\"selecionar-tipo-certificado\" data-sensitive id=\"empresa-tipo\">\n                <SelectValue />",
      "          <div>\n            <Label>Tipo</Label>\n            <Select value={formData.certificado_digital?.tipo || \"A1\"} onValueChange={(v) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, tipo: v } })} disabled={!podeEditarCertificado || saveBlocked}>\n              <SelectTrigger data-permission={permissaoCertificado} data-action=\"selecionar-tipo-certificado\" data-sensitive>\n                <SelectValue />",
    ],
  ];

export function empresaFormPresentationRemainder(source) {
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  for (const [current, previous] of reviewedPresentation) {
    const hunk = current.replaceAll('\n', newline);
    assert.equal(source.split(hunk).length, 2, current);
    source = source.replace(hunk, () => previous.replaceAll('\n', newline));
  }
  return source;
}
