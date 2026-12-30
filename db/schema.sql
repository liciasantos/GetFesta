-- =====================================================================
-- MARKETPLACE DE FESTAS E EVENTOS — SCHEMA DE BANCO DE DADOS (PostgreSQL)
-- =====================================================================
-- Reflete as regras de negocio definidas no plano:
--   - cliente pode publicar pedido sem login (dados temporarios ate confirmar conta)
--   - contato da empresa (instagram/telefone) so libera apos login + aceite da empresa
--   - profissional (ator/animador/etc) nunca visivel para cliente final, so para empresa
--   - plano vencido do profissional = modo limitado (1 foto perfil + 1 foto galeria,
--     so recebe mensagem, nao pode iniciar)
--   - empresa pode ter multiplas categorias e multiplas cidades de atuacao
--   - destaque pago exige nota minima + aprovacao manual do admin
--   - integracao opcional com Google Agenda (so free/busy, nunca conteudo do evento)
--   - catalogo de profissionais por categoria estruturada (nao campo livre) - ator,
--     animador, garcom, cozinheiro, cosplayer etc. - permite terceirizacao ampla
--   - credito de compensacao quando lead "esfria" (nao gera resposta do cliente)
--   - banners de categoria premium com link direto a WhatsApp (pula funil de interesse)
--   - fase 1: empresa recem-cadastrada (inclusive via cadastro assistido) ainda sem
--     avaliacao nativa pode exibir nota importada do Google, ate acumular avaliacao propria
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. TIPOS ENUMERADOS
-- ---------------------------------------------------------------------
CREATE TYPE tipo_usuario AS ENUM ('cliente', 'empresa', 'profissional', 'admin');
CREATE TYPE tipo_pessoa AS ENUM ('fisica', 'juridica');
CREATE TYPE status_pedido AS ENUM ('aberto', 'em_andamento', 'concluido', 'expirado', 'cancelado');
CREATE TYPE status_interesse AS ENUM ('interesse_manifestado', 'contato_liberado', 'recusado');
CREATE TYPE status_vinculo AS ENUM ('pendente', 'aceito', 'recusado', 'desvinculado');
CREATE TYPE status_vaga AS ENUM ('aberta', 'preenchida', 'cancelada');
CREATE TYPE status_candidatura AS ENUM ('candidatado', 'selecionado', 'recusado');
CREATE TYPE status_assinatura AS ENUM ('trial', 'ativa', 'atrasada', 'cancelada', 'expirada');
CREATE TYPE tipo_plano AS ENUM (
    'empresa_gratis', 'empresa_leads', 'empresa_completo',
    'profissional_gratis', 'profissional_light', 'profissional_premium'
);
CREATE TYPE status_disponibilidade AS ENUM ('disponivel', 'indisponivel', 'nao_informado');
CREATE TYPE contexto_conversa AS ENUM ('pedido_cliente_empresa', 'empresa_profissional');
CREATE TYPE tipo_denuncia_alvo AS ENUM ('usuario', 'pedido', 'avaliacao', 'mensagem');
CREATE TYPE status_moderacao AS ENUM ('pendente', 'em_analise', 'procedente', 'improcedente');

-- ---------------------------------------------------------------------
-- 1. USUARIOS (tabela raiz de autenticacao — todo mundo tem uma linha aqui)
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo                tipo_usuario NOT NULL,
    email               VARCHAR(255) UNIQUE,
    senha_hash          VARCHAR(255),
    telefone            VARCHAR(20),
    telefone_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    email_verificado    BOOLEAN NOT NULL DEFAULT FALSE,
    ativo               BOOLEAN NOT NULL DEFAULT TRUE,
    banido              BOOLEAN NOT NULL DEFAULT FALSE,
    termos_aceitos_em   TIMESTAMPTZ,  -- registro do aceite do checkbox "Li e concordo com..." no cadastro
    criado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_usuarios_tipo ON usuarios(tipo);

