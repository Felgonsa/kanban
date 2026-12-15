# Kanban

Quadro de acompanhamento de veículos na oficina (React + Express + Postgres).

## Rodar

- Backend: `iniciar_backend.bat` → http://localhost:5000
- Frontend: `iniciar_frontend.bat` → http://localhost:3000

## Cadastro do card

Campos do **Novo card** (e da edição):

| Campo | Regra |
|---|---|
| Cliente | obrigatório |
| Corretor | opcional |
| Placa | obrigatória, formato `XXX-XXXX` (letras/números; a máscara aplica maiúsculas e hífen) |
| Seguradora | obrigatória na criação: **Allianz, HDI, Yelum, Porto, Particular, Azul, Itaú** |
| Veículo | obrigatório (usado na mensagem do WhatsApp) |
| Telefone | opcional |
| Previsão | obrigatória |
| Seção | obrigatória (coluna do quadro) |

Na **edição** valem as mesmas regras de placa. As colunas `fluxo.corretor` e
`fluxo.seguradora` são novas; a seguradora dos cards antigos foi preenchida a partir
do início do nome do cliente (quando batia com uma das sete opções).

## Corretores

A aba **Corretores** (menu superior) permite cadastrar cada corretor com **nome** e
**WhatsApp**:

- O nome é único (comparação sem diferenciar maiúsculas/minúsculas).
- No cadastro/edição do card, o campo Corretor é uma **lista suspensa** com os
  nomes cadastrados, igual à seguradora, incluindo a opção **Sem corretor**.
- Cards antigos com um corretor que ainda não foi cadastrado mantêm o valor atual
  na lista, marcado como **“(não cadastrado)”**.
- O card guarda apenas o nome em `fluxo.corretor`; o telefone é obtido pelo nome
  na tabela `corretores`.
- Ao **renomear** um corretor, os cards com o nome antigo são atualizados.
- Ao **excluir**, os cards mantêm o nome, mas deixam de ter telefone para aviso.

Tabela criada no banco:

```sql
CREATE TABLE corretores (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX corretores_nome_lower_idx ON corretores (lower(nome));
```

## Termo de quitação

Cada card tem um botão de **documento** (ao lado do check de entrega) que abre a
tela de impressão. Cards já concluídos têm o mesmo botão na coluna **Termo** da aba
**Veículos Concluídos**.

- **Yelum** usa o modelo Yelum (Yelum / Indiana / Aliro).
- **Porto** não usa modelo: o app avisa que o termo é gerado no site deles.
- **Demais seguradoras** (Allianz, HDI, Azul, Itaú, Particular) usam o modelo Allianz,
  e o texto sai com o nome da seguradora do próprio card (ex.: `HDI SEGUROS`).
- A impressão é feita pelo **próprio navegador** (`Imprimir / Salvar em PDF`), em
  A4. A assinatura continua sendo à mão no papel.
- Antes de imprimir, a tela avisa quais campos ainda estão vazios.
- **Segurado** e **Terceiro** são opcionais. Sem segurado preenchido, o termo usa o
  nome do cliente do card.

Os dados do termo fazem parte do **cadastro e da edição do card**, no bloco
recolhível **Dados do termo (opcional)**. São opcionais: o card funciona sem eles,
mas o termo sai completo quando estão preenchidos. O card do Kanban continua
mostrando só cliente, veículo, seguradora, corretor, telefone, placa e previsão.
Na tela de impressão, **Editar dados** abre esse mesmo formulário já com o bloco
do termo aberto.

Os dados ficam salvos no próprio card (colunas em `fluxo`):

| Campo | Coluna |
|---|---|
| Segurado (padrão: cliente) | `segurado` |
| Marca | `marca` |
| Nº do sinistro | `sinistro` |
| Chassi | `chassi` |
| Cor | `cor` |
| Ano | `ano` |
| Franquia | `franquia` (numérico) |
| Data da ocorrência | `data_ocorrencia` |
| CPF | `cpf` (só dígitos) |
| Terceiro | `terceiro` |

Endpoints usados pela tela:

- `GET /api/fluxos/:id` — card completo, inclusive os dados do termo.
- `POST /api/fluxos` e `PUT /api/fluxos/:id` — salvam o card junto com os dados do
  termo. Quando o corpo não traz esses campos (arrastar só o status, por exemplo),
  os dados do termo permanecem como estavam.

