# 🎬 Cinema Ticket Reservation API

## 📋 Visão Geral

Esta é uma API robusta para gerenciamento de reservas de ingressos de cinema, projetada para lidar com alta concorrência. A solução permite que administradores criem sessões e filmes, e que clientes visualizem assentos, façam reservas temporárias e confirmem a compra.

O principal diferencial técnico é a implementação de **Bloqueio Otimista e Distribuído** para garantir que o mesmo assento nunca seja vendido para duas pessoas simultaneamente, mesmo sob carga elevada.

---

## 🛠 Tecnologias Escolhidas

| Tecnologia | Função | Justificativa |
|------------|--------|---------------|
| **NestJS (Node.js)** | Backend Framework | Arquitetura modular, injeção de dependência e suporte nativo a TypeScript, facilitando a escalabilidade e manutenção. |
| **PostgreSQL** | Banco de Dados | Confiabilidade ACID é crucial para dados transacionais (vendas e reservas). |
| **TypeORM** | ORM | Facilita a modelagem de dados e gerenciamento de migrações e seeds. |
| **Redis** | Cache & Lock | Escolhido pela velocidade (in-memory). Utilizado para implementar o **Distributed Lock** (controle de concorrência nos assentos) e cache de dados voláteis. |
| **RabbitMQ** | Mensageria | Desacopla o processo de reserva do envio de notificações. Garante que a API responda rápido enquanto o email é processado em background. |
| **Docker** | Containerização | Garante que o ambiente de desenvolvimento seja idêntico para todos os desenvolvedores e simplifica o deploy. |
| **Mailpit** | SMTP Mock | Ferramenta local para simular envio de emails e visualizar a caixa de entrada durante o desenvolvimento. |
| **Winston** | Logging | Logs estruturados em JSON para facilitar a ingestão em ferramentas de monitoramento (CloudWatch/Datadog). |

---

## 🚀 Como Executar

### Pré-requisitos

* Docker e Docker Compose instalados.
* Node.js (opcional, apenas se quiser rodar scripts locais fora do container).

### 1. Subir o ambiente

O projeto utiliza Docker Compose para orquestrar API, Banco, Redis e RabbitMQ.

```bash
# Na raiz do projeto
docker-compose up --build -d
```

### 2. Popular dados iniciais (Seed)

O sistema possui migrações que criam a estrutura e um *Seed* que popula usuários (Admin/Cliente), salas e sessões iniciais.

```bash
# Execute as migrações e o seed dentro do container da API
docker exec -it api pnpm run migration:run
```

*Isso criará os usuários padrão e as tabelas necessárias.*

### 3. Acessar Serviços Auxiliares

* **API:** <http://localhost:3000>
* **Mailpit (Emails):** <http://localhost:8025>
* **RabbitMQ Admin:** <http://localhost:15672> (User: `user`, Pass: `password`)
* **Redis Commander:** <http://localhost:8081>

---

## 🧠 Estratégias Implementadas

### 🛡️ Resolução de Race Conditions (Concorrência)

Para evitar que dois usuários reservem o mesmo assento ao mesmo tempo, implementamos um **Distributed Lock** com Redis.

* Utilizamos o comando `SET key value EX 30 NX`.
* **NX (Not Exists):** Garante que a chave só seja gravada se ela ainda não existir. Se dois processos tentarem gravar ao mesmo tempo, o Redis (que é single-threaded) aceitará apenas um. O segundo receberá falha.
* **Atomicidade:** A operação ocorre fora do banco de dados relacional

### 🔭 Observabilidade e Rastreabilidade

* **Logging Interceptor:** Todas as requisições passam por um interceptador global que registra: Método, URL, Status Code, Tempo de Resposta (duração) e IP.
* **Request ID:** Cada requisição recebe um UUID único, permitindo rastrear o fluxo completo (Logs -> Erro -> Banco) em ambientes distribuídos.

### 🚨 Padronização de Erros (Error Handling)

Implementei um **Global Exception Filter** e um catálogo de erros (`APP_ERRORS`).

* Em vez de retornar mensagens genéricas, a API retorna códigos de erro padronizados (Ex: `RM-001` para sala não encontrada, `ST-003` para assento bloqueado).
* Isso facilita para o Frontend exibir mensagens traduzidas e específicas para cada cenário de falha.

### 🔄 Coordenação entre Instâncias

Como o bloqueio é feito no Redis (serviço externo à API), múltiplas instâncias da aplicação Node.js compartilham o mesmo estado de bloqueio. Isso permite escalar a API horizontalmente sem perder a integridade dos dados.

### 🚫 Prevenção de Deadlocks

* **TTL (Time-to-Live):** Todo bloqueio de assento tem um tempo de expiração automático (30 segundos). Se o servidor cair ou o processo travar durante uma reserva, o Redis libera o assento automaticamente, evitando que ele fique preso para sempre.

---

## 🔌 Endpoints da API (Exemplos)

### 1. Autenticação (Login)

**POST** `/auth/login`

```json
{
  "email": "admin@cinema.com",
  "password": "123456"
}
```

*Nota: Utilize também `cliente@gmail.com` para testar o fluxo de usuário comum.*
*Retorna o `access_token` necessário para as requisições abaixo.*

### 2. Criar Sessão (Apenas Admin)

**POST** `/sessions`

```json
{
  "movieTitle": "Matrix 5",
  "roomId": "uuid-da-sala",
  "startsAt": "2024-12-25T19:00:00Z",
  "price": 25.00,
  "durationMinutes": 120
}
```

