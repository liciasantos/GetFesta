-- Aceite eletrônico da empresa (Contratada) no contrato: quando ela libera o contrato para
-- assinatura (e a cada alteração enquanto o link está ativo) gravamos data/hora, IP e representante.
-- Aparece na folha de assinatura do PDF, ao lado do aceite do cliente.
ALTER TABLE contratos ADD COLUMN IF NOT EXISTS aceite_empresa JSONB;