Colunas criadas na tabela `fluxo`:

```sql
ALTER TABLE fluxo
  ADD COLUMN IF NOT EXISTS segurado VARCHAR(120),
  ADD COLUMN IF NOT EXISTS marca VARCHAR(40),
  ADD COLUMN IF NOT EXISTS sinistro VARCHAR(50),
  ADD COLUMN IF NOT EXISTS chassi VARCHAR(30),
  ADD COLUMN IF NOT EXISTS cor VARCHAR(40),
  ADD COLUMN IF NOT EXISTS ano SMALLINT,
  ADD COLUMN IF NOT EXISTS franquia NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS data_ocorrencia DATE,
  ADD COLUMN IF NOT EXISTS cpf VARCHAR(14),
  ADD COLUMN IF NOT EXISTS terceiro VARCHAR(120);
```

As logos/modelos ficam em `frontend/public/termos/` e o layout em
`frontend/src/Termo.js` + `frontend/src/Termo.css`.

## Telefone do cliente e aviso por WhatsApp

- Cada card pode ter um **telefone opcional** (cadastro e edição), digitado com a
  máscara `(xx)xxxxx-xxxx` (fixo de 8 dígitos vira `(xx)xxxx-xxxx`). O número é salvo
  apenas com dígitos na coluna `fluxo.telefone` e aparece no card com ícone de WhatsApp.
- Ao **criar um card**, depois de salvar, o app já abre o popup com a mensagem da
  seção escolhida (editável, com **Enviar** / **Não enviar**).
- Ao **mover um card de coluna** (arrastando ou trocando a coluna no modal de edição),
  o app abre o mesmo popup:
  - **Enviar** → envia a mensagem (editável no popup) para o cliente.
  - **Não enviar** → o card permanece na nova coluna e nada é enviado.
- Ao **concluir o veículo** (botão de check), depois de informar a data de entrega,
  o mesmo popup aparece com o aviso de que o carro está pronto para retirar.
- Se o card tiver um **corretor cadastrado com telefone**, o popup mostra a opção
  **Enviar também para o corretor**. Ao marcar, aparece logo abaixo a mensagem que
  será enviada ao corretor, também editável antes do envio.
- Se o cliente não tiver telefone mas o corretor tiver, o popup abre já com o
  corretor selecionado (a mensagem do cliente fica indisponível).
- Se não houver telefone nem do cliente nem do corretor, o card apenas é
  criado/movido/concluído (um aviso discreto é exibido).

### Mensagens padrão

O texto muda conforme a etapa (editável no popup antes de enviar):

| Etapa | Mensagem |
|---|---|
| Aguardando peças | `Seu veículo {carro}, placa {placa} está na oficina aguardando as peças necessárias para o reparo. Avisaremos assim que o serviço começar.` |
| Aguardando peça (rodando) | `... está aguardando a chegada das peças para o reparo. Avisaremos assim que o serviço começar.` |
| Liberados para agendamento | `As peças do seu veículo {carro}, placa {placa} chegaram e em breve entraremos em contato para agendar o serviço.` |
| Agendados | `... está agendado para o dia {previsão}.` |
| Em reparos | `... está em reparo aqui na oficina. Avisaremos assim que estiver pronto.` |
| Concluído | `... está pronto para ser retirado. Pode passar na oficina para buscar — estamos à disposição!` |

Todas começam com `Olá, {primeiro nome}!`. Os textos ficam em `MENSAGENS_ETAPA`
no arquivo `frontend/src/Todo.js`.

### Configuração (`backend/.env`)

```
EVOLUTION_API_URL=http://127.0.0.1:8080
EVOLUTION_API_KEY=<chave global da Evolution API>
EVOLUTION_INSTANCE=oficina
```

O envio passa pelo backend, que chama a Evolution API:

- `POST /api/fluxos/:id/whatsapp` com
  `{ "mensagem": "...", "enviarCorretor": true, "mensagemCorretor": "..." }`
  (`enviarCorretor` e `mensagemCorretor` são opcionais).
- O backend busca os telefones no banco e envia para `55 + DDD + número`.
- A resposta informa o resultado de cada destinatário em `cliente` e `corretor`
  (`enviado`, `numero` e, em caso de falha, `erro`).

Se a Evolution API estiver fora do ar ou o WhatsApp desconectado, o card continua
movido e o app mostra o motivo da falha no envio.
