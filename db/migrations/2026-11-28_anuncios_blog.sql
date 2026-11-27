-- Anúncios pagos também no blog (abaixo de "Leia também" nos artigos).
ALTER TABLE anuncios ALTER COLUMN locais SET DEFAULT '{home,painel_cliente,painel_empresa,painel_profissional,blog}';
UPDATE anuncios SET locais = array_append(locais, 'blog') WHERE NOT ('blog' = ANY(locais));
