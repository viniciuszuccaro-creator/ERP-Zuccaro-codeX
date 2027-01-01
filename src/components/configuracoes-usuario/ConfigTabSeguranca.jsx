import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

export default function ConfigTabSeguranca({ user }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const podeAlterarSenha = Boolean(user?.id && typeof base44.auth?.changePassword === "function");

  const fecharDialogo = () => {
    setSenhaAtual("");
    setNovaSenha("");
    setConfirmacao("");
    setDialogOpen(false);
  };

  const handleAlterarSenha = async (e) => {
    e.preventDefault();
    if (!podeAlterarSenha || salvando) return;
    if (!senhaAtual) {
      toast.error("Informe a senha atual.");
      return;
    }
    if (novaSenha.length < 8) {
      toast.error("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (novaSenha !== confirmacao) {
      toast.error("A confirmação da senha não confere.");
      return;
    }
    setSalvando(true);
    try {
      await base44.auth.changePassword({
        userId: user.id,
        currentPassword: senhaAtual,
        newPassword: novaSenha,
      });
      toast.success("Senha atualizada com sucesso.");
      fecharDialogo();
    } catch {
      toast.error("Não foi possível alterar a senha. Confira a senha atual e tente novamente.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-md">
        <CardHeader className="border-b bg-slate-50"><CardTitle>Segurança da Conta</CardTitle></CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-900 font-semibold mb-2">Informações da Conta</p>
            <div className="space-y-1 text-sm text-blue-800">
              <p><strong>E-mail:</strong> {user?.email}</p>
              <p><strong>Função:</strong> {user?.role === 'admin' ? 'Administrador' : 'Usuário'}</p>
              <p><strong>Conta criada em:</strong> {user?.created_date ? new Date(user.created_date).toLocaleDateString('pt-BR') : 'N/A'}</p>
            </div>
          </div>
          <div className="pt-4">
            {podeAlterarSenha ? (
              <Button type="button" variant="outline" className="w-full" onClick={() => setDialogOpen(true)}>
                <Lock className="w-4 h-4 mr-2" />Alterar Senha
              </Button>
            ) : (
              <p className="text-sm text-slate-600">Solicite a redefinição de senha ao administrador.</p>
            )}
          </div>
        </CardContent>
      </Card>
      <Card className="border-0 shadow-md">
        <CardHeader className="border-b bg-slate-50"><CardTitle>Sessões Ativas</CardTitle></CardHeader>
        <CardContent className="p-6">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between">
              <div><p className="font-medium text-slate-900">Sessão Atual</p><p className="text-sm text-slate-600">Navegador Web</p></div>
              <Badge className="bg-green-100 text-green-700">Ativa</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
      {podeAlterarSenha && <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open && !salvando) fecharDialogo(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar Senha</DialogTitle>
            <DialogDescription>Informe sua senha atual e defina uma nova senha com no mínimo 8 caracteres.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAlterarSenha} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="senha-atual">Senha atual</Label>
              <Input id="senha-atual" type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} required autoComplete="current-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nova-senha">Nova senha</Label>
              <Input id="nova-senha" type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} required minLength={8} autoComplete="new-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmar-senha">Confirmar nova senha</Label>
              <Input id="confirmar-senha" type="password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} required minLength={8} autoComplete="new-password" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={fecharDialogo} disabled={salvando}>Cancelar</Button>
              <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar Senha"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>}
    </div>
  );
}
