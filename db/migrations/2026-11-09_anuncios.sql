-- Anúncios pagos de outros serviços (não são fornecedores de festa): aparecem
-- na home e nos painéis de cliente, empresa e profissional, com a tarja
-- "Anúncio pago". Administrados em /admin/anuncios. Idempotente.
CREATE TABLE IF NOT EXISTS anuncios (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    anunciante   VARCHAR(80)  NOT NULL,
    titulo       VARCHAR(120) NOT NULL,
    texto        VARCHAR(240),
    botao_label  VARCHAR(40)  NOT NULL DEFAULT 'Saiba mais',
    url          VARCHAR(500) NOT NULL,
    imagem       TEXT,                                  -- data URI (upload no admin) ou URL https
    locais       TEXT[] NOT NULL DEFAULT '{home,painel_cliente,painel_empresa,painel_profissional}',
    inicio_em    DATE,                                  -- NULL = já no ar
    fim_em       DATE,                                  -- NULL = sem data para sair
    ativo        BOOLEAN NOT NULL DEFAULT TRUE,
    ordem        INTEGER NOT NULL DEFAULT 0,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_anuncios_ativo ON anuncios(ativo, ordem);

CREATE TABLE IF NOT EXISTS anuncio_eventos (
    id          BIGSERIAL PRIMARY KEY,
    anuncio_id  UUID NOT NULL REFERENCES anuncios(id) ON DELETE CASCADE,
    tipo        VARCHAR(12) NOT NULL CHECK (tipo IN ('visualizacao', 'clique')),
    local       VARCHAR(30),
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_anuncio_eventos ON anuncio_eventos(anuncio_id, tipo, criado_em);

-- anúncios iniciais: As Aventuras de Billy (site e canal do YouTube)
INSERT INTO anuncios (anunciante, titulo, texto, botao_label, url, imagem, ordem)
SELECT 'As Aventuras de Billy', 'Conheça o Billy, o monstrinho tímido',
       'Desenho animado sobre emoções, amizade e coragem para crianças de 3 a 7 anos. Com jogos e atividades para imprimir.',
       'Visitar o site', 'https://www.obilly.com.br', 'https://www.obilly.com.br/assets/img/billy-hero-800.webp', 1
 WHERE NOT EXISTS (SELECT 1 FROM anuncios WHERE url = 'https://www.obilly.com.br');

INSERT INTO anuncios (anunciante, titulo, texto, botao_label, url, imagem, ordem)
SELECT 'As Aventuras de Billy', 'Assista ao Billy no YouTube',
       'Episódios grátis do desenho educativo para os pequenos. Inscreva-se no canal e acompanhe as novidades.',
       'Ver no YouTube', 'https://www.youtube.com/@AsAventurasdeBilly-omonstro', 'https://www.obilly.com.br/assets/img/cenas/billy-moral-parque.webp', 2
 WHERE NOT EXISTS (SELECT 1 FROM anuncios WHERE url = 'https://www.youtube.com/@AsAventurasdeBilly-omonstro');
