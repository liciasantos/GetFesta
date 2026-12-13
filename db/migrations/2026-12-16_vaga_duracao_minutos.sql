-- O formulario de vaga agora pede horario de inicio e de termino; a duracao e calculada.
-- NUMERIC(4,1) so guardava 1 casa decimal (22:45 viraria 22:48); com 2 casas o termino fica exato.
ALTER TABLE vagas_profissionais ALTER COLUMN duracao_horas TYPE NUMERIC(5,2);
