import { prepararPerfilClonado } from './central-perfis-acesso/perfilImportacao.js';
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Copy, CheckCircle } from "lucide-react";

export default function ClonarPerfilModal({ open, onOpenChange, perfilOriginal, onClonar, disabled = false }) {
  const [nome, setNome] = useState(perfilOriginal?.nome_perfil ? `${perfilOriginal.nome_perfil} (Cópia)` : "");
  const [descricao, setDescricao] = useState(perfilOriginal?.descricao || "");

  useEffect(() => {
    setNome(perfilOriginal?.nome_perfil ? `${perfilOriginal.nome_perfil} (Copia)` : "");
    setDescricao(perfilOriginal?.descricao || "");
  }, [perfilOriginal]);

  const envioPendente = useRef(false);
  const revisaoClonagem = useRef(0);
  const [clonando, setClonando] = useState(false);
  useLayoutEffect(() => () => { revisaoClonagem.current += 1; }, [open, disabled, perfilOriginal]);

  const handleClonar = async () => {
    if (!open || disabled || envioPendente.current || !onClonar) return;

    const revisao = revisaoClonagem.current;
    envioPendente.current = true;
    setClonando(true);
    try {
      const novoPerfil = prepararPerfilClonado(perfilOriginal, nome, descricao);
      const confirmado = await onClonar(novoPerfil);
      if (confirmado === true && revisao === revisaoClonagem.current) onOpenChange(false);
    } catch (error) {
      if (revisao === revisaoClonagem.current) toast.error(error.message);
    } finally {
      envioPendente.current = false;
      setClonando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Copy className="w-5 h-5 text-blue-600" />
            Clonar Perfil de Acesso
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="clonarperfil-nome-do-novo-perfil">Nome do Novo Perfil *</Label>
            <Input id="clonarperfil-nome-do-novo-perfil"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Vendedor Pleno"
              className="mt-1"
              data-action="RBAC.Perfil.clonar.nome"
              disabled={disabled}
            />
          </div>

          <div>
            <Label htmlFor="clonarperfil-descricao">Descrição</Label>
            <Textarea id="clonarperfil-descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descrição do perfil clonado"
              className="mt-1"
              rows={3}
              data-action="RBAC.Perfil.clonar.descricao"
              disabled={disabled}
            />
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Perfil Original:</strong> {perfilOriginal?.nome_perfil}
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Todas as permissões serão copiadas para o novo perfil
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)} data-action="RBAC.Perfil.clonar.cancelar">
            Cancelar
          </Button>
          <Button onClick={handleClonar} disabled={disabled || clonando || !nome.trim()} aria-busy={clonando || undefined} className="bg-blue-600 hover:bg-blue-700" data-action="RBAC.Perfil.clonar.confirmar">
            <CheckCircle className="w-4 h-4 mr-2" />
            {clonando ? "Clonando…" : "Clonar Perfil"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
