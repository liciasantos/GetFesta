-- Contato da empresa que aparece no topo do contrato em PDF (Instagram, site, telefone).
-- Se ficarem vazios, o Instagram e o telefone vêm do perfil da empresa.
ALTER TABLE contrato_empresa_dados ADD COLUMN IF NOT EXISTS instagram VARCHAR(100);
ALTER TABLE contrato_empresa_dados ADD COLUMN IF NOT EXISTS site      VARCHAR(150);
ALTER TABLE contrato_empresa_dados ADD COLUMN IF NOT EXISTS telefone  VARCHAR(20);
