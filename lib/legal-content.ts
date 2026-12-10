/** Conteudo padrao (fallback) da Politica de Privacidade e dos Termos de Uso -
 * usado ate o admin editar em /admin/legal (fica salvo em configuracoes_site,
 * mesma tabela generica de config do site). Convencao de marcacao simples,
 * renderizada por components/ConteudoLegal.tsx: "## " = titulo de secao,
 * "- " = item de lista, "**texto**" = negrito, linha em branco = paragrafo novo. */

export const POLITICA_PRIVACIDADE_PADRAO = `## 1. Quem somos

O GetFesta é uma plataforma online que conecta clientes a fornecedores de festas e eventos. Somos responsáveis pelo tratamento dos dados pessoais coletados através desta plataforma, nos termos da Lei nº 13.709/2018 (Lei Geral de Proteção de Dados — LGPD).

Canal de contato para assuntos de privacidade: **contato@getfesta.com.br**

## 2. Quais dados coletamos

- Nome, e-mail, telefone, cidade e bairro
- CNPJ, no caso de cadastro de empresas
- Fotos, descrição e categorias de atuação que a própria empresa ou profissional opta por publicar em seu perfil
- Dados do contratante informados por uma empresa ao montar um contrato na plataforma: nome, CPF, WhatsApp, e-mail, endereço, data e local do evento e valores combinados
- Dados de assinatura eletrônica de contratos: nome, CPF, data e hora, endereço IP e dados do navegador de quem assina
- Dados do programa de moedas e ranking: histórico de moedas, link de publicações do Instagram enviadas para análise e código de indicação
- Um código criptografado (hash) derivado do endereço IP no cadastro, usado só para detectar indicações falsas

## 3. Dados sensíveis de profissionais

Perfis de profissionais de evento (ator/atriz, animador, entre outros) podem incluir dados como altura, peso e manequim, usados exclusivamente para caracterização de personagem, sempre mediante consentimento específico no cadastro. Esses dados só são exibidos para empresas autenticadas — nunca para o cliente final — e o profissional pode ocultá-los a qualquer momento.

## 4. Para que usamos seus dados

- Criar e manter seu cadastro na plataforma — execução de contrato
- Conectar clientes e fornecedores e exibir perfis e pedidos publicamente — execução de contrato
- Liberar dados de contato (telefone/Instagram) quando uma empresa manifesta interesse em um pedido — execução de contrato
- Enviar comunicações sobre o seu cadastro, como confirmação de e-mail e notificações — execução de contrato
- Prevenir fraudes e uso indevido da plataforma — legítimo interesse
- Cumprir obrigações legais, quando aplicável — cumprimento de obrigação legal

## 5. Liberação de contato

Telefone e Instagram de uma empresa só são exibidos ao cliente depois que essa empresa manifesta interesse em um pedido específico daquele cliente. Antes disso, essas informações permanecem ocultas.

## 6. Contratos e assinatura eletrônica

Empresas podem usar a GetFesta para montar contratos com seus clientes e coletar a assinatura online. Nesses contratos, a empresa decide quais dados do cliente informar e é a responsável por ter motivo legítimo para usá-los; a GetFesta atua como ferramenta, armazenando e processando esses dados em nome da empresa.

O contrato não fica público. O link de assinatura só mostra o contrato depois que o cliente confirma um código de 6 dígitos, enviado ao WhatsApp ou e-mail informado no contrato, e o próprio CPF. O código vale por poucos minutos, é guardado apenas de forma criptografada e o link expira em 7 dias.

Ao assinar, guardamos nome, CPF, data e hora, endereço IP, dados do navegador e uma impressão digital do texto do contrato. Essas informações servem como prova da assinatura (execução de contrato e exercício regular de direitos) e aparecem na folha de assinatura do PDF, com o CPF parcialmente ocultado. Um contrato assinado não pode ser alterado nem excluído, para preservar a prova. Os dados do contrato ficam acessíveis apenas à empresa que o criou e a quem assinou.

## 7. Programa de moedas e ranking

Quem participa do programa de moedas da GetFesta tem o histórico de moedas, as indicações e as publicações enviadas registrados para calcular níveis, rankings e prêmios. O ranking exibe apenas o primeiro nome e a posição de cada participante, para usuários logados, nunca e-mail, telefone ou outros dados de contato. Para evitar fraudes, comparamos um código criptografado (hash) do endereço IP no cadastro; o endereço IP em si não é exibido a ninguém. Moedas de contas suspeitas podem ser revisadas, estornadas ou bloqueadas.

## 8. Com quem compartilhamos seus dados

Seu nome, bairro e fotos ficam visíveis publicamente no site como parte do seu perfil, pois essa é a finalidade da plataforma. E-mail, telefone e CNPJ não são exibidos publicamente, exceto se você optar por incluí-los na descrição do seu perfil.

Não vendemos dados pessoais a terceiros. Podemos compartilhar dados com fornecedores que nos ajudam a operar o site (por exemplo, hospedagem, envio de e-mail, envio de mensagens por WhatsApp, como o código de assinatura, e processamento de pagamento), sempre limitado ao necessário para o funcionamento do serviço.

## 9. Por quanto tempo guardamos seus dados

Mantemos seus dados enquanto sua conta estiver ativa na plataforma. Caso solicite a exclusão da conta, removemos os dados em até 30 dias, exceto informações que sejamos obrigados a manter por lei ou que sirvam de prova de contratos já assinados.

## 10. Seus direitos

Nos termos do Art. 18 da LGPD, você pode a qualquer momento solicitar:

- Confirmação de que tratamos seus dados
- Acesso aos seus dados
- Correção de dados incompletos ou desatualizados
- Exclusão dos seus dados
- Informação sobre com quem compartilhamos seus dados
- Revogação do consentimento dado

Para exercer qualquer um desses direitos, escreva para **contato@getfesta.com.br**.

## 11. Segurança

Adotamos medidas técnicas e administrativas razoáveis para proteger seus dados contra acessos não autorizados e situações de uso indevido.

## 12. Cookies

Utilizamos cookies para o funcionamento do site e, quando você autoriza, para fins de análise de uso. Você pode gerenciar suas preferências de cookies a qualquer momento pelo botão "Preferências de cookies" no rodapé do site.

## 13. Alterações desta política

Podemos atualizar esta política periodicamente. A data da última atualização está sempre indicada no topo do documento.`;