-- ---------------------------------------------------------------------
-- 1-B. CONFIGURACOES DO SITE (chave/valor, editavel pelo admin)
-- ---------------------------------------------------------------------
-- Conteudo do site editavel sem deploy. Chaves usadas hoje (ver lib/data/config.ts):
--   'como_funciona_bg' / 'busca_banner_bg' - imagens de fundo (ver /admin/aparencia),
--     valor e um data URI (mesmo padrao de logo/galeria) ou path de /public como fallback.
--   'social_instagram' / 'social_tiktok' / 'social_youtube' - links do rodape/contato
--     (ver /admin/site); valor vazio = icone fica desabilitado.
--   'contato_email' / 'contato_telefone' / 'contato_whatsapp' - pagina /contato.
--   'politica_privacidade_texto' / 'termos_uso_texto' - conteudo de /privacidade
--     e /termos, editavel em /admin/legal. Marcacao simples renderizada por
--     components/ConteudoLegal.tsx ("## " titulo, "- " lista, "**" negrito).
CREATE TABLE configuracoes_site (
    chave         VARCHAR(60) PRIMARY KEY,
    valor         TEXT NOT NULL,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 2. LOCALIDADES (usado por empresas, profissionais, pedidos, clientes)
-- ---------------------------------------------------------------------
CREATE TABLE cidades (
    id           SERIAL PRIMARY KEY,
    estado       CHAR(2) NOT NULL,
    nome         VARCHAR(120) NOT NULL,
    -- agrupamento so pra exibicao nos formularios (Estado > Macrorregiao >
    -- Cidade), quando a lista de cidades do estado fica longa demais pra um
    -- select simples - ver lib/estados.ts. NAO influencia o casamento de
    -- pedido<->empresa nem vaga<->profissional, que continuam por estado.
    macrorregiao VARCHAR(60),
    UNIQUE (estado, nome)
);

CREATE TABLE bairros (
    id        SERIAL PRIMARY KEY,
    cidade_id INTEGER NOT NULL REFERENCES cidades(id),
    nome      VARCHAR(120) NOT NULL,
    UNIQUE (cidade_id, nome)
);

-- ---------------------------------------------------------------------
-- 3. CATEGORIAS DE SERVICO
-- ---------------------------------------------------------------------
CREATE TABLE categorias (
    id    SERIAL PRIMARY KEY,
    slug  VARCHAR(60) UNIQUE NOT NULL,
    nome  VARCHAR(80) NOT NULL
    -- seed: baloes, personagens_vivos, animacao, decoracao, decoracao_pegue_monte,
    --       fotografia, estacoes, brinquedos, papelaria, brindes, centro_de_mesa,
    --       sitios, saloes
);

-- ---------------------------------------------------------------------
-- 4. CLIENTES (pessoa fisica ou juridica que PROCURA servico)
-- ---------------------------------------------------------------------
CREATE TABLE clientes (
    usuario_id   UUID PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo_pessoa  tipo_pessoa NOT NULL DEFAULT 'fisica',
    nome         VARCHAR(180) NOT NULL,
    foto_url     TEXT,                     -- avatar do cliente (data URI, comprimido no client antes do upload)
    cnpj         VARCHAR(18),              -- obrigatorio se tipo_pessoa = 'juridica'
    -- nulo em contas criadas antes desse campo existir, ou via cadastro Google
    -- que ainda nao passou pelo gate de /completar-cadastro/cpf (ver route.ts
    -- do callback) - por isso o indice unico abaixo e parcial (ignora nulos),
    -- senao a segunda conta sem CPF preenchido colidiria com a primeira.
    cpf          VARCHAR(14),
    cidade_id    INTEGER REFERENCES cidades(id),
    bairro_id    INTEGER REFERENCES bairros(id),
    CONSTRAINT chk_cliente_cnpj CHECK (
        (tipo_pessoa = 'fisica') OR (tipo_pessoa = 'juridica' AND cnpj IS NOT NULL)
    )
);
CREATE UNIQUE INDEX ux_clientes_cpf ON clientes(cpf) WHERE cpf IS NOT NULL;

-- ---------------------------------------------------------------------
-- 5. EMPRESAS FORNECEDORAS (sempre pessoa juridica — nunca CPF)
-- ---------------------------------------------------------------------
CREATE TABLE empresas (
    usuario_id            UUID PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    slug                    VARCHAR(80) UNIQUE NOT NULL,      -- URL bonita: /empresa/slug (gerado do nome_fantasia no cadastro)
    razao_social           VARCHAR(180) NOT NULL,
    nome_fantasia           VARCHAR(180) NOT NULL,
    cnpj                    VARCHAR(18) UNIQUE NOT NULL,
    cnpj_validado           BOOLEAN NOT NULL DEFAULT FALSE,   -- validado via API Receita Federal
    cnpj_validado_em        TIMESTAMPTZ,                       -- data da ultima consulta automatica
    instagram               VARCHAR(100),
    telefone_contato        VARCHAR(20),
    descricao               TEXT,
    logo_url                TEXT,
    capacidade_convidados   INTEGER,                           -- opcional, para espacos/saloes
    preco_a_partir_de       NUMERIC(10,2),
    nota_media              NUMERIC(2,1) DEFAULT 0,           -- recalculada a partir de avaliacoes
    total_avaliacoes        INTEGER NOT NULL DEFAULT 0,
    tempo_resposta_medio_minutos INTEGER,                     -- recalculado a partir de mensagens
    taxa_resposta_pct       NUMERIC(5,2),                      -- % de pedidos com interesse que geraram resposta
    selo_verificado         BOOLEAN NOT NULL DEFAULT FALSE,   -- calculado: cnpj_validado + 6 meses de conta + nota minima
    elegivel_destaque       BOOLEAN NOT NULL DEFAULT FALSE,   -- nota minima atingida
    aprovada_para_destaque  BOOLEAN NOT NULL DEFAULT FALSE,   -- curadoria manual do admin
    perfil_reivindicado     BOOLEAN NOT NULL DEFAULT TRUE,    -- FALSE = cadastro assistido, empresa ainda nao confirmou a conta
    -- prova de consentimento LGPD (art. 14) sobre a responsabilidade de ter
    -- autorizacao dos pais/responsaveis pra qualquer foto com rosto de
    -- crianca/adolescente publicada na galeria - marcado no cadastro.
    lgpd_imagens_aceito_em  TIMESTAMPTZ,
    criado_em               TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON COLUMN empresas.nota_media IS
'Nota publica exibida no card/perfil da empresa. Fase 1 (poucas avaliacoes nativas):
a aplicacao pode exibir nota_media_google (ver tabela empresa_avaliacoes_google) no lugar
desta coluna, com selo de atribuicao "Nota no Google". Assim que total_avaliacoes (nativas)
atinge o limiar definido na aplicacao (sugestao: 5), nota_media passa a refletir somente
avaliacoes nativas e o registro em empresa_avaliacoes_google e marcado como ativo = FALSE.
Nunca usar nota_media_google para o calculo de selo_verificado (ver secao 14).';

COMMENT ON COLUMN empresas.perfil_reivindicado IS
'FALSE quando o perfil foi criado pela equipe da GetFesta via cadastro assistido
(dados publicos de Instagram/Google Maps), antes de a empresa confirmar a conta.
Perfis com perfil_reivindicado = FALSE devem mostrar um aviso tipo "Perfil ainda nao
confirmado pelo fornecedor" e nao podem contratar planos pagos ate reivindicar.';

CREATE TABLE empresa_estrutura (
    empresa_id UUID REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    item       VARCHAR(40) NOT NULL,   -- ar_condicionado / estacionamento / cozinha / seguranca / etc.
    PRIMARY KEY (empresa_id, item)
);

CREATE TABLE empresa_pacotes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome        VARCHAR(120) NOT NULL,
    descricao   TEXT,
    preco       NUMERIC(10,2)
);

-- empresa pode atuar em varias categorias
CREATE TABLE empresa_categorias (
    empresa_id   UUID REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    categoria_id INTEGER REFERENCES categorias(id),
    PRIMARY KEY (empresa_id, categoria_id)
);

-- empresa pode atuar em varias cidades/bairros
-- NOTA DE CORRECAO: o Postgres forca NOT NULL em toda coluna que faz parte de uma
-- PRIMARY KEY composta - por isso bairro_id NAO pode estar na PK e ao mesmo tempo
-- ser nullable (o comentario original "nullable = atua na cidade toda" nao seria
-- respeitado). Solucao: chave surrogate (id) + dois indices unicos parciais, um
-- para quando bairro_id e informado e outro para quando a empresa atua na cidade
-- toda (bairro_id IS NULL) - preserva a regra de negocio sem violar a constraint.
CREATE TABLE empresa_areas_atuacao (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    cidade_id  INTEGER NOT NULL REFERENCES cidades(id),
    bairro_id  INTEGER REFERENCES bairros(id)   -- NULL = atua na cidade toda
);
CREATE UNIQUE INDEX uq_empresa_area_com_bairro ON empresa_areas_atuacao(empresa_id, cidade_id, bairro_id) WHERE bairro_id IS NOT NULL;
CREATE UNIQUE INDEX uq_empresa_area_cidade_toda ON empresa_areas_atuacao(empresa_id, cidade_id) WHERE bairro_id IS NULL;

CREATE TABLE empresa_galeria (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    url        TEXT NOT NULL,
    ordem      INTEGER NOT NULL DEFAULT 0,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 6. PROFISSIONAIS (ator, animador, promotor, atendente, monitor, recreador...)
--    NUNCA visivel para cliente final — so para empresas autenticadas.
-- ---------------------------------------------------------------------
-- categorias de atuacao profissional (estruturado, cresce sem alterar o schema)
-- seed inicial: ator, animador, promotor, atendente, monitor, recreador, garcom,
--               cozinheiro, cosplayer, dj, mestre_de_cerimonia, seguranca, etc.
CREATE TABLE categorias_profissionais (
    id   SERIAL PRIMARY KEY,
    slug VARCHAR(60) UNIQUE NOT NULL,
    nome VARCHAR(80) NOT NULL
);

CREATE TABLE profissionais (
    usuario_id               UUID PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    slug                      VARCHAR(80) UNIQUE NOT NULL,   -- URL bonita: /profissional/slug (gerado do nome no cadastro)
    nome                      VARCHAR(180) NOT NULL,
    foto_perfil_url            TEXT,
    portfolio_pdf_url           TEXT,          -- data URI do PDF de portfolio/curriculo, visivel so pra empresa autenticada
    portfolio_pdf_nome          VARCHAR(200),  -- nome original do arquivo, exibido no botao de abrir
    sexo                        VARCHAR(20),           -- feminino / masculino / nao_binario / prefiro_nao_informar
    medidas_habilitadas         BOOLEAN NOT NULL DEFAULT FALSE, -- opt-in: exibe as medidas abaixo (uso ator/cosplayer)
    altura_cm                  SMALLINT,
    peso_kg                    SMALLINT,
    cintura_cm                  SMALLINT,
    manequim                   VARCHAR(10),
    calcado                    VARCHAR(10),
    tem_tatuagem                VARCHAR(3),            -- sim / nao / NULL = nao informado - relevante pra personagem (ex: princesa/principe)
    instagram                  VARCHAR(100),          -- opcional, mesmo campo livre (sem validacao de formato) que empresas.instagram
    bairro_id                  INTEGER REFERENCES bairros(id),
    tem_veiculo                 BOOLEAN DEFAULT FALSE,
    tipo_veiculo                VARCHAR(20),           -- carro / moto / nenhum
    tempo_experiencia_meses      INTEGER,
    pessoa_juridica              BOOLEAN NOT NULL DEFAULT FALSE,
    cnpj                        VARCHAR(18),           -- se atua como PJ
    -- mesma regra do cpf de clientes: nulo em contas antigas ou recem-criadas
    -- via Google (ver app/api/auth/google/callback/route.ts), indice parcial
    -- pra nao colidir varios nulos entre si.
    cpf                         VARCHAR(14),
    disponibilidade_status       status_disponibilidade NOT NULL DEFAULT 'nao_informado',
    consentimento_dados_em       TIMESTAMPTZ,           -- aceite do termo especifico LGPD
    aprovada_para_destaque       BOOLEAN NOT NULL DEFAULT FALSE, -- curadoria manual do admin (anuncio pago), mesmo padrao de empresas.aprovada_para_destaque
    -- bonus de lancamento: pros 20 primeiros profissionais cadastrados
    -- (marcado uma unica vez no cadastro, nao recalculado depois - ver
    -- registrarProfissional em lib/actions/auth.ts), da direito aos limites
    -- do plano Light (6 fotos + PDF) de graca por 1 ano a partir do cadastro
    -- (ver lib/data/limites-profissional.ts:getLimitesProfissional). Depois
    -- de 1 ano, ou pra quem nao pegou o bonus, precisa de assinatura ativa
    -- dos planos 'profissional_light'/'profissional_premium'.
    portfolio_liberado_gratis    BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em                    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_profissionais_cpf ON profissionais(cpf) WHERE cpf IS NOT NULL;

-- um profissional pode atuar em mais de uma categoria (ex.: ator + garcom)
CREATE TABLE profissional_categorias (
    profissional_id UUID REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    categoria_id    INTEGER REFERENCES categorias_profissionais(id),
    PRIMARY KEY (profissional_id, categoria_id)
);

-- define quais funcoes de profissional fazem sentido pra quais categorias de
-- empresa (ex.: Cozinheiro -> Buffet/Estacoes/Saloes/Sitios, nao Animacao) -
-- controla quem aparece em "buscar profissionais" no painel de cada empresa
-- (ver lib/data/profissionais.ts:listProfissionaisCompativeis)
CREATE TABLE categoria_profissional_compatibilidade (
    categoria_profissional_id INTEGER NOT NULL REFERENCES categorias_profissionais(id) ON DELETE CASCADE,
    categoria_id              INTEGER NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
    PRIMARY KEY (categoria_profissional_id, categoria_id)
);

-- avaliacao que a empresa deixa pro profissional apos fechar uma vaga -
-- alimenta a pontuacao usada pra ordenar "buscar profissionais"
CREATE TABLE avaliacoes_profissional (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    empresa_id      UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    vaga_id         UUID REFERENCES vagas_profissionais(id) ON DELETE SET NULL,
    nota            SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    comentario      VARCHAR(500),
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- inclui profissional_id (nao so vaga_id+empresa_id) porque uma vaga pode
    -- ter mais de uma pessoa contratada (ver vagas_desejadas) - a empresa
    -- avalia cada uma separadamente.
    UNIQUE (vaga_id, empresa_id, profissional_id)
);
CREATE INDEX idx_avaliacoes_profissional_profissional ON avaliacoes_profissional(profissional_id);

CREATE TABLE profissional_galeria (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id  UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    tipo             VARCHAR(10) NOT NULL CHECK (tipo IN ('foto','video_link')),
    url              TEXT NOT NULL,          -- video_link = link do YouTube/Instagram, nunca upload bruto
    ordem            INTEGER NOT NULL DEFAULT 0,
    criado_em        TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Regra de exibicao (aplicada na camada de aplicacao, nao no banco):
-- se assinaturas.status do profissional != 'ativa' -> mostrar apenas
-- 1 registro tipo='foto' com menor "ordem" como foto de perfil
-- + 1 registro tipo='foto' com segunda menor "ordem" como foto de galeria.

-- vinculo entre profissional e empresa (modelo "LinkedIn")
CREATE TABLE profissional_empresa_vinculo (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    empresa_id      UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    status          status_vinculo NOT NULL DEFAULT 'pendente',
    solicitado_por  tipo_usuario NOT NULL,   -- quem iniciou: profissional ou empresa
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    respondido_em   TIMESTAMPTZ,
    UNIQUE (profissional_id, empresa_id)
);

-- vagas (freelas) que a empresa publica para um tipo de profissional -
-- diferente do vinculo acima (que e uma conexao persistente), aqui e uma
-- oportunidade pontual (evento especifico, data/hora/valor definidos) que
-- qualquer profissional compativel pode ver e se candidatar.
CREATE TABLE vagas_profissionais (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id                  UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    categoria_profissional_id   INTEGER NOT NULL REFERENCES categorias_profissionais(id),
    cidade_id                   INTEGER NOT NULL REFERENCES cidades(id),
    bairro_id                   INTEGER REFERENCES bairros(id),
    data_evento                 DATE NOT NULL,
    hora_inicio                 TIME NOT NULL,
    duracao_horas               NUMERIC(5,2) NOT NULL,
    valor                       NUMERIC(10,2),          -- NULL = a combinar
    descricao                   TEXT NOT NULL,
    sexo_desejado                VARCHAR(20) NOT NULL DEFAULT 'indiferente', -- feminino / masculino / indiferente
    -- quantas pessoas a empresa precisa contratar nessa mesma vaga (ex: 3
    -- atores pra personagens diferentes) - quem foi selecionado pra cada
    -- posicao fica em vaga_candidaturas.status = 'selecionado' (uma linha por
    -- pessoa), nao existe mais uma unica coluna "profissional_selecionado_id"
    -- porque isso so suportava uma contratacao por vaga.
    vagas_desejadas              SMALLINT NOT NULL DEFAULT 1 CHECK (vagas_desejadas >= 1),
    status                      status_vaga NOT NULL DEFAULT 'aberta',
    -- vaga fica 'preenchida' quando o numero de candidaturas com status
    -- 'selecionado' atinge vagas_desejadas (ou a empresa finaliza antes,
    -- ver finalizarVagaAntecipadamente); se status continuar 'aberta' com
    -- data_evento no passado, a aplicacao trata como "evento realizado,
    -- empresa nao informou o fechamento".
    criado_em                   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vagas_categoria_cidade_status ON vagas_profissionais(categoria_profissional_id, cidade_id, status);
CREATE INDEX idx_vagas_empresa ON vagas_profissionais(empresa_id);

-- Candidatura do profissional a uma vaga. O botao "Tenho interesse" nao expoe
-- nenhum dado de contato da empresa (mesma logica anti-vazamento do resto da
-- plataforma) - e a empresa quem enxerga os candidatos e decide contatar,
-- ja que profissional sempre e visivel para empresa autenticada (secao 6).
CREATE TABLE vaga_candidaturas (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vaga_id          UUID NOT NULL REFERENCES vagas_profissionais(id) ON DELETE CASCADE,
    profissional_id  UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    status           status_candidatura NOT NULL DEFAULT 'candidatado',
    criado_em        TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (vaga_id, profissional_id)
);
CREATE INDEX idx_vaga_candidaturas_vaga ON vaga_candidaturas(vaga_id);

-- integracao opcional com Google Agenda (free/busy apenas) - NAO USADA
-- ATUALMENTE pela aplicacao. A tentativa de MVP via "endereco iCal secreto"
-- (coluna ical_url) gerava confusao/friccao para profissionais freelancer
-- (achavam que precisavam tornar a agenda publica) e foi substituida pelo
-- calendario proprio (ver profissional_dias_indisponiveis, secao 6-B). As
-- colunas de OAuth abaixo ficam guardadas caso no futuro valha a pena montar
-- a integracao oficial (client_id + consent screen do Google Cloud).
CREATE TABLE profissional_google_agenda (
    profissional_id        UUID PRIMARY KEY REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    conectado                BOOLEAN NOT NULL DEFAULT FALSE,
    access_token_criptografado  TEXT,
    refresh_token_criptografado TEXT,
    token_expira_em          TIMESTAMPTZ,
    ical_url                 TEXT,
    conectado_em             TIMESTAMPTZ,
    ultima_sincronizacao_em  TIMESTAMPTZ,
    status_ultima_chamada    VARCHAR(30)   -- ok / token_expirado / desconectado
);

-- ---------------------------------------------------------------------
-- 6-B. DISPONIBILIDADE (calendario proprio, sem depender de servico externo)
-- ---------------------------------------------------------------------
-- O profissional marca manualmente os dias/horarios em que NAO esta
-- disponivel; ausencia de registro para uma data = disponivel. Simples,
-- privado (nada sai da GetFesta) e sem a friccao de conectar uma conta
-- Google. hora_inicio/hora_fim nulos = dia inteiro bloqueado; preenchidos =
-- so aquele intervalo do dia (pode ter varias linhas de horario por dia).
CREATE TABLE profissional_dias_indisponiveis (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id  UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    data             DATE NOT NULL,
    hora_inicio      TIME,
    hora_fim         TIME,
    observacao       VARCHAR(200), -- nota livre e opcional do profissional (ex: "consulta médica")
    -- preenchido so quando o bloqueio foi criado automaticamente por uma
    -- selecao de vaga (ver marcarVagaPreenchida em lib/actions/vagas.ts) -
    -- permite achar e remover so esse bloqueio se a empresa desfizer a
    -- selecao depois, sem mexer em bloqueios manuais do profissional.
    vaga_id          UUID REFERENCES vagas_profissionais(id) ON DELETE SET NULL,
    criado_em        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT horario_valido CHECK (
        (hora_inicio IS NULL AND hora_fim IS NULL)
        OR (hora_inicio IS NOT NULL AND hora_fim IS NOT NULL AND hora_fim > hora_inicio)
    )
);
CREATE INDEX idx_profissional_dias_indisp ON profissional_dias_indisponiveis(profissional_id, data);
-- so pode existir 1 bloqueio de "dia inteiro" por profissional/data
CREATE UNIQUE INDEX idx_profissional_dia_inteiro_unico
    ON profissional_dias_indisponiveis (profissional_id, data) WHERE hora_inicio IS NULL;
-- evita cadastrar o mesmo intervalo de horario duas vezes no mesmo dia
CREATE UNIQUE INDEX idx_profissional_horario_unico
    ON profissional_dias_indisponiveis (profissional_id, data, hora_inicio, hora_fim) WHERE hora_inicio IS NOT NULL;

-- ---------------------------------------------------------------------
-- 7. PEDIDOS (publicados pelo cliente, sem exigir login)
-- ---------------------------------------------------------------------
CREATE TABLE pedidos (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id        UUID REFERENCES clientes(usuario_id),  -- NULL ate o cliente confirmar conta
    nome_temp         VARCHAR(180),                          -- usado quando ainda nao logado
    telefone_temp     VARCHAR(20),
    telefone_verificado_temp BOOLEAN NOT NULL DEFAULT FALSE,
    tipo_evento       VARCHAR(80) NOT NULL,
    data_evento       DATE NOT NULL,
    cidade_id         INTEGER NOT NULL REFERENCES cidades(id),
    bairro_id         INTEGER REFERENCES bairros(id),
    descricao         TEXT NOT NULL,
    detalhe_outros_servico TEXT,                       -- preenchido quando a categoria "Outros" é escolhida
    orcamento_min     NUMERIC(10,2),
    orcamento_max     NUMERIC(10,2),
    status            status_pedido NOT NULL DEFAULT 'aberto',
    -- preenchido pelo cliente ao marcar o pedido como concluido: contratou
    -- o fornecedor atraves da GetFesta (true) ou por outro meio (false)?
    encontrado_pelo_site BOOLEAN,
    -- moderacao do admin: oculta da vitrine publica/leads de empresa sem
    -- apagar o registro (ver /admin/pedidos).
    oculto_admin      BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
    expira_em         TIMESTAMPTZ
);
CREATE INDEX idx_pedidos_cidade_status ON pedidos(cidade_id, status);
CREATE INDEX idx_pedidos_data_evento ON pedidos(data_evento);

CREATE TABLE pedido_categorias (
    pedido_id    UUID REFERENCES pedidos(id) ON DELETE CASCADE,
    categoria_id INTEGER REFERENCES categorias(id),
    PRIMARY KEY (pedido_id, categoria_id)
);

-- controla o "vazamento de contato": contato so libera apos empresa manifestar interesse
CREATE TABLE pedido_interesses (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pedido_id    UUID NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    empresa_id   UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    status       status_interesse NOT NULL DEFAULT 'interesse_manifestado',
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    contato_liberado_em TIMESTAMPTZ,
    cliente_respondeu   BOOLEAN NOT NULL DEFAULT FALSE,   -- usado para calcular o credito de compensacao
    credito_compensacao_concedido BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (pedido_id, empresa_id)
);
-- Regra de aplicacao: se contato_liberado_em nao for nulo e cliente_respondeu continuar
-- FALSE apos N dias (ex.: 5), gerar credito de desconto na proxima mensalidade da empresa
-- (tabela creditos_compensacao, criada na secao 10 apos "pagamentos") e marcar
-- credito_compensacao_concedido = TRUE.

-- ---------------------------------------------------------------------
-- 8. MENSAGENS (cliente-empresa em contexto de pedido, ou empresa-profissional)
-- ---------------------------------------------------------------------
CREATE TABLE conversas (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contexto     contexto_conversa NOT NULL,
    pedido_id    UUID REFERENCES pedidos(id),               -- preenchido se contexto = pedido_cliente_empresa
    cliente_id   UUID REFERENCES clientes(usuario_id),
    empresa_id   UUID REFERENCES empresas(usuario_id),
    profissional_id UUID REFERENCES profissionais(usuario_id),
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE mensagens (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversa_id    UUID NOT NULL REFERENCES conversas(id) ON DELETE CASCADE,
    remetente_usuario_id UUID NOT NULL REFERENCES usuarios(id),
    conteudo       TEXT NOT NULL,
    lida           BOOLEAN NOT NULL DEFAULT FALSE,
    enviado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mensagens_conversa ON mensagens(conversa_id, enviado_em);

-- ---------------------------------------------------------------------
-- 9. AVALIACOES (so quem teve pedido concluido pode avaliar)
-- ---------------------------------------------------------------------
CREATE TABLE avaliacoes (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pedido_id              UUID NOT NULL REFERENCES pedidos(id),
    cliente_id             UUID NOT NULL REFERENCES clientes(usuario_id),
    empresa_id             UUID NOT NULL REFERENCES empresas(usuario_id),
    nota                   SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    comentario             TEXT,
    foto_url               TEXT,
    empresa_confirmou_conclusao BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (pedido_id, cliente_id, empresa_id)
);

-- empresa tambem pode avaliar o cliente (reduz pedido problematico)
CREATE TABLE avaliacoes_cliente (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pedido_id   UUID NOT NULL REFERENCES pedidos(id),
    empresa_id  UUID NOT NULL REFERENCES empresas(usuario_id),
    cliente_id  UUID NOT NULL REFERENCES clientes(usuario_id),
    nota        SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    comentario  TEXT,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (pedido_id, empresa_id, cliente_id)
);

-- ---------------------------------------------------------------------
-- 10. PLANOS, ASSINATURAS E PAGAMENTOS (integracao Mercado Pago)
-- ---------------------------------------------------------------------
CREATE TABLE planos (
    id                SERIAL PRIMARY KEY,
    tipo              tipo_plano NOT NULL,
    nome              VARCHAR(60) NOT NULL,
    valor_mensal      NUMERIC(10,2) NOT NULL,
    desconto_anual_pct NUMERIC(4,2) NOT NULL DEFAULT 0,
    -- NULL = sem limite. Aplicado sobre quantos pedido_interesses a empresa
    -- cria por mes corrente (ver lib/actions/pedidos.ts:manifestarInteresse).
    limite_orcamentos_mes INTEGER,
    -- quantos meses de elegibilidade para "Destaques da semana" o plano da
    -- de brinde ao assinar (0 = nenhum). Regra de negocio (nao automatizada
    -- no banco): pra manter o destaque no ciclo seguinte, a empresa precisa
    -- contratar o plano trimestral - a aprovacao em si continua manual
    -- (empresas.aprovada_para_destaque), como o resto do destaque pago.
    meses_destaque_incluidos SMALLINT NOT NULL DEFAULT 0,
    -- seed:
    -- ('empresa_gratis',        'Grátis',   0.00,  0, limite 6,    0 meses destaque)
    -- ('empresa_leads',         'Light',   25.90,  5, limite 30,   0 meses destaque)
    -- ('empresa_completo',      'Completo',60.00,  5, sem limite,  3 meses destaque)
    -- ('profissional_gratis',   'Grátis',   0.00,  0, sem limite, 0) -- 4 fotos, sem PDF/video/whatsapp (ver getLimitesProfissional)
    -- ('profissional_light',    'Light',    9.90,  0, sem limite, 0) -- 6 fotos + PDF
    -- ('profissional_premium',  'Premium', 18.00,  0, sem limite, 0) -- 10 fotos + PDF + 3 videos + contato via whatsapp com empresa
    ativo             BOOLEAN NOT NULL DEFAULT TRUE
);

-- Periodicidade com desconto por plano (3/12/24 meses etc, estilo hospedagem) -
-- admin cria/edita em /admin/planos-periodos. Preco efetivo = planos.valor_mensal
-- * (1 - desconto_pct/100); a renovacao volta pro valor_mensal cheio.
CREATE TABLE plano_periodos (
    id           SERIAL PRIMARY KEY,
    plano_id     INTEGER NOT NULL REFERENCES planos(id) ON DELETE CASCADE,
    meses        SMALLINT NOT NULL CHECK (meses > 0),
    desconto_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (desconto_pct BETWEEN 0 AND 100),
    ativo        BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (plano_id, meses)
);

CREATE TABLE assinaturas (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id          UUID NOT NULL REFERENCES usuarios(id),
    plano_id            INTEGER NOT NULL REFERENCES planos(id),
    status              status_assinatura NOT NULL DEFAULT 'trial',
    ciclo               VARCHAR(10) NOT NULL DEFAULT 'mensal',  -- mensal / anual
    inicio_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
    fim_em               TIMESTAMPTZ,
    mercado_pago_assinatura_id VARCHAR(80),
    criado_em            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assinaturas_usuario ON assinaturas(usuario_id, status);
-- fim_em funciona como "vencimento": renovar (marcar pago) empurra fim_em pra
-- frente; um cron diario (ver app/api/cron/downgrade-inadimplentes) rebaixa
-- pro plano Gratis quem estiver com status IN ('ativa','atrasada') e
-- fim_em < now() - 5 dias. Ate a integracao com Mercado Pago existir de fato,
-- "marcar pago"/"marcar atrasado" e feito manualmente pelo admin (ver
-- /admin/planos).

CREATE TABLE pagamentos (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assinatura_id         UUID NOT NULL REFERENCES assinaturas(id),
    valor                 NUMERIC(10,2) NOT NULL,
    status                VARCHAR(20) NOT NULL,   -- aprovado / recusado / pendente / estornado
    mercado_pago_transacao_id VARCHAR(80),
    pago_em               TIMESTAMPTZ,
    criado_em             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- credito de compensacao quando um "tenho interesse" nao vira resposta do cliente
CREATE TABLE creditos_compensacao (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id                UUID NOT NULL REFERENCES empresas(usuario_id),
    pedido_interesse_id       UUID NOT NULL REFERENCES pedido_interesses(id),
    valor_credito             NUMERIC(10,2) NOT NULL,
    aplicado_em_pagamento_id  UUID REFERENCES pagamentos(id),  -- preenchido quando usado
    criado_em                 TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- banners premium de categoria com link direto para WhatsApp (pula o funil de interesse)
-- alimenta a secao "Destaques da semana" da home/area do cliente (ver DestaquesGrid).
CREATE TABLE banners_categoria (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    categoria_id INTEGER NOT NULL REFERENCES categorias(id),
    empresa_id   UUID NOT NULL REFERENCES empresas(usuario_id),
    inicio_em    TIMESTAMPTZ NOT NULL,
    fim_em       TIMESTAMPTZ NOT NULL,
    valor_pago   NUMERIC(10,2) NOT NULL,
    ativo        BOOLEAN NOT NULL DEFAULT TRUE,
    ordem        INTEGER NOT NULL DEFAULT 0,   -- controla a sequencia em "Destaques da semana" (admin)
    UNIQUE (categoria_id, inicio_em, fim_em)  -- reforcado na aplicacao: 1 empresa ativa por categoria por periodo
);

-- banner principal (hero) do topo da home - 100% administrado pela GetFesta
-- (titulo/texto/botao/imagem livres), mas pode opcionalmente ser vendido pra
-- uma empresa especifica (empresa_id) - nesse caso o admin atribui o banner
-- a ela na criacao/edicao, o que habilita as metricas de visualizacao/clique
-- no painel dela (ver lib/data/painel.ts:getPainelKpis). Banners sem
-- empresa_id (institucionais, promocao geral) simplesmente nao contam pra
-- ninguem.
CREATE TABLE banners_hero (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id   UUID REFERENCES empresas(usuario_id),
    titulo       VARCHAR(160) NOT NULL,
    texto        VARCHAR(300),
    botao_label  VARCHAR(60),
    botao_url    VARCHAR(500),
    botao2_label VARCHAR(60),            -- segundo botao opcional, exibido lado a lado com o primeiro
    botao2_url   VARCHAR(500),
    imagem_fundo TEXT NOT NULL,          -- data URI, mesmo padrao de logo/galeria (sem storage externo)
    imagem_fundo_mobile TEXT,            -- opcional: NULL = reusa a imagem desktop
    -- alvo regional: NULL = aparece pra qualquer visitante (padrao/fallback).
    -- 'SP'/'RJ' = so aparece pra quem foi geolocalizado (por IP) nesse estado;
    -- se nao houver banner ativo pro estado detectado, cai pros banners com
    -- regiao_alvo NULL ou 'RJ' (ver listHeroBannersAtivos em lib/data/banners.ts).
    regiao_alvo  VARCHAR(2),
    ativo        BOOLEAN NOT NULL DEFAULT TRUE,
    ordem        INTEGER NOT NULL DEFAULT 0,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_banners_hero_ativo ON banners_hero(ativo);

-- ---------------------------------------------------------------------
-- 11. DESTAQUE PAGO (ranking) — exige nota minima + aprovacao manual
-- ---------------------------------------------------------------------
CREATE TABLE destaques (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id          UUID NOT NULL REFERENCES empresas(usuario_id),
    tipo                VARCHAR(20) NOT NULL,   -- via_assinatura / avulso
    inicio_em            TIMESTAMPTZ NOT NULL,
    fim_em                TIMESTAMPTZ NOT NULL,
    aprovado_por_admin_id UUID REFERENCES usuarios(id),
    ativo                BOOLEAN NOT NULL DEFAULT TRUE
);

-- ---------------------------------------------------------------------
-- 12. MODERACAO / ANTI-FRAUDE
-- ---------------------------------------------------------------------
CREATE TABLE denuncias (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo_alvo    tipo_denuncia_alvo NOT NULL,
    alvo_id      UUID NOT NULL,
    denunciado_por_usuario_id UUID REFERENCES usuarios(id),
    motivo       TEXT NOT NULL,
    status       status_moderacao NOT NULL DEFAULT 'pendente',
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolvido_em TIMESTAMPTZ
);

-- registra toda tentativa bloqueada de compartilhar contato disfarçado
-- (pedido, mensagem ou descricao de perfil) — alimenta o monitoramento de padrao suspeito
CREATE TABLE tentativas_contato_bloqueadas (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id     UUID NOT NULL REFERENCES usuarios(id),
    origem         VARCHAR(30) NOT NULL,   -- pedido_descricao / mensagem / perfil_empresa / perfil_profissional
    trecho_detectado TEXT,                 -- trecho que disparou a deteccao, para auditoria
    criado_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tentativas_contato_usuario ON tentativas_contato_bloqueadas(usuario_id, criado_em);

-- ---------------------------------------------------------------------
-- 13. RSVP / CONFIRMACAO DE PRESENCA (fase futura — estilo voutb.com.br)
-- ---------------------------------------------------------------------
CREATE TABLE eventos_rsvp (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id   UUID NOT NULL REFERENCES clientes(usuario_id),
    pedido_id    UUID REFERENCES pedidos(id),
    titulo       VARCHAR(180) NOT NULL,
    data_evento  DATE NOT NULL,
    slug_publico VARCHAR(80) UNIQUE NOT NULL,
    -- personalização da página pública /rsvp/[slug] (ver
    -- components/rsvp/AparenciaEventoRsvpForm.tsx) - ambos opcionais, nulo =
    -- usa o visual padrão do site. imagem_capa segue o mesmo padrão de
    -- data URI comprimida no client já usado em banners_hero.imagem_fundo,
    -- sem storage externo.
    cor_fundo    VARCHAR(7),
    imagem_capa  TEXT,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rsvp_convidados (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evento_rsvp_id    UUID NOT NULL REFERENCES eventos_rsvp(id) ON DELETE CASCADE,
    nome              VARCHAR(180) NOT NULL,
    telefone          VARCHAR(20),
    tipo_convidado    VARCHAR(10) NOT NULL DEFAULT 'adulto' CHECK (tipo_convidado IN ('adulto','crianca')),
    -- só preenchido quando tipo_convidado = 'crianca' - varios buffets tem
    -- isencao de cobranca ate uma certa idade (ex.: ate 7 anos), entao o
    -- anfitriao precisa dessa informacao por crianca pra negociar/planejar
    -- com o fornecedor, nao só o total de "criancas" da lista.
    idade_anos        SMALLINT CHECK (idade_anos IS NULL OR idade_anos BETWEEN 0 AND 17),
    confirmado        BOOLEAN,
    respondido_em     TIMESTAMPTZ
);

-- ---------------------------------------------------------------------
-- 14. AVALIACOES IMPORTADAS DO GOOGLE — solucao de "cold start" da fase 1
-- ---------------------------------------------------------------------
-- Problema: no lancamento, empresas cadastradas (inclusive via cadastro
-- assistido, com dados publicos de Instagram/Google Maps — ver
-- empresas.perfil_reivindicado) ainda nao tem nenhuma avaliacao nativa
-- na plataforma. Isso passa a impressao de que a empresa e nova ou nao
-- confiavel, mesmo quando ja atua ha anos no mercado.
--
-- Solucao: puxar nota e volume de avaliacoes do perfil do Google Business
-- (via Google Places API) e exibir como selo "Nota no Google", sempre com
-- atribuicao clara e link para o perfil original — os termos de uso da
-- API do Google exigem essa atribuicao e proibem apresentar a nota como
-- se fosse uma avaliacao nativa da plataforma.
CREATE TABLE empresa_avaliacoes_google (
    empresa_id              UUID PRIMARY KEY REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    google_place_id         VARCHAR(120), -- opcional: a propria empresa pode importar manualmente sem saber o Place ID tecnico
    nota_media_google       NUMERIC(2,1) NOT NULL CHECK (nota_media_google BETWEEN 0 AND 5),
    total_avaliacoes_google INTEGER NOT NULL DEFAULT 0 CHECK (total_avaliacoes_google >= 0),
    url_perfil_google       TEXT NOT NULL,          -- link publico do Google Maps, exigido para atribuicao
    importado_em            TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultima_sincronizacao_em TIMESTAMPTZ,
    ativo                   BOOLEAN NOT NULL DEFAULT TRUE   -- FALSE = ja migrou para nota nativa (ver regras abaixo)
);
CREATE INDEX idx_empresa_avaliacoes_google_ativo ON empresa_avaliacoes_google(ativo);

-- Regras de exibicao e ciclo de vida (aplicadas na camada de aplicacao, nao no banco):
-- 1. Se empresas.total_avaliacoes (nativas) >= limiar definido (sugestao: 5) ->
--    exibir empresas.nota_media nativa e marcar
--    empresa_avaliacoes_google.ativo = FALSE (a empresa "formou" nota propria).
-- 2. Se total_avaliacoes nativas < limiar E existir registro ativo em
--    empresa_avaliacoes_google -> exibir nota_media_google com o selo
--    "Nota no Google" (nao e avaliacao verificada pela GetFesta) e link
--    para url_perfil_google.
-- 3. Se nao existir registro do Google e nao houver avaliacao nativa ->
--    exibir "Empresa nova na GetFesta" (sem nota), nunca nota zerada/fake.
-- 4. IMPORTANTE: nota_media_google NUNCA entra no calculo de selo_verificado
--    (secao 5 / regra da secao 10 do plano) — o selo verificado exige nota
--    minima calculada apenas sobre avaliacoes nativas (tabela avaliacoes),
--    para nao permitir que uma nota antiga ou de terceiros infle o selo de
--    confianca da propria plataforma.
-- 5. Sincronizacao: job periodico (ex.: semanal) atualiza nota_media_google
--    e total_avaliacoes_google via Google Places API e grava
--    ultima_sincronizacao_em; se o place_id for invalidado/removido pelo
--    Google, marcar ativo = FALSE e cair na regra 3.
-- 6. Escopo atual e so Google; se no futuro entrar outra fonte (Facebook,
--    TripAdvisor etc.), criar tabela irma (ex.: empresa_avaliacoes_facebook)
--    em vez de generalizar esta — mantem o campo de atribuicao obrigatorio
--    por fonte, que muda de termos de uso conforme o provedor.

-- =====================================================================
-- FIM DO SCHEMA
-- =====================================================================

-- ---------------------------------------------------------------------
-- 15. EVENTOS DE PERFIL (visualizacoes e cliques WhatsApp) - alimenta o
--     painel do fornecedor com numeros reais (nao estava no schema original,
--     mas o proprio plano pede "painel com numeros concretos" - sem uma
--     tabela de eventos essas metricas nao teriam de onde vir).
-- ---------------------------------------------------------------------
-- os 4 valores de banner alimentam as metricas de "visualizacoes/cliques do
-- banner" no painel da empresa que contratou um banner_hero ou
-- banner_categoria (ver getPainelKpis) - separados dos eventos de perfil
-- pra nao misturar trafego organico do perfil com trafego vindo do anuncio.
CREATE TYPE tipo_evento_empresa AS ENUM (
    'visualizacao_perfil', 'clique_whatsapp',
    'visualizacao_banner_hero', 'clique_banner_hero',
    'visualizacao_banner_categoria', 'clique_banner_categoria'
);

CREATE TABLE empresa_eventos (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    tipo       tipo_evento_empresa NOT NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_empresa_eventos_empresa_tipo ON empresa_eventos(empresa_id, tipo, criado_em);

-- ---------------------------------------------------------------------
-- 16. PRODUTOS AFILIADOS ("Produtos para sua festa") - vitrine de fantasias
--     e acessorios curados manualmente, com link de afiliado pro Mercado
--     Livre. GetFesta nunca vende: so direciona o cliente pro anuncio de
--     verdade (ver lib/data/produtos-afiliados.ts). url_afiliado comeca
--     vazio ate a conta de afiliado ser aprovada - ate la, o botao "Ver no
--     Mercado Livre" usa url_produto mesmo (link comum, sem comissao).
-- ---------------------------------------------------------------------
CREATE TABLE produtos_afiliados (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug          VARCHAR(80) UNIQUE NOT NULL,
    nome          VARCHAR(160) NOT NULL,
    imagem_url    TEXT,                  -- NULL = cai no PlaceholderImg
    preco         NUMERIC(10,2) NOT NULL,
    categoria     VARCHAR(40) NOT NULL,  -- slug curado, ver lib/produtos-afiliados-constantes.ts
    tema          VARCHAR(60),           -- texto livre: "Sonic", "Frozen", "Halloween"...
    faixa_etaria  VARCHAR(20),           -- 'infantil' | 'adulto' | 'todos'
    url_produto   TEXT NOT NULL,         -- link comum do anuncio no Mercado Livre
    url_afiliado  TEXT,                  -- preenchido quando o link de afiliado existir
    destaque      BOOLEAN NOT NULL DEFAULT FALSE, -- curadoria manual pra "Mais procurados"
    ativo         BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_produtos_afiliados_categoria ON produtos_afiliados(categoria) WHERE ativo;
CREATE INDEX idx_produtos_afiliados_tema ON produtos_afiliados(tema) WHERE ativo;

CREATE TYPE tipo_evento_produto_afiliado AS ENUM ('visualizacao', 'clique');

CREATE TABLE produto_afiliado_eventos (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    produto_id UUID NOT NULL REFERENCES produtos_afiliados(id) ON DELETE CASCADE,
    tipo       tipo_evento_produto_afiliado NOT NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_produto_afiliado_eventos_produto_tipo ON produto_afiliado_eventos(produto_id, tipo, criado_em);

-- =====================================================================
-- PERMUTA B2B — troca de servicos entre empresas (idempotente)
-- =====================================================================
-- Rede fechada: so empresas veem. Cada acordo tem exatamente DUAS entregas
-- (permuta_entregas, ordem 1 e 2): a de cada empresa para a outra, cada uma
-- com data, confirmacao (check-in) e avaliacao proprias - e isso que permite
-- saber a qualquer momento quem ja fez o evento de quem.
-- Regras configuraveis pelo admin ficam em configuracoes_site, chave
-- 'permuta_config' (JSON - ver lib/permuta/config.ts).
-- Rodar com: npm run permuta:setup (aplica este arquivo; --demo cria dados de exemplo)

DO $$ BEGIN
  CREATE TYPE status_acordo_permuta AS ENUM ('proposta', 'em_execucao', 'concluido', 'recusado', 'cancelado', 'em_disputa');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE status_entrega_permuta AS ENUM ('agendada', 'confirmada', 'nao_realizada', 'em_disputa', 'cancelada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- o que a empresa oferece como "moeda" (servico + valor de mercado de referencia)
CREATE TABLE IF NOT EXISTS permuta_ofertas (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id        UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    categoria_id      INTEGER REFERENCES categorias(id),
    titulo            VARCHAR(120) NOT NULL,              -- ex: "Buffet infantil para 60 pessoas"
    descricao         TEXT,
    valor_referencia  NUMERIC(10,2) NOT NULL CHECK (valor_referencia >= 0),
    ativa             BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_permuta_ofertas_empresa ON permuta_ofertas(empresa_id) WHERE ativa;

-- categorias que a empresa busca em troca (alimenta o match)
CREATE TABLE IF NOT EXISTS permuta_buscas (
    empresa_id    UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    categoria_id  INTEGER NOT NULL REFERENCES categorias(id),
    PRIMARY KEY (empresa_id, categoria_id)
);

CREATE TABLE IF NOT EXISTS permuta_acordos (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proponente_id             UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    destinatario_id           UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    status                    status_acordo_permuta NOT NULL DEFAULT 'proposta',
    versao                    INTEGER NOT NULL DEFAULT 1,     -- sobe a cada contraproposta
    ultima_edicao_por         UUID REFERENCES empresas(usuario_id) ON DELETE SET NULL,
    assinado_proponente_em    TIMESTAMPTZ,
    assinado_destinatario_em  TIMESTAMPTZ,                     -- as duas preenchidas = em_execucao
    compensacao               TEXT,                            -- como a diferenca de valor foi compensada
    encerrado_por             UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    motivo_encerramento       TEXT,
    cancelado_fora_janela     BOOLEAN NOT NULL DEFAULT FALSE,  -- penaliza o nivel de quem cancelou
    disputa_aberta_por        UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    disputa_motivo            TEXT,
    disputa_resolucao         TEXT,
    criado_em                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em             TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (proponente_id <> destinatario_id)
);
CREATE INDEX IF NOT EXISTS idx_permuta_acordos_proponente ON permuta_acordos(proponente_id, status);
CREATE INDEX IF NOT EXISTS idx_permuta_acordos_destinatario ON permuta_acordos(destinatario_id, status);

CREATE TABLE IF NOT EXISTS permuta_entregas (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    acordo_id               UUID NOT NULL REFERENCES permuta_acordos(id) ON DELETE CASCADE,
    ordem                   SMALLINT NOT NULL CHECK (ordem IN (1, 2)),   -- 1 = entrega primeiro
    prestador_id            UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    beneficiario_id         UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    oferta_id               UUID REFERENCES permuta_ofertas(id) ON DELETE SET NULL,
    titulo                  VARCHAR(120) NOT NULL,        -- copia da oferta no momento do acordo
    escopo                  TEXT,
    valor_referencia        NUMERIC(10,2) NOT NULL DEFAULT 0,
    data_evento             DATE NOT NULL,
    local_evento            VARCHAR(160),
    status                  status_entrega_permuta NOT NULL DEFAULT 'agendada',
    confirmada_em           TIMESTAMPTZ,
    confirmacao_automatica  BOOLEAN NOT NULL DEFAULT FALSE,  -- beneficiario nao respondeu no prazo
    UNIQUE (acordo_id, ordem)
);
CREATE INDEX IF NOT EXISTS idx_permuta_entregas_prestador ON permuta_entregas(prestador_id);
CREATE INDEX IF NOT EXISTS idx_permuta_entregas_beneficiario ON permuta_entregas(beneficiario_id);

-- avaliacao de cada entrega, feita por quem recebeu o servico
CREATE TABLE IF NOT EXISTS permuta_avaliacoes (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entrega_id    UUID NOT NULL REFERENCES permuta_entregas(id) ON DELETE CASCADE,
    avaliador_id  UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    avaliado_id   UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nota          SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    pontual       BOOLEAN NOT NULL DEFAULT TRUE,
    comentario    TEXT,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (entrega_id, avaliador_id)
);
CREATE INDEX IF NOT EXISTS idx_permuta_avaliacoes_avaliado ON permuta_avaliacoes(avaliado_id);

-- chat do acordo; remetente NULL = mensagem do sistema (contraproposta, assinatura...)
CREATE TABLE IF NOT EXISTS permuta_mensagens (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    acordo_id     UUID NOT NULL REFERENCES permuta_acordos(id) ON DELETE CASCADE,
    remetente_id  UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    conteudo      TEXT NOT NULL,
    enviado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_permuta_mensagens_acordo ON permuta_mensagens(acordo_id, enviado_em);

-- controle manual do admin sobre a participacao de cada empresa
CREATE TABLE IF NOT EXISTS permuta_empresa_admin (
    empresa_id     UUID PRIMARY KEY REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nivel_manual   VARCHAR(5) CHECK (nivel_manual IN ('novo', 'c', 'b', 'a')),  -- NULL = calculado
    suspensa_ate   TIMESTAMPTZ,
    banida         BOOLEAN NOT NULL DEFAULT FALSE,
    observacao     TEXT,
    atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================================
-- PERMUTA B2B — adesão opcional (idempotente)
-- =====================================================================
-- Nem toda empresa quer trocar serviços: a participação na rede é opt-in.
-- Sem registro aqui (ou com ativa = FALSE) a empresa não aparece na vitrine,
-- não recebe nem envia propostas - mas continua vendo a seção Permutas com
-- a explicação e o botão para participar. Acordos já existentes continuam
-- quando a empresa pausa a participação.

CREATE TABLE IF NOT EXISTS permuta_participantes (
    empresa_id         UUID PRIMARY KEY REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    ativa              BOOLEAN NOT NULL DEFAULT TRUE,
    aceitou_regras_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
    pausada_em         TIMESTAMPTZ
);

-- empresas que já cadastraram ofertas antes da adesão existir entram como participantes
INSERT INTO permuta_participantes (empresa_id)
SELECT DISTINCT empresa_id FROM permuta_ofertas
ON CONFLICT (empresa_id) DO NOTHING;

-- =====================================================================
-- PERMUTA B2B — fotos da entrega indo para o portfólio (idempotente)
-- =====================================================================
-- Depois de confirmar uma entrega, quem RECEBEU o serviço pode enviar fotos
-- do evento e autorizar o uso no portfólio de quem prestou. Quem prestou
-- escolhe quais fotos entram na própria galeria (empresa_galeria) - os dois
-- lados consentem. empresa_galeria.origem_entrega_id marca a foto como
-- "evento real" vinda de uma permuta.

CREATE TABLE IF NOT EXISTS permuta_entrega_fotos (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entrega_id             UUID NOT NULL REFERENCES permuta_entregas(id) ON DELETE CASCADE,
    enviada_por            UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    url                    TEXT NOT NULL,                  -- data URI, mesmo padrão da galeria
    autorizada_portfolio   BOOLEAN NOT NULL DEFAULT FALSE,
    galeria_foto_id        UUID REFERENCES empresa_galeria(id) ON DELETE SET NULL,  -- preenchido quando entra na galeria
    criado_em              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_permuta_entrega_fotos_entrega ON permuta_entrega_fotos(entrega_id);

ALTER TABLE empresa_galeria ADD COLUMN IF NOT EXISTS origem_entrega_id UUID REFERENCES permuta_entregas(id) ON DELETE SET NULL;

-- =====================================================================
-- VAGAS — título opcional (idempotente)
-- =====================================================================
-- Nome livre que a empresa dá à vaga ("Mascote Bluey — aniversário da Maria")
-- pra ela e o profissional identificarem o evento sem abrir os detalhes.
-- Sem título, a interface continua mostrando a função (categoria).
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS titulo VARCHAR(80);

-- ---------------------------------------------------------------------
-- AVISOS POR WHATSAPP (migration 2026-10-10_whatsapp.sql)
-- ---------------------------------------------------------------------
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS whatsapp_avisos   BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS whatsapp_numero   VARCHAR(20);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS whatsapp_chat_id  VARCHAR(60);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS whatsapp_optin_em TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS whatsapp_fila (
    id          BIGSERIAL PRIMARY KEY,
    usuario_id  UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo        VARCHAR(40) NOT NULL,
    chave       VARCHAR(200) UNIQUE,          -- evita aviso repetido do mesmo fato
    texto       TEXT NOT NULL,
    status      VARCHAR(12) NOT NULL DEFAULT 'pendente', -- pendente | enviando | enviado | erro | cancelado
    tentativas  INTEGER NOT NULL DEFAULT 0,
    erro        TEXT,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    travado_em  TIMESTAMPTZ,
    enviado_em  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_whatsapp_fila_aberta ON whatsapp_fila(id) WHERE status IN ('pendente', 'enviando');
CREATE INDEX IF NOT EXISTS idx_whatsapp_fila_enviado_em ON whatsapp_fila(enviado_em) WHERE status = 'enviado';

-- vagas_vistas_em (migration 2026-10-11_vagas_vistas.sql)
ALTER TABLE profissionais ADD COLUMN IF NOT EXISTS vagas_vistas_em TIMESTAMPTZ NOT NULL DEFAULT now();

-- reforço de vagas abertas (migration 2026-11-04_vaga_reforco.sql)
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS reforcos_enviados INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS ultimo_reforco_em TIMESTAMPTZ;

-- reforço de pedidos com poucas respostas (migration 2026-11-05_pedido_reforco.sql)
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS reforcos_enviados INTEGER NOT NULL DEFAULT 0;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS ultimo_reforco_em TIMESTAMPTZ;

-- feedback dos usuários (migration 2026-11-06_feedbacks.sql)
CREATE TABLE IF NOT EXISTS feedbacks (
    id           BIGSERIAL PRIMARY KEY,
    usuario_id   UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    perfil       VARCHAR(20) NOT NULL,                 -- cliente | empresa | profissional
    tipo         VARCHAR(20) NOT NULL,                 -- sugestao | problema | elogio | avaliacao
    nota         SMALLINT CHECK (nota BETWEEN 1 AND 5),
    mensagem     TEXT,
    contexto     VARCHAR(40),                          -- pergunta rápida que originou (pedido_publicado...)
    pagina       VARCHAR(300),
    dispositivo  VARCHAR(20),                          -- celular | tablet | computador
    status       VARCHAR(20) NOT NULL DEFAULT 'novo',  -- novo | em_analise | feito | descartado
    nota_admin   TEXT,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status ON feedbacks(status, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_usuario ON feedbacks(usuario_id, criado_em DESC);

-- Pesquisa geral (pop-up de 0 a 10, por 1 mês): nota de recomendação e o que
-- a pessoa gostaria que a GetFesta tivesse. Idempotente.
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS nota_nps SMALLINT CHECK (nota_nps BETWEEN 0 AND 10);
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS desejo TEXT;

-- Quando o e-mail "seu Destaque da semana está acabando" foi enviado (um por
-- anúncio). Ver lib/destaques/aviso-renovacao.ts. Idempotente.
ALTER TABLE banners_categoria ADD COLUMN IF NOT EXISTS aviso_renovacao_em TIMESTAMPTZ;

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

-- Profissionais avaliam as empresas com quem trabalharam (vaga em que foram
-- selecionados, depois do evento). Só profissionais veem; a empresa não.
-- Ver lib/data/avaliacoes-empresa.ts. Idempotente.
CREATE TABLE IF NOT EXISTS avaliacoes_empresa_profissional (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vaga_id             UUID NOT NULL REFERENCES vagas_profissionais(id) ON DELETE CASCADE,
    empresa_id          UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    profissional_id     UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    categoria_nome      VARCHAR(80),          -- função na vaga, para o rótulo anônimo
    nota                SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    pagou               BOOLEAN,
    briefing            BOOLEAN,
    respeito            BOOLEAN,
    horario             BOOLEAN,
    trabalharia_de_novo BOOLEAN,
    comentario          VARCHAR(1000),
    oculto              BOOLEAN NOT NULL DEFAULT FALSE,  -- admin escondeu o comentário
    criado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (vaga_id, profissional_id)
);
CREATE INDEX IF NOT EXISTS idx_aval_empresa_prof_empresa ON avaliacoes_empresa_profissional(empresa_id, criado_em DESC);

-- Notificações push do app (PWA). Um registro por aparelho/navegador que
-- autorizou as notificações; o mesmo usuário pode ter vários.
CREATE TABLE IF NOT EXISTS push_inscricoes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id      UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    endpoint        TEXT NOT NULL UNIQUE,
    p256dh          TEXT NOT NULL,
    auth            TEXT NOT NULL,
    user_agent      VARCHAR(300),
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultimo_envio_em TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_push_inscricoes_usuario ON push_inscricoes(usuario_id);

-- Endereço completo do evento da vaga. Só a empresa e o(s) profissional(is)
-- selecionado(s) veem; a página pública mostra só cidade/bairro.
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS endereco VARCHAR(300);
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS endereco_instrucoes VARCHAR(500);

-- Anúncios pagos também no blog (abaixo de "Leia também" nos artigos).
ALTER TABLE anuncios ALTER COLUMN locais SET DEFAULT '{home,painel_cliente,painel_empresa,painel_profissional,blog}';
UPDATE anuncios SET locais = array_append(locais, 'blog') WHERE NOT ('blog' = ANY(locais));

-- Contratos personalizados da empresa (fase 1: montar, editar, baixar em PDF).

-- Dados da empresa que entram no contrato (razão social, CNPJ e logo vêm do perfil).
CREATE TABLE IF NOT EXISTS contrato_empresa_dados (
    empresa_id     UUID PRIMARY KEY REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    endereco       VARCHAR(300),
    representante  VARCHAR(120),
    pagamento_info VARCHAR(400),   -- ex: chave Pix, banco/agência/conta
    foro           VARCHAR(120),   -- ex: Araruama, RJ
    atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "Meus modelos": cláusulas que a empresa salvou para reaproveitar.
CREATE TABLE IF NOT EXISTS contrato_modelos (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome       VARCHAR(120) NOT NULL,
    categoria  VARCHAR(30) NOT NULL DEFAULT 'generico',
    clausulas  JSONB NOT NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contrato_modelos_empresa ON contrato_modelos(empresa_id);

CREATE TABLE IF NOT EXISTS contratos (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id    UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    titulo        VARCHAR(180) NOT NULL,
    categoria     VARCHAR(30) NOT NULL DEFAULT 'generico',
    status        VARCHAR(12) NOT NULL DEFAULT 'rascunho',  -- rascunho / enviado / assinado
    dados         JSONB NOT NULL DEFAULT '{}',              -- cliente, evento, valores
    clausulas     JSONB NOT NULL,                           -- [{id, titulo, texto}]
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contratos_empresa ON contratos(empresa_id, criado_em DESC);

ALTER TABLE contratos
    ADD COLUMN IF NOT EXISTS token_assinatura VARCHAR(48),
    ADD COLUMN IF NOT EXISTS token_expira_em  TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS assinado_em      TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS assinatura       JSONB;   -- nome, cpf, ip, user agent, hash do conteúdo

CREATE UNIQUE INDEX IF NOT EXISTS idx_contratos_token_assinatura
    ON contratos(token_assinatura) WHERE token_assinatura IS NOT NULL;

CREATE TABLE IF NOT EXISTS contrato_codigos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contrato_id UUID NOT NULL REFERENCES contratos(id) ON DELETE CASCADE,
    codigo_hash VARCHAR(64) NOT NULL,
    canal       VARCHAR(10) NOT NULL,           -- whatsapp / email
    expira_em   TIMESTAMPTZ NOT NULL,
    tentativas  INT NOT NULL DEFAULT 0,
    usado_em    TIMESTAMPTZ,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contrato_codigos_contrato ON contrato_codigos(contrato_id, criado_em DESC);

CREATE TABLE IF NOT EXISTS contrato_eventos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contrato_id UUID NOT NULL REFERENCES contratos(id) ON DELETE CASCADE,
    tipo        VARCHAR(20) NOT NULL,           -- codigo_enviado / codigo_errado / acesso / assinado
    ip          VARCHAR(64),
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contrato_eventos_contrato ON contrato_eventos(contrato_id, criado_em DESC);
-- Auditoria das conversoes de tipo de conta feitas pelo admin
-- (hoje: cliente -> profissional). Guarda um retrato do perfil antigo.
CREATE TABLE IF NOT EXISTS conversoes_conta (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id  UUID NOT NULL,
    de_tipo     VARCHAR(20) NOT NULL,
    para_tipo   VARCHAR(20) NOT NULL,
    admin_id    UUID,
    dados       JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_conversoes_conta_usuario ON conversoes_conta(usuario_id);


-- ---------------------------------------------------------------------
-- PROPOSTAS COMERCIAIS (orcamento editavel da empresa)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS propostas (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id    UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    titulo        VARCHAR(180) NOT NULL,
    categoria     VARCHAR(30) NOT NULL DEFAULT 'generico',
    status        VARCHAR(12) NOT NULL DEFAULT 'rascunho',  -- rascunho / enviada / aceita / recusada
    dados         JSONB NOT NULL DEFAULT '{}',              -- cliente, evento, desconto, sinal, validade
    itens         JSONB NOT NULL DEFAULT '[]',              -- [{id, descricao, quantidade, valorUnit}]
    secoes        JSONB NOT NULL DEFAULT '[]',              -- [{id, titulo, texto}]
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_propostas_empresa ON propostas(empresa_id, criado_em DESC);

-- Preferências de alerta de vagas do profissional (migration 2026-12-21_alertas_vagas.sql)
-- Sem linha = comportamento de antes (todas as vagas do estado, os dois canais).
CREATE TABLE IF NOT EXISTS profissional_alertas (
    profissional_id UUID PRIMARY KEY REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    cidades         INTEGER[] NOT NULL DEFAULT '{}',   -- vazio = todas as cidades do estado
    valor_minimo    NUMERIC(10,2),                     -- NULL = qualquer valor (vaga "a combinar" sempre avisa)
    via_whatsapp    BOOLEAN NOT NULL DEFAULT TRUE,
    via_push        BOOLEAN NOT NULL DEFAULT TRUE,
    atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Proposta fase B: link público, aceite online e contrato gerado (migration 2026-12-21_propostas_aceite.sql)
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS token         VARCHAR(48);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS visualizada_em TIMESTAMPTZ;          -- 1ª vez que o cliente abriu o link
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS aceita_em     TIMESTAMPTZ;
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS aceite        JSONB;                 -- {nome, ip, userAgent, hash}
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS recusada_em   TIMESTAMPTZ;
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS recusa_motivo VARCHAR(300);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS contrato_id   UUID REFERENCES contratos(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_propostas_token ON propostas(token) WHERE token IS NOT NULL;

-- Motivos rápidos da avaliação do profissional (migration 2026-12-22_avaliacao_motivos.sql)
ALTER TABLE avaliacoes_profissional ADD COLUMN IF NOT EXISTS motivos TEXT[] NOT NULL DEFAULT '{}';

-- Modelos de vaga da empresa (migration 2026-12-23_vaga_modelos.sql)
CREATE TABLE IF NOT EXISTS vaga_modelos (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome       VARCHAR(80) NOT NULL,
    dados      JSONB NOT NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_vaga_modelos_empresa ON vaga_modelos(empresa_id, criado_em DESC);

-- Aceite eletrônico da empresa no contrato (migration 2026-12-29_contrato_aceite_empresa.sql)
ALTER TABLE contratos ADD COLUMN IF NOT EXISTS aceite_empresa JSONB;

-- Funil da empresa: pedido->proposta, freelas, recebimentos e catálogo (migration 2026-12-30_funil_empresa.sql)
-- 1) Proposta criada a partir de um pedido de cliente (uma por pedido e empresa)
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS pedido_id UUID REFERENCES pedidos(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_propostas_empresa_pedido ON propostas(empresa_id, pedido_id) WHERE pedido_id IS NOT NULL;

-- 2) Meus freelas (profissionais favoritos da empresa) e convites para vagas
CREATE TABLE IF NOT EXISTS empresa_freelas (
    empresa_id      UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    profissional_id UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (empresa_id, profissional_id)
);
CREATE TABLE IF NOT EXISTS vaga_convites (
    vaga_id         UUID NOT NULL REFERENCES vagas_profissionais(id) ON DELETE CASCADE,
    profissional_id UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (vaga_id, profissional_id)
);

-- 3) Controle de recebimentos: sinal e restante do contrato marcados como recebidos
ALTER TABLE contratos ADD COLUMN IF NOT EXISTS sinal_recebido_em TIMESTAMPTZ;
ALTER TABLE contratos ADD COLUMN IF NOT EXISTS restante_recebido_em TIMESTAMPTZ;

-- 4) Catálogo de serviços e preços da empresa (planos Light e Completo)
CREATE TABLE IF NOT EXISTS empresa_catalogo (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome       VARCHAR(120) NOT NULL,
    preco      NUMERIC(10,2),
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_empresa_catalogo_empresa ON empresa_catalogo(empresa_id, nome);
