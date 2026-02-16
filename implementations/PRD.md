# PRD - Eventos Compartilhados (Shared Events)

## 1. Visao Geral

### Objetivo
Implementar a funcionalidade de **eventos compartilhados** no Event Manager, permitindo que um usuario, ao cadastrar um evento na sua agenda, possa atrelar outros usuarios do aplicativo a esse evento. Todos os participantes vinculados terao visibilidade do evento em suas proprias agendas.

### Contexto Atual
- O aplicativo e um gerenciador de eventos para musicos (React Native + Expo)
- Atualmente e **single-user** com armazenamento local (AsyncStorage)
- Nao existe sistema de autenticacao, usuarios ou backend
- A arquitetura usa o padrao Repository, preparada para integracao com API REST
- Dados: Shows, Venues, Artists (armazenados localmente)

### O Que Muda
- O app deixa de ser single-user e passa a suportar multiplos usuarios
- Necessidade de um backend para sincronizar dados entre usuarios
- Sistema de autenticacao obrigatorio
- Eventos passam a ter conceito de "participantes"

---

## 2. Pesquisa de Abordagens

### Opcao A: Supabase (Recomendada)
**Supabase** = Postgres + Auth + Realtime + Storage + Edge Functions

| Vantagem | Detalhe |
|----------|---------|
| Auth pronto | Suporta email/senha, Google, Apple, etc. |
| Realtime | Subscriptions em tempo real via WebSockets |
| Row Level Security (RLS) | Seguranca a nivel de linha no banco |
| REST API automatica | API gerada a partir do schema do banco |
| SDK React Native | `@supabase/supabase-js` funciona direto com Expo |
| Custo | Tier gratuito generoso (50k MAU, 500MB DB) |
| Open-source | Pode ser self-hosted se necessario |

