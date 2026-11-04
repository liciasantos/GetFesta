-- Quando o e-mail "seu Destaque da semana está acabando" foi enviado (um por
-- anúncio). Ver lib/destaques/aviso-renovacao.ts. Idempotente.
ALTER TABLE banners_categoria ADD COLUMN IF NOT EXISTS aviso_renovacao_em TIMESTAMPTZ;
