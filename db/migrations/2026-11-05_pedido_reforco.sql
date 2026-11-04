-- Reforço de pedido com poucas respostas (ver lib/whatsapp/avisos.ts:enfileirarReforcosPedidos):
-- quantos reforços o pedido já teve (no máx. 2) e quando foi o último. Idempotente.
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS reforcos_enviados INTEGER NOT NULL DEFAULT 0;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS ultimo_reforco_em TIMESTAMPTZ;
