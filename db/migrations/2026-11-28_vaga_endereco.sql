-- Endereço completo do evento da vaga. Só a empresa e o(s) profissional(is)
-- selecionado(s) veem; a página pública mostra só cidade/bairro.
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS endereco VARCHAR(300);
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS endereco_instrucoes VARCHAR(500);
