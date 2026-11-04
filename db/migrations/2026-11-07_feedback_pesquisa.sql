-- Pesquisa geral (pop-up de 0 a 10, por 1 mês): nota de recomendação e o que
-- a pessoa gostaria que a GetFesta tivesse. Idempotente.
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS nota_nps SMALLINT CHECK (nota_nps BETWEEN 0 AND 10);
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS desejo TEXT;
