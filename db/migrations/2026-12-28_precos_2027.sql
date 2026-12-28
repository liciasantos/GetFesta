-- Preços promocionais de 2027 dos planos de empresa: Light R$ 15 e Completo R$ 30 por mês.
-- Os descontos por período (3/12/24 meses) continuam os de plano_periodos e incidem sobre esses valores.
-- Para voltar aos preços de lista: Light 25.00 e Completo 60.00 (a vitrine tira o selo de promoção sozinha).
UPDATE planos SET valor_mensal = 15.00 WHERE tipo = 'empresa_leads';
UPDATE planos SET valor_mensal = 30.00 WHERE tipo = 'empresa_completo';