**Referencia:** [Supabase com Expo](https://docs.expo.dev/guides/using-supabase/)

### Opcao B: Firebase
- Firestore + Firebase Auth + Cloud Functions
- Boa integracao com React Native
- Modelo NoSQL (menos flexivel para queries complexas)
- Vendor lock-in com Google

### Opcao C: Backend Customizado (Node.js + PostgreSQL)
- Maximo controle
- Maior custo de desenvolvimento e manutencao
- Necessario implementar auth, realtime, etc. manualmente
- Recomendado apenas se houver requisitos muito especificos

### Decisao Recomendada: **Supabase**
- Menor tempo de implementacao
- SDK oficial para React Native/Expo
- Auth + Realtime + Database em um so servico
- Custo zero para comecar (free tier)
- Migracao gradual (pode comecar pelo auth e ir adicionando features)

---

## 3. Modelo de Dados (Banco Supabase)

###  3.1 Tabelas Novas

```sql
-- Usuarios do aplicativo
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  push_token TEXT,              -- Token para push notifications
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Contatos/amigos (usuarios que voce pode convidar)
CREATE TABLE user_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  contact_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, contact_user_id)
);

-- Participantes de um evento compartilhado
CREATE TABLE show_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id TEXT NOT NULL,          -- ID do show (referencia local ou remota)
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'participant' CHECK (role IN ('owner', 'participant')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  invited_by UUID REFERENCES users(id),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(show_id, user_id)
);

-- Shows sincronizados na nuvem
CREATE TABLE shows (
  id TEXT PRIMARY KEY,            -- Mesmo UUID gerado localmente
  owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist_name TEXT,
  venue_name TEXT,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status TEXT DEFAULT 'confirmed',
  notes TEXT,
  fee_amount NUMERIC DEFAULT 0,
  is_shared BOOLEAN DEFAULT false, -- Flag: evento compartilhado?
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### 3.2 Row Level Security (RLS)

```sql
-- Usuarios so veem seus proprios dados
ALTER TABLE shows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own shows"
  ON shows FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY "Users can view shared shows"
  ON shows FOR SELECT
  USING (
    id IN (
      SELECT show_id FROM show_participants
      WHERE user_id = auth.uid() AND status = 'accepted'
    )
  );

CREATE POLICY "Users can insert own shows"
  ON shows FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update own shows"
  ON shows FOR UPDATE
  USING (owner_id = auth.uid());
```

---

## 5. Plano de Implementacao (Fases)

### FASE 1: Setup do Supabase + Autenticacao
**Objetivo:** Adicionar backend e sistema de login.

**Tarefas:**
1. Criar projeto no Supabase (supabase.com)
2. Instalar dependencias:
   ```bash
   npx expo install @supabase/supabase-js @react-native-async-storage/async-storage
   npx expo install expo-auth-session expo-web-browser expo-crypto
   ```
3. Criar arquivo `src/services/supabase.ts` com client configurado
4. Criar contexto de autenticacao `src/context/AuthContext.tsx`:
   - Estado: `user`, `session`, `loading`
   - Metodos: `signIn`, `signUp`, `signOut`, `resetPassword`
   - Listener de mudancas de sessao (`onAuthStateChange`)
5. Criar telas de autenticacao:
   - `src/screens/LoginScreen.tsx` - Email + Senha
   - `src/screens/RegisterScreen.tsx` - Cadastro
   - `src/screens/ForgotPasswordScreen.tsx` - Recuperacao
6. Atualizar `RootStackParamList` com novas rotas
7. Criar fluxo de navegacao condicional (logado vs nao-logado) no `AppNavigator.tsx`
8. Criar tabela `users` no Supabase com trigger para auto-criar perfil no signup
9. Criar `src/services/userRepository.ts` para CRUD de perfil
10. Atualizar `AppSettings` para incluir `userId`

**Entregavel:** Usuario pode criar conta, fazer login e logout.

---

### FASE 2: Sincronizacao de Shows com Nuvem
**Objetivo:** Shows passam a ser salvos no Supabase alem do AsyncStorage.

**Tarefas:**
1. Criar tabela `shows` no Supabase (conforme modelo de dados acima)
2. Configurar RLS para a tabela `shows`
3. Criar `src/services/cloudShowRepository.ts`:
   - Implementa a mesma interface do `LocalShowRepository`
   - Usa Supabase client para CRUD
   - Inclui campo `owner_id` automaticamente
4. Criar `src/services/syncService.ts`:
   - Estrategia: **Local-first com sync em background**
   - Salva localmente primeiro (UX rapida)
   - Sincroniza com Supabase em background
   - Resolve conflitos por `updatedAt` (last-write-wins)
5. Atualizar `useShows.ts` para usar sync service
6. Adicionar indicador de sync na UI (icone de sincronizacao)
7. Tratar modo offline (funciona normalmente, sincroniza quando voltar online)

**Entregavel:** Shows salvos na nuvem e sincronizados entre dispositivos do mesmo usuario.

---

### FASE 3: Sistema de Contatos
**Objetivo:** Usuarios podem encontrar e adicionar outros usuarios como contatos.

**Tarefas:**
1. Criar tabela `user_contacts` no Supabase
2. Configurar RLS para `user_contacts`
3. Criar `src/services/contactRepository.ts`:
   - `searchUsers(query)` - Buscar usuarios por nome ou email
   - `sendInvite(userId)` - Enviar convite de contato
   - `acceptInvite(contactId)` - Aceitar convite
   - `declineInvite(contactId)` - Recusar convite
   - `removeContact(contactId)` - Remover contato
   - `getContacts()` - Listar contatos aceitos
   - `getPendingInvites()` - Listar convites pendentes
4. Criar hook `src/hooks/useContacts.ts`
5. Criar tela `src/screens/ContactsScreen.tsx`:
   - Lista de contatos
   - Busca de usuarios
   - Convites pendentes (recebidos e enviados)
6. Criar componente `src/components/ContactCard.tsx`
7. Adicionar botao "Contatos" na HomeScreen
8. Atualizar navegacao com nova rota

**Entregavel:** Usuarios podem buscar, adicionar e gerenciar contatos.

---

### FASE 4: Eventos Compartilhados
**Objetivo:** Funcionalidade principal - compartilhar eventos com outros usuarios.

**Tarefas:**
1. Criar tabela `show_participants` no Supabase
2. Configurar RLS para `show_participants`
3. Criar `src/services/sharedShowRepository.ts`:
   - `shareShow(showId, userIds[])` - Compartilhar com multiplos usuarios
   - `getParticipants(showId)` - Listar participantes
   - `removeParticipant(showId, userId)` - Remover participante
   - `respondToInvite(showId, accept: boolean)` - Aceitar/recusar convite
   - `getSharedWithMe()` - Eventos compartilhados comigo
   - `getMySharedEvents()` - Meus eventos que compartilhei
4. Criar hook `src/hooks/useSharedShows.ts`
5. Atualizar interface `Show` em `src/types/index.ts`:
   ```typescript
   interface Show {
     // ... campos existentes ...
     isShared: boolean;
     participants?: ShowParticipant[];
     ownerId?: string;  // UUID do dono do evento
   }

   interface ShowParticipant {
     id: string;
     userId: string;
     displayName: string;
     avatarUrl?: string;
     role: 'owner' | 'participant';
     status: 'pending' | 'accepted' | 'declined';
   }
   ```
6. Atualizar `CreateShowScreen.tsx` - Adicionar Step 6 (opcional):
   - "Compartilhar com..." - Selecionar contatos
   - Mostrar lista de contatos com checkboxes
   - Preview dos participantes selecionados
7. Criar componente `src/components/ParticipantSelector.tsx`:
   - Lista de contatos com busca
   - Checkboxes para selecao multipla
   - Chips mostrando selecionados
8. Criar componente `src/components/ParticipantList.tsx`:
   - Mostra participantes e seus status (pendente, aceito, recusado)
   - Acoes: remover participante (se owner)
9. Atualizar `ShowCard.tsx`:
   - Indicador visual de "evento compartilhado" (icone de pessoas)
   - Badge com numero de participantes
10. Atualizar `ShowsScreen.tsx`:
    - Novo filtro: "Compartilhados comigo"
    - Indicacao visual de eventos compartilhados na lista
11. Criar tela `src/screens/ShowParticipantsScreen.tsx`:
    - Detalhes dos participantes
    - Gerenciar participantes (adicionar/remover)
12. Atualizar RLS do `shows` para permitir leitura por participantes aceitos

**Entregavel:** Usuarios podem compartilhar eventos e gerenciar participantes.

---

### FASE 5: Notificacoes
**Objetivo:** Notificar usuarios sobre convites e atualizacoes de eventos.

**Tarefas:**
1. Configurar Supabase Edge Functions para enviar push notifications
2. Criar `src/services/notificationService.ts`:
   - Registrar push token no perfil do usuario
   - Configurar listeners de notificacao
3. Implementar notificacoes para:
   - Convite para evento compartilhado recebido
   - Convite aceito/recusado por participante
   - Evento compartilhado atualizado (data, horario, local)
   - Evento compartilhado cancelado
   - Convite de contato recebido
4. Criar tela `src/screens/NotificationsScreen.tsx` (inbox)
5. Adicionar badge de notificacoes na HomeScreen
6. Usar Supabase Realtime para atualizacoes em tempo real:
   ```typescript
   supabase
     .channel('shared-events')
     .on('postgres_changes', {
       event: 'INSERT',
       schema: 'public',
       table: 'show_participants',
       filter: `user_id=eq.${userId}`
     }, (payload) => {
       // Novo convite recebido
     })
     .subscribe()
   ```

**Entregavel:** Usuarios recebem notificacoes em tempo real.

---

### FASE 6: Refinamentos e Polish
**Objetivo:** Melhorar UX e estabilidade.

**Tarefas:**
1. Tela de perfil do usuario (editar nome, avatar)
2. Indicador de status online/offline
3. Loading states e skeleton screens para dados remotos
4. Tratamento de erros de rede com retry automatico
5. Cache local de dados da nuvem para UX rapida
6. Testes de integracao
7. Migrar dados antigos do AsyncStorage para Supabase no primeiro login

---

## 6. Fluxo do Usuario (UX)

### Compartilhar um Evento
```
1. Usuario cria evento normalmente (Steps 1-5)
2. No Step 6 (novo): "Compartilhar com participantes?"
   - [Pular] -> Evento normal (local)
   - [Adicionar Participantes] -> Abre seletor de contatos
3. Seleciona contatos da lista
4. Confirma criacao
5. Participantes recebem notificacao: "Fulano te convidou para 'Show no Bar X'"
6. Participante pode: [Aceitar] ou [Recusar]
7. Se aceitar: evento aparece na agenda do participante
```

### Visualizar Eventos Compartilhados
```
1. Na tela de Shows, novo filtro: "Compartilhados comigo"
2. Eventos compartilhados tem icone indicativo (grupo de pessoas)
3. Ao abrir o evento: ve detalhes + lista de participantes
4. Se for owner: pode adicionar/remover participantes
5. Se for participante: pode sair do evento
```

---

## 7. Estrutura de Arquivos (Novos)

```
src/
  context/
    AuthContext.tsx                  [FASE 1]
  screens/
    LoginScreen.tsx                 [FASE 1]
    RegisterScreen.tsx              [FASE 1]
    ForgotPasswordScreen.tsx        [FASE 1]
    ContactsScreen.tsx              [FASE 3]
    ShowParticipantsScreen.tsx      [FASE 4]
    NotificationsScreen.tsx         [FASE 5]
    ProfileScreen.tsx               [FASE 6]
  services/
    supabase.ts                     [FASE 1]
    userRepository.ts               [FASE 1]
    cloudShowRepository.ts          [FASE 2]
    syncService.ts                  [FASE 2]
    contactRepository.ts            [FASE 3]
    sharedShowRepository.ts         [FASE 4]
    notificationService.ts          [FASE 5]
  hooks/
    useAuth.ts                      [FASE 1]
    useContacts.ts                  [FASE 3]
    useSharedShows.ts               [FASE 4]
    useNotifications.ts             [FASE 5]
  components/
    ParticipantSelector.tsx         [FASE 4]
    ParticipantList.tsx             [FASE 4]
    ContactCard.tsx                 [FASE 3]
    NotificationBadge.tsx           [FASE 5]
```

---

## 8. Dependencias Novas

```json
{
  "@supabase/supabase-js": "^2.x",
  "expo-auth-session": "~6.x",
  "expo-web-browser": "~14.x",
  "expo-crypto": "~14.x",
  "react-native-url-polyfill": "^2.x"
}
```

---

## 9. Riscos e Consideracoes

| Risco | Mitigacao |
|-------|-----------|
| Migracao de dados locais | Fase 6 inclui migracao automatica no primeiro login |
| Modo offline | Estrategia local-first: app funciona sem internet |
| Conflitos de sync | Last-write-wins com `updatedAt` como timestamp |
| Custo do Supabase | Free tier suporta ate 50k MAU - suficiente para inicio |
| Privacidade | RLS garante que usuarios so veem seus dados e eventos compartilhados |
| Performance | Paginacao nas queries, cache local, lazy loading |

---

## 10. Metricas de Sucesso

- Usuarios conseguem criar conta e fazer login sem erros
- Shows sincronizam entre dispositivos em menos de 5 segundos
- Convite de evento chega como notificacao ao destinatario
- Evento aceito aparece na agenda do participante imediatamente
- App funciona offline e sincroniza ao reconectar

---

## 11. Ordem de Execucao Resumida

```
FASE 0: Limpeza de Codigo          -> Prerequisito
FASE 1: Supabase + Auth            -> Fundacao
FASE 2: Sync de Shows              -> Infraestrutura
FASE 3: Sistema de Contatos        -> Social
FASE 4: Eventos Compartilhados     -> Feature Principal
FASE 5: Notificacoes               -> Engajamento
FASE 6: Refinamentos               -> Polish
```

Cada fase e independente e entregavel. A implementacao deve seguir esta ordem pois cada fase depende da anterior.