export const TERMOS_USO_PADRAO = `## 1. Aceitação dos termos

Ao se cadastrar na GetFesta, você declara que leu, entendeu e concorda com estes Termos de Uso e com a Política de Privacidade.

## 2. O que é a GetFesta

A GetFesta é uma plataforma de conexão entre clientes que buscam serviços para festas e eventos e empresas fornecedoras independentes (buffets, casas de festa, decoração, animação e demais categorias listadas na plataforma).

## 3. A GetFesta não é parte na contratação

A GetFesta apenas facilita o contato entre clientes e fornecedores. A GetFesta não é empregadora, contratante, intermediária financeira nem parte no contrato de prestação de serviço eventualmente firmado entre cliente e fornecedor, e não garante a qualidade, a pontualidade ou o cumprimento do serviço contratado. Cada empresa e profissional listado é um prestador independente, responsável pelos próprios serviços, obrigações fiscais e trabalhistas.

A GetFesta também não se responsabiliza por negociações, contratos ou eventuais problemas ocorridos diretamente entre o prestador cadastrado e os contratantes de seus serviços.

## 4. Publicação de pedidos

Clientes podem publicar pedidos de serviço sem necessidade de cadastro. Dados de contato (telefone/e-mail) não podem ser incluídos em descrições ou mensagens antes da liberação de contato pela plataforma — esse tipo de conteúdo pode ser removido ou mascarado automaticamente.

## 5. Cadastro de empresas e profissionais

O cadastro de empresas exige CNPJ ativo. A GetFesta pode validar automaticamente a situação cadastral do CNPJ informado. Perfis de fornecedores criados a partir de dados públicos (cadastro assistido) são sinalizados como não confirmados até que a empresa reivindique o próprio perfil.

## 6. Conteúdo enviado (fotos e informações)

Ao enviar fotos e demais conteúdos para o seu perfil, você declara e garante que é titular dos direitos sobre as imagens enviadas, ou possui autorização válida das pessoas retratadas para utilizá-las e publicá-las nesta plataforma, e que as imagens não violam direitos de terceiros, incluindo direito de imagem, direitos autorais ou marcas registradas.

A GetFesta atua apenas como uma plataforma de divulgação e não se responsabiliza pela veracidade das informações ou pela regularidade do uso das imagens enviadas pelos prestadores cadastrados. A responsabilidade pelo conteúdo publicado é exclusiva de quem o enviou.

Caso alguém identifique uma foto publicada na plataforma sem a devida autorização, deve entrar em contato imediatamente pelo e-mail **contato@getfesta.com.br**, informando o link do perfil e a foto em questão. Após análise, a GetFesta irá notificar o prestador responsável e remover o conteúdo indicado, caso a reclamação seja procedente.

## 7. Condutas proibidas

Não é permitido publicar conteúdo que seja ofensivo, discriminatório, falso, ou que viole direitos de terceiros.

## 8. Contratos e assinatura eletrônica

A GetFesta oferece às empresas uma ferramenta para montar contratos a partir de modelos, baixá-los em PDF e coletar a assinatura do cliente online. Os modelos são apenas uma referência: a GetFesta não presta assessoria jurídica, não garante que o texto atenda a cada situação e recomenda a revisão por um advogado. O conteúdo final, as cláusulas e a veracidade dos dados são de responsabilidade exclusiva da empresa que cria o contrato, assim como a de ter autorização para usar os dados pessoais do cliente.

A GetFesta não é parte desses contratos. A assinatura online é uma assinatura eletrônica simples (Lei nº 14.063/2020), que não usa certificado digital ICP-Brasil. Ao usar a ferramenta, empresa e cliente aceitam o registro eletrônico (confirmação por código, CPF, data, hora, IP e impressão digital do documento) como meio de prova da assinatura, nos termos do art. 10, § 2º, da Medida Provisória nº 2.200-2/2001. A GetFesta não garante a aceitação desse meio de prova em situações que exijam forma especial ou assinatura certificada.

Depois de assinado, o contrato não pode mais ser alterado nem excluído. A empresa não pode usar o código de confirmação para assinar no lugar do cliente; quando ela gera o código e o repassa ao cliente, isso fica registrado na folha de assinatura. A quantidade de contratos que podem ser criados por mês depende do plano da empresa.

## 9. Programa de moedas e ranking

O programa de moedas da GetFesta (a "Guilda GetFesta") premia quem ajuda a divulgar a plataforma, por exemplo indicando novos cadastros, compartilhando vagas e publicando sobre a GetFesta no Instagram. As moedas não têm valor em dinheiro, não podem ser trocadas, vendidas ou transferidas e servem apenas para níveis, rankings e premiações definidos pela GetFesta.

Os prêmios, os períodos (mensal e trimestral) e as regras de pontuação, incluindo limites diários e mensais, carência de liberação e requisitos mínimos, estão descritos na página do programa e na página de dúvidas e podem ser alterados com divulgação no site. Contas criadas a partir de 09/12/2026 precisam confirmar o e-mail para pontuar.

Não são permitidas fraudes, como cadastros falsos ou repetidos, indicações da própria rede, publicações que não correspondam ao informado ou qualquer tentativa de burlar os limites. A GetFesta pode revisar, recusar, estornar moedas, bloquear a participação e remover o participante do ranking e dos prêmios, sem aviso prévio. As publicações enviadas para análise podem ser aprovadas ou recusadas manualmente.

## 10. Planos e cobrança

Alguns recursos para fornecedores são pagos por assinatura mensal ou anual, conforme o plano escolhido no cadastro. Períodos promocionais de acesso gratuito, quando oferecidos, têm data de início e término informadas no momento da adesão.

## 11. Suspensão e cancelamento

A GetFesta pode suspender ou remover cadastros que violem estes termos, sem aviso prévio, em casos de denúncias fundamentadas ou uso indevido da plataforma.

## 12. Alterações destes termos

Podemos atualizar estes Termos periodicamente. O uso continuado da plataforma após alterações implica concordância com a nova versão.

## 13. Foro

Fica eleito o foro do domicílio do usuário para dirimir eventuais controvérsias decorrentes destes Termos, conforme previsto no Código de Defesa do Consumidor.

## 14. Contato

Dúvidas sobre estes termos podem ser enviadas através dos canais de contato disponíveis no site.`;
