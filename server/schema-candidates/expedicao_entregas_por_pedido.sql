-- Ensaio isolado. Aplicar em uma transação junto com a verificação do contrato da API.
ALTER TABLE entregas
  ADD CONSTRAINT entregas_pedido_tenant_fk
  FOREIGN KEY (pedido_id, group_id, empresa_id)
  REFERENCES pedidos(id, group_id, empresa_id);

ALTER TABLE entregas DROP CONSTRAINT entregas_empresa_id_pedido_id_key;