### 3. Listar Assentos e Status

**GET** `/sessions/:sessionId/seats`
*Retorna o mapa de assentos (Disponível, Ocupado ou Bloqueado).*

### 4. Reservar Assento

**POST** `/reservations`

```json
{
  "sessionId": "uuid-da-sessao",
  "seatId": "uuid-do-assento"
}
```

*Inicia o bloqueio de 30 segundos.*

### 5. Confirmar Compra (Pagamento)

**POST** `/sales`

```json
{
  "reservationId": "uuid-da-reserva-criada"
}
```

*Confirma a reserva e envia o email.*

### 6. Histórico de Compras

**GET** `/reservations/my-history`
*Retorna todas as reservas (passadas e futuras) do usuário logado.*

---

## 🧪 Exemplo de Fluxo para Testar

Siga estes passos para validar a solução:

**Setup:**

1. Faça login como **Admin** (`admin@cinema.com` / `123456`) e pegue o Token.
2. Faça login como **Cliente** (`cliente@gmail.com` / `123456`) e pegue o Token.

**Passo 1: Criar Sessão (Admin)**
Use o Token de Admin para criar uma sessão na "Sala 1" (ID gerado no Seed, consulte no banco ou logs).

* **Endpoint:** `POST /sessions`
* **Body:** `{"movieTitle": "Teste Concorrência", "roomId": "<ID_SALA_1>", "price": 25.00, ...}`

**Passo 2: Simular Concorrência (Cliente)**
Abra dois terminais ou duas abas no Postman. Tente enviar a requisição de reserva para o **mesmo assento** e **mesma sessão** quase simultaneamente usando o Token do Cliente. Ou utilize uma aplicação em alguma linguagem, pra fazer um Promise.all várias vezes, ou utilizar a ferramenta BurpSuíte.

* **Requisição A:** `POST /reservations` (Seat A1)
* **Requisição B:** `POST /reservations` (Seat A1)

**Resultado Esperado:**

* A primeira requisição retorna `201 Created` (Reserva Temporária).
* A segunda requisição retorna `409 Conflict` (Code `ST-003`: "Este assento está sendo selecionado por outro cliente").

**Passo 3: Verificar Bloqueio**
Tente listar os assentos (`GET /sessions/:id/seats`). O assento A1 aparecerá com status `LOCKED` (ou similar).

**Passo 4: Confirmar Pagamento**
Use o ID da reserva retornada no sucesso do Passo 2.

* **Endpoint:** `POST /sales`
* **Body:** `{"reservationId": "<ID_DA_RESERVA>"}`

**Resultado:**

* O status da reserva muda para `CONFIRMED`.
* Verifique o **Mailpit** (`http://localhost:8025`). Um email de confirmação com os detalhes do ingresso deve ter chegado.

---

## ⚖️ Decisões Técnicas

1. **Distributed Locking com Redis:** Decidi extrair o controle de concorrência do Banco de Dados Relacional (Postgres) para o Redis.
    * *Por que?* O uso de transações de banco (Pessimistic Locking) poderia travar tabelas inteiras em momentos de pico, degradando a performance geral da API. O Redis, sendo em memória e atômico (`SET NX`), resolve a disputa pelo assento em milissegundos sem onerar o banco principal.
2. **AOP (Aspect Oriented Programming):** Uso intensivo de Interceptors (Logging) e Filters (Exception Handling) globais para manter os Controllers e Services limpos, focados apenas na regra de negócio.
3. **Validação Estrita:** Configuração do `ValidationPipe` global com `whitelist: true` e `forbidNonWhitelisted: true`, garantindo que nenhum dado inesperado entre na aplicação (Segurança e Integridade).
4. **JWT com RBAC:** Utilizado Guards e Decorators customizados (`@Roles`) para proteger rotas sensíveis (como criar sessões).
5. **Cron Jobs:** Implementado via `@nestjs/schedule` para limpar reservas pendentes que não foram pagas após o tempo limite.

## 🚧 Limitações Conhecidas

* **Rate Limiting:** A API não possui proteção contra bots ou força bruta (`ThrottlerGuard`), o que permitiria a ação de "cambistas digitais".
* **Gestão de Conta:** Fluxos de recuperação de senha, verificação de email e Refresh Token não foram implementados.
* **Gateway de Pagamento Real:** O fluxo atual simula o pagamento. Em produção, integraria com Stripe ou Pagar.me.
* **Layout de Sala Simplificado:** O sistema assume uma grade perfeita de assentos. Cinemas reais exigem mapeamento de coordenadas (X,Y) ou SVG.
* **Reembolso:** Não há fluxo automatizado para cancelamento e estorno por parte do usuário.
* **Frontend:** A solução é puramente API REST.

## 🔮 Melhorias Futuras

* **Templates de Email (MJML):** Adotar MJML para criar emails responsivos e padronizados, garantindo compatibilidade com diversos clientes.
* **Observabilidade (Prometheus/Grafana):** Instrumentar a aplicação para monitorar métricas em tempo real (ex: Reservas/segundo, Latência do Redis).
* **CI/CD Pipelines:** Implementar esteira de testes e deploy automatizado via GitHub Actions.
* **Otimização de Banco de Dados:** Implementar particionamento de tabelas de histórico e Read Replicas.
* **Testes de Carga (k6):** Validação de limites de concorrência e gargalos de infraestrutura.
