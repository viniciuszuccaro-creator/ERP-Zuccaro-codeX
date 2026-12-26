import { AppError } from '../api/errors.js';
import type { AuditAction, AuditRepository, RequestContext } from '../audit/types.js';
import { sanitizeAuditSnapshot } from '../audit/sanitizeAuditSnapshot.js';
import type { DbQueryExecutor } from '../db/client.js';
import type { RbacGuard } from '../db/rbacGuard.js';
import type { TenantGuard } from '../db/tenantGuard.js';
import type { CondicaoPagamentoRepository, CondicaoPagamentoScope } from '../repositories/inMemoryCondicaoPagamentoRepository.js';
import { condicaoPagamentoAuditSnapshot, condicaoPagamentoCreateSchema, condicaoPagamentoEmpresaAuditSnapshot, condicaoPagamentoParcelasSchema, condicaoPagamentoUpdateSchema, publicCondicaoPagamento, type CondicaoPagamento } from '../repositories/condicaoPagamentoTypes.js';

export class CondicaoPagamentoService {
  constructor(private readonly repo: CondicaoPagamentoRepository, private readonly audit: AuditRepository, private readonly tenantGuard: TenantGuard, private readonly rbac: RbacGuard) {}
  async list(ctx:RequestContext, options:{ativo?:boolean;ehPadrao?:boolean;search?:string;limit?:number;offset?:number}={}) { await this.prepare(ctx,'visualizar'); const limit=Math.min(200,Math.max(1,Math.trunc(options.limit??50))),offset=Math.max(0,Math.trunc(options.offset??0)); const page=await this.repo.listPage({groupId:ctx.groupId,empresaId:ctx.empresaId,ativo:options.ativo??true,ehPadrao:options.ehPadrao,search:options.search,limit,offset}); return {data:page.rows.map((r)=>publicCondicaoPagamento(r,ctx.empresaId)),meta:{limit,offset,total:page.total,hasMore:offset+page.rows.length<page.total}}; }
  async get(ctx:RequestContext,id:string) { await this.prepare(ctx,'visualizar',id); const row=await this.active(ctx,id); return publicCondicaoPagamento(row,ctx.empresaId); }
  async create(ctx:RequestContext,payload:unknown) { await this.prepare(ctx,'criar'); const parsed=condicaoPagamentoCreateSchema.safeParse(payload); if(!parsed.success) this.invalid(parsed.error.flatten()); const row=await this.repo.withTransaction(async(tx)=>{const created=await this.repo.create({groupId:ctx.groupId,empresaId:ctx.empresaId!},parsed.data,ctx.actorId,tx);await this.auditRow(ctx,'create',null,created,tx);return created;});return publicCondicaoPagamento(row,ctx.empresaId); }
  async update(ctx: RequestContext, id: string, payload: unknown) {
    await this.prepare(ctx, 'editar', id);
    const parsed = condicaoPagamentoUpdateSchema.safeParse(payload);
    if (!parsed.success) this.invalid(parsed.error.flatten());
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId! };
    const row = await this.repo.withTransaction(async (tx) => {
      // Read the audit snapshot in a fresh statement after any competing PATCH commits.
      if (tx && !(await this.repo.lockActive(scope, id, tx, 'update'))) this.notFound();
      const before = await this.active(ctx, id, tx);
      const after = await this.repo.update(scope, id, parsed.data, ctx.actorId, tx);
      if (!after) this.notFound();
      await this.auditRow(ctx, 'update', before, after, tx);
      return after;
    });
    return publicCondicaoPagamento(row, ctx.empresaId);
  }
  async replaceParcelas(ctx:RequestContext,id:string,payload:unknown) { await this.prepare(ctx,'gerenciar-parcelas',id); const parsed=condicaoPagamentoParcelasSchema.safeParse(payload);if(!parsed.success)this.invalid(parsed.error.flatten());const row=await this.repo.withTransaction(async(tx)=>{const before=await this.active(ctx,id,tx);const after=await this.repo.replaceParcelas(this.scope(ctx),id,parsed.data,ctx.actorId,tx);if(!after)this.notFound();await this.auditRow(ctx,'update',before,after,tx);return after;});return publicCondicaoPagamento(row,ctx.empresaId); }
  async softDelete(ctx: RequestContext, id: string) {
    await this.prepare(ctx, 'inativar', id);
    const row = await this.repo.withTransaction(async (tx) => {
      // Count references in a fresh statement after any competing link transaction commits.
      if (tx && !(await this.repo.lockActive({ groupId: ctx.groupId, empresaId: ctx.empresaId! }, id, tx, 'inactivate'))) {
        this.notFound();
      }
      const before = await this.active(ctx, id, tx);
      if (await this.repo.hasActivePadrao(ctx.groupId, id, tx) || await this.repo.countActiveClienteEmpresaRefs(ctx.groupId, id, tx)) {
        throw new AppError(409, 'CONDICAO_PAGAMENTO_IN_USE', 'Condition is in use');
      }
      const after = await this.repo.softDelete(this.scope(ctx), id, ctx.actorId, tx);
      if (!after) this.notFound();
      await this.auditRow(ctx, 'inactivate', before, after, tx);
      return after;
    });
    return publicCondicaoPagamento(row, ctx.empresaId);
  }
  async restore(ctx: RequestContext, id: string) {
    await this.prepare(ctx, 'restaurar', id);
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId! };
    const row = await this.repo.withTransaction(async (tx) => {
      if (tx && !(await this.repo.lockActive(scope, id, tx, 'restore'))) this.notFound();
      const before = await this.repo.get(scope, id, tx);
      if (!before || before.ativo) this.notFound();
      const after = await this.repo.restore(scope, id, ctx.actorId, tx);
      if (!after) this.notFound();
      await this.auditRow(ctx, 'restore', before, after, tx);
      return after;
    });
    return publicCondicaoPagamento(row, ctx.empresaId);
  }
  async linkEmpresa(ctx:RequestContext,id:string,empresaId:string) { await this.prepare(ctx,'vincular-empresa',id);await this.tenantGuard.assertEmpresaInGroup(ctx.groupId,empresaId);return this.companyMutation(ctx,id,empresaId,'link',(tx)=>this.repo.linkEmpresa(this.scope(ctx),id,empresaId,ctx.actorId,tx)); }
  async unlinkEmpresa(ctx:RequestContext,id:string,empresaId:string) { await this.prepare(ctx,'vincular-empresa',id);return this.companyMutation(ctx,id,empresaId,'inactivate',(tx)=>this.repo.unlinkEmpresa(this.scope(ctx),id,empresaId,ctx.actorId,tx)); }
  async restoreEmpresa(ctx:RequestContext,id:string,empresaId:string) { await this.prepare(ctx,'vincular-empresa',id);await this.tenantGuard.assertEmpresaInGroup(ctx.groupId,empresaId);return this.companyMutation(ctx,id,empresaId,'restore',(tx)=>this.repo.restoreEmpresa(this.scope(ctx),id,empresaId,ctx.actorId,tx)); }
  async setPadrao(ctx: RequestContext, id: string) {
    await this.prepare(ctx, 'definir-padrao', id);
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId! };
    const row = await this.repo.withTransaction(async (tx) => {
      if (tx && !(await this.repo.lockActive(scope, id, tx, 'setDefault'))) {
        this.notFound();
      }
      const snapshot = (condition: CondicaoPagamento) => {
        const link = condition.empresas.find((entry) =>
          entry.ativo && entry.group_id === condition.group_id && entry.condicao_pagamento_id === condition.id &&
          entry.empresa_id.toLowerCase() === scope.empresaId.toLowerCase());
        if (!link) this.notFound();
        const { condicao_pagamento_id, empresa_id, eh_padrao, ativo } = link;
        return sanitizeAuditSnapshot(condicaoPagamentoEmpresaAuditSnapshot({
          condicao_pagamento_id, empresa_id, eh_padrao, ativo,
        }));
      };
      const beforeData = snapshot(await this.active(ctx, id, tx));
      const after = await this.repo.setPadrao(scope, id, ctx.actorId, tx);
      if (!after) this.notFound();
      await this.audit.append({
        groupId: ctx.groupId, empresaId: ctx.empresaId, actorId: ctx.actorId, actorEmail: ctx.actorEmail,
        entity: 'CondicaoPagamentoEmpresa', entityId: id, action: 'update',
        beforeData, afterData: snapshot(after),
        requestId: ctx.requestId, ipAddress: ctx.ipAddress,
      }, tx);
      return after;
    });
    return publicCondicaoPagamento(row, ctx.empresaId);
  }
  private async companyMutation(ctx:RequestContext,id:string,empresaId:string,action:AuditAction,mutate:(tx?:DbQueryExecutor)=>Promise<CondicaoPagamento|null>) { const row=await this.repo.withTransaction(async(tx)=>{const before=await this.active(ctx,id,tx);const after=await mutate(tx);if(!after)this.notFound();const old=before.empresas.find((e)=>e.empresa_id===empresaId);const link=after.empresas.find((e)=>e.empresa_id===empresaId);await this.audit.append({groupId:ctx.groupId,empresaId:ctx.empresaId,actorId:ctx.actorId,actorEmail:ctx.actorEmail,entity:'CondicaoPagamentoEmpresa',entityId:id,action,beforeData:old?sanitizeAuditSnapshot(condicaoPagamentoEmpresaAuditSnapshot(old)):undefined,afterData:link?sanitizeAuditSnapshot(condicaoPagamentoEmpresaAuditSnapshot(link)):undefined,requestId:ctx.requestId,ipAddress:ctx.ipAddress},tx);return after;});return publicCondicaoPagamento(row,ctx.empresaId); }
  private async prepare(ctx:RequestContext,action:string,id?:string) { if(!ctx.groupId)throw new AppError(400,'GROUP_ID_REQUIRED','groupId is required');if(!ctx.empresaId)throw new AppError(400,'EMPRESA_ID_REQUIRED','empresaId is required');await this.tenantGuard.assertEmpresaInGroup(ctx.groupId,ctx.empresaId);await this.rbac.assertAllowed(ctx,'Cadastros','condicao_pagamento',action as any);if(id&&!/^[0-9a-f]{8}-/i.test(id))throw new AppError(400,'VALIDATION_ERROR','Invalid condicaoPagamentoId'); }
  private scope(ctx:RequestContext):CondicaoPagamentoScope{return {groupId:ctx.groupId,empresaId:ctx.empresaId};}
  private async active(ctx:RequestContext,id:string,tx?:DbQueryExecutor){const row=await this.repo.get(this.scope(ctx),id,tx);if(!row||!row.ativo)this.notFound();return row;}
  private async auditRow(ctx:RequestContext,action:AuditAction,before:CondicaoPagamento|null,after:CondicaoPagamento,tx?:DbQueryExecutor){await this.audit.append({groupId:ctx.groupId,empresaId:ctx.empresaId,actorId:ctx.actorId,actorEmail:ctx.actorEmail,entity:'CondicaoPagamento',entityId:after.id,action,beforeData:before?sanitizeAuditSnapshot(condicaoPagamentoAuditSnapshot(before)):undefined,afterData:sanitizeAuditSnapshot(condicaoPagamentoAuditSnapshot(after)),requestId:ctx.requestId,ipAddress:ctx.ipAddress},tx);}
  private invalid(details:unknown):never{throw new AppError(422,'VALIDATION_ERROR','Validation failed',details);} private notFound():never{throw new AppError(404,'CONDICAO_PAGAMENTO_NOT_FOUND','CondicaoPagamento not found');}
}
