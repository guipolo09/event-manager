# SPEC - Especificacao Tecnica: Eventos Compartilhados

> Documento de especificacao tecnica baseado no [PRD.md](PRD.md).
> Projeto: **Event Manager** (React Native + Expo)

---

## 1. Visao Geral da Arquitetura Atual

### Stack Tecnologica
| Componente | Tecnologia | Versao |
|---|---|---|
| Framework | React Native + Expo | 0.81.5 / ~54.0.31 |
| Linguagem | TypeScript | ~5.9.2 |
| Navegacao | React Navigation (Stack) | ^7.x |
| UI | React Native Paper (MD3) | ^5.14.5 |
| Armazenamento | AsyncStorage | ^2.2.0 |
| Calendario | expo-calendar | ^15.0.8 |
| Datas | dayjs | ^1.11.19 |
| IDs | uuid | ^13.0.0 |

### Padrao Arquitetural
```
src/
  types/          -> Interfaces e tipos TypeScript
  storage/        -> Camada de abstracao de armazenamento (AsyncStorage)
  services/       -> Repositorios (Repository Pattern) e servicos
  hooks/          -> Custom hooks (estado + logica de negocio)
  context/        -> React Context (ThemeContext)
  components/     -> Componentes reutilizaveis de UI
  screens/        -> Telas da aplicacao
  navigation/     -> Configuracao de rotas (Stack Navigator)
  utils/          -> Constantes, helpers, tema
```

### Repositorios Existentes
| Repositorio | Interface | Storage Key | Descricao |
|---|---|---|---|
| `LocalShowRepository` | `IShowRepository` | `@nails/shows` | CRUD de shows/eventos |
| `LocalVenueRepository` | `IVenueRepository` | `@nails/venues` | CRUD de locais |
| `LocalArtistRepository` | `IArtistRepository` | `@nails/artists` | CRUD de artistas |
| `LocalSettingsRepository` | - | `@nails/settings` | Configuracoes do app |

### Modelos de Dados Atuais
- **Show**: id, title, artistId, venueId, date, startTime, endTime, durationMinutes, fee (Fee), costs (EventCost[]), status, notes, setlist, calendarEventId, timestamps
- **Venue**: id, name, type, address, city, state, phone, email, website, contactName, notes, eventCount, timestamps
- **Artist**: id, name, role, phone, email, instagram, notes, eventCount, timestamps
- **AppSettings**: theme (ThemeMode), themeColor (ThemeColor), unavailableDates (string[]), timestamps

---

## 2. Infraestrutura Supabase

### 2.1 Conexao

**Connection String** (armazenada em `.env` na raiz do projeto):
```
DATABASE_URL=postgresql://postgres:****@db.vztwvygivqhwuuactpwo.supabase.co:5432/postgres
```

**Supabase Project ID**: `vztwvygivqhwuuactpwo`

**URLs derivadas:**
- API URL: `https://vztwvygivqhwuuactpwo.supabase.co`
- Anon Key: `sb_publishable_9-tNDNTCFRs5oDIVG3yPcg_caGlSQGM`

### 2.2 Configuracao do Client

Arquivo: `src/services/supabase.ts`

```typescript
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://vztwvygivqhwuuactpwo.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9-tNDNTCFRs5oDIVG3yPcg_caGlSQGM';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

### 2.3 Dependencias Novas

```bash
npx expo install @supabase/supabase-js react-native-url-polyfill
npx expo install expo-auth-session expo-web-browser expo-crypto
```

Adicoes ao `package.json`:
```json
{
  "@supabase/supabase-js": "^2.x",
  "react-native-url-polyfill": "^2.x",
  "expo-auth-session": "~6.x",
  "expo-web-browser": "~14.x",
  "expo-crypto": "~14.x"
}
```

---

## 3. Modelo de Dados (SQL - Supabase)

### 3.1 Tabela `users`

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  push_token TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger para criar perfil automaticamente no signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "Users can view contacts profiles"
  ON users FOR SELECT
  USING (
    id IN (
      SELECT contact_user_id FROM user_contacts
      WHERE user_id = auth.uid() AND status = 'accepted'
    )
  );

CREATE POLICY "Users can search by email"
  ON users FOR SELECT
  USING (true);
  -- Nota: Em producao, limitar campos retornados via API/views
```

### 3.2 Tabela `user_contacts`

```sql
CREATE TABLE user_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  contact_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, contact_user_id)
);

-- RLS
ALTER TABLE user_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own contacts"
  ON user_contacts FOR SELECT
  USING (user_id = auth.uid() OR contact_user_id = auth.uid());

CREATE POLICY "Users can send invites"
  ON user_contacts FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update received invites"
  ON user_contacts FOR UPDATE
  USING (contact_user_id = auth.uid());

CREATE POLICY "Users can delete own contacts"
  ON user_contacts FOR DELETE
  USING (user_id = auth.uid() OR contact_user_id = auth.uid());
```

### 3.3 Tabela `shows` (nuvem)

```sql
CREATE TABLE shows (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist_id TEXT,
  artist_name TEXT,
  venue_id TEXT,
  venue_name TEXT,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER,
  status TEXT DEFAULT 'confirmed'
    CHECK (status IN ('confirmed', 'completed', 'cancelled', 'on_hold')),
  notes TEXT,
  setlist TEXT,
  fee_amount NUMERIC DEFAULT 0,
  fee_type TEXT DEFAULT 'fixed' CHECK (fee_type IN ('fixed', 'to_be_defined')),
  fee_paid BOOLEAN DEFAULT false,
  fee_paid_date TEXT,
  fee_notes TEXT,
  costs JSONB DEFAULT '[]',
  is_shared BOOLEAN DEFAULT false,
  calendar_event_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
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

CREATE POLICY "Users can delete own shows"
  ON shows FOR DELETE
  USING (owner_id = auth.uid());
```

### 3.4 Tabela `show_participants`

```sql
CREATE TABLE show_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id TEXT NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'participant'
    CHECK (role IN ('owner', 'participant')),
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined')),
  invited_by UUID REFERENCES users(id),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(show_id, user_id)
);

-- RLS
ALTER TABLE show_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own participations"
  ON show_participants FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Owners can view show participants"
  ON show_participants FOR SELECT
  USING (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Owners can add participants"
  ON show_participants FOR INSERT
  WITH CHECK (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own participation"
  ON show_participants FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Owners can delete participants"
  ON show_participants FOR DELETE
  USING (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );
```

### 3.5 Diagrama de Relacionamentos

```
auth.users (Supabase Auth)
    |
    | 1:1 (trigger on_auth_user_created)
    v
users
    |
    |--- 1:N ---> user_contacts (user_id)
    |--- 1:N ---> user_contacts (contact_user_id)
    |--- 1:N ---> shows (owner_id)
    |--- 1:N ---> show_participants (user_id)
    |--- 1:N ---> show_participants (invited_by)

shows
    |
    |--- 1:N ---> show_participants (show_id)
```

---

## 4. Especificacao por Fase

---

### FASE 1: Setup Supabase + Autenticacao

#### 4.1.1 Novos Arquivos

| Arquivo | Tipo | Descricao |
|---|---|---|
| `src/services/supabase.ts` | Service | Client Supabase configurado |
| `src/context/AuthContext.tsx` | Context | Provider de autenticacao |
| `src/hooks/useAuth.ts` | Hook | Hook para consumir AuthContext |
| `src/services/userRepository.ts` | Repository | CRUD de perfil do usuario |
| `src/screens/LoginScreen.tsx` | Screen | Tela de login (email + senha) |
| `src/screens/RegisterScreen.tsx` | Screen | Tela de cadastro |
| `src/screens/ForgotPasswordScreen.tsx` | Screen | Tela de recuperacao de senha |

#### 4.1.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/types/index.ts` | Adicionar tipos `User`, `AuthState`, `UserProfile`, rotas de auth em `RootStackParamList` |
| `src/navigation/AppNavigator.tsx` | Navegacao condicional (auth stack vs app stack) |
| `src/utils/constants.ts` | Adicionar `STORAGE_KEYS.AUTH_SESSION`, mensagens de auth |
| `App.tsx` | Envolver com `AuthProvider` |

#### 4.1.3 Tipos Novos

```typescript
// Em src/types/index.ts

interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  pushToken?: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  user: UserProfile | null;
  session: Session | null;  // do @supabase/supabase-js
  loading: boolean;
  initialized: boolean;
}

// Adicionar ao RootStackParamList:
type RootStackParamList = {
  // Auth Stack
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  // App Stack (existente)
  Home: undefined;
  Settings: undefined;
  // ... demais rotas existentes
};
```

#### 4.1.4 AuthContext - Especificacao

```typescript
// src/context/AuthContext.tsx

interface AuthContextType {
  state: AuthState;
  signIn: (email: string, password: string) => Promise<OperationResult<void>>;
  signUp: (email: string, password: string, displayName: string) => Promise<OperationResult<void>>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<OperationResult<void>>;
  updateProfile: (data: Partial<UserProfile>) => Promise<OperationResult<UserProfile>>;
}
```

**Comportamento:**
1. No mount, inicializa listener `supabase.auth.onAuthStateChange()`
2. Persiste sessao via AsyncStorage (configurado no client Supabase)
3. Ao detectar novo usuario, busca/cria perfil na tabela `users`
4. Expoe estado de `loading` para splash screen

#### 4.1.5 Navegacao Condicional

```typescript
// src/navigation/AppNavigator.tsx

function AppNavigator() {
  const { state } = useAuth();

  if (state.loading || !state.initialized) {
    return <SplashScreen />;
  }

  return (
    <Stack.Navigator>
      {state.user ? (
        // App Stack (telas existentes)
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          {/* ... demais telas ... */}
        </>
      ) : (
        // Auth Stack
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
```

#### 4.1.6 Telas de Autenticacao - UI

**LoginScreen:**
- Campo: Email (TextInput, keyboard type: email-address)
- Campo: Senha (TextInput, secureTextEntry)
- Botao: "Entrar" (Button, mode: contained)
- Link: "Criar conta" -> RegisterScreen
- Link: "Esqueci minha senha" -> ForgotPasswordScreen
- Validacao: email formato valido, senha minimo 6 caracteres
- Loading state no botao durante requisicao
- Snackbar para erros

**RegisterScreen:**
- Campo: Nome (TextInput)
- Campo: Email (TextInput, keyboard type: email-address)
- Campo: Senha (TextInput, secureTextEntry)
- Campo: Confirmar Senha (TextInput, secureTextEntry)
- Botao: "Criar Conta" (Button, mode: contained)
- Link: "Ja tenho conta" -> LoginScreen
- Validacao: nome obrigatorio, email valido, senha minimo 6 caracteres, senhas iguais

**ForgotPasswordScreen:**
- Campo: Email (TextInput)
- Botao: "Enviar Link de Recuperacao" (Button, mode: contained)
- Link: "Voltar ao login" -> LoginScreen
- Mensagem de sucesso apos envio

#### 4.1.7 userRepository - Interface

```typescript
// src/services/userRepository.ts

interface IUserRepository {
  getProfile(userId: string): Promise<OperationResult<UserProfile>>;
  updateProfile(userId: string, data: Partial<UserProfile>): Promise<OperationResult<UserProfile>>;
  searchUsers(query: string): Promise<OperationResult<UserProfile[]>>;
}
```

---

### FASE 2: Sincronizacao de Shows com Nuvem

#### 4.2.1 Novos Arquivos

| Arquivo | Tipo | Descricao |
|---|---|---|
| `src/services/cloudShowRepository.ts` | Repository | CRUD de shows no Supabase |
| `src/services/syncService.ts` | Service | Sincronizacao local <-> nuvem |

#### 4.2.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/hooks/useShows.ts` | Integrar com syncService |
| `src/types/index.ts` | Adicionar campos de sync ao tipo Show |
| `src/utils/constants.ts` | Mensagens de sync |

#### 4.2.3 Estrategia de Sincronizacao: Local-First

```
[Criacao de Show]
    |
    v
1. Salva no AsyncStorage (instantaneo)
    |
    v
2. UI atualiza imediatamente
    |
    v
3. Em background: envia para Supabase
    |
    +---> Sucesso: marca como synced
    |
    +---> Falha (offline): marca como pendingSync
           |
           v
         Quando voltar online: retry automatico
```

**Resolucao de conflitos:** Last-Write-Wins baseado no campo `updatedAt`.

#### 4.2.4 cloudShowRepository - Interface

```typescript
// src/services/cloudShowRepository.ts

interface ICloudShowRepository {
  getAll(userId: string): Promise<OperationResult<Show[]>>;
  getById(showId: string): Promise<OperationResult<Show>>;
  create(show: Show, userId: string): Promise<OperationResult<Show>>;
  update(showId: string, data: Partial<Show>): Promise<OperationResult<Show>>;
  delete(showId: string): Promise<OperationResult<void>>;
  getByDateRange(userId: string, start: string, end: string): Promise<OperationResult<Show[]>>;
}
```

#### 4.2.5 syncService - Interface

```typescript
// src/services/syncService.ts

interface ISyncService {
  syncAll(userId: string): Promise<OperationResult<SyncResult>>;
  syncShow(show: Show, userId: string): Promise<OperationResult<void>>;
  getPendingSyncs(): Promise<Show[]>;
  markAsSynced(showId: string): Promise<void>;
  isOnline(): boolean;
  startAutoSync(userId: string, intervalMs?: number): void;
  stopAutoSync(): void;
}

interface SyncResult {
  uploaded: number;
  downloaded: number;
  conflicts: number;
  errors: string[];
}
```

#### 4.2.6 Campos Adicionais no Tipo Show

```typescript
// Adicionar ao tipo Show em src/types/index.ts

interface Show {
  // ... campos existentes ...
  ownerId?: string;       // UUID do usuario dono (Supabase user id)
  isShared: boolean;      // Se o evento e compartilhado
  syncStatus?: 'synced' | 'pending' | 'error';  // Estado de sincronizacao
  lastSyncedAt?: string;  // Timestamp da ultima sync
}
```

#### 4.2.7 Mapeamento Local <-> Supabase

| Campo Local (Show) | Campo Supabase (shows) |
|---|---|
| `id` | `id` |
| `title` | `title` |
| `artistId` | `artist_id` |
| `venueId` | `venue_id` |
| `date` | `date` |
| `startTime` | `start_time` |
| `endTime` | `end_time` |
| `durationMinutes` | `duration_minutes` |
| `status` | `status` |
| `notes` | `notes` |
| `setlist` | `setlist` |
| `fee.amount` | `fee_amount` |
| `fee.type` | `fee_type` |
| `fee.paid` | `fee_paid` |
| `fee.paidDate` | `fee_paid_date` |
| `fee.notes` | `fee_notes` |
| `costs` | `costs` (JSONB) |
| `calendarEventId` | `calendar_event_id` |
| `isShared` | `is_shared` |
| `ownerId` | `owner_id` |
| `createdAt` | `created_at` |
| `updatedAt` | `updated_at` |

Funcoes de mapeamento a implementar:
- `mapShowToSupabase(show: Show): SupabaseShowRow`
- `mapSupabaseToShow(row: SupabaseShowRow): Show`

---

### FASE 3: Sistema de Contatos

#### 4.3.1 Novos Arquivos

| Arquivo | Tipo | Descricao |
|---|---|---|
| `src/services/contactRepository.ts` | Repository | CRUD de contatos |
| `src/hooks/useContacts.ts` | Hook | Estado e logica de contatos |
| `src/screens/ContactsScreen.tsx` | Screen | Lista de contatos + busca |
| `src/components/ContactCard.tsx` | Component | Card de contato |

#### 4.3.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/types/index.ts` | Adicionar tipos `Contact`, `ContactStatus` |
| `src/navigation/AppNavigator.tsx` | Adicionar rota `Contacts` |
| `src/screens/HomeScreen.tsx` | Adicionar botao "Contatos" |
| `src/utils/constants.ts` | Mensagens de contatos |

#### 4.3.3 Tipos Novos

```typescript
// Em src/types/index.ts

type ContactStatus = 'pending' | 'accepted' | 'blocked';

interface Contact {
  id: string;
  userId: string;
  contactUserId: string;
  contactProfile: UserProfile;  // Dados do contato
  status: ContactStatus;
  createdAt: string;
}

// Adicionar ao RootStackParamList:
Contacts: undefined;
```

#### 4.3.4 contactRepository - Interface

```typescript
// src/services/contactRepository.ts

interface IContactRepository {
  searchUsers(query: string): Promise<OperationResult<UserProfile[]>>;
  sendInvite(contactUserId: string): Promise<OperationResult<Contact>>;
  acceptInvite(contactId: string): Promise<OperationResult<Contact>>;
  declineInvite(contactId: string): Promise<OperationResult<void>>;
  removeContact(contactId: string): Promise<OperationResult<void>>;
  getContacts(): Promise<OperationResult<Contact[]>>;
  getPendingReceived(): Promise<OperationResult<Contact[]>>;
  getPendingSent(): Promise<OperationResult<Contact[]>>;
}
```

#### 4.3.5 ContactsScreen - UI

**Layout:**
- Segmented buttons no topo: "Contatos" | "Pendentes" | "Buscar"
- **Tab Contatos**: Lista de contatos aceitos (ContactCard com opcao de remover)
- **Tab Pendentes**: Convites recebidos (botoes Aceitar/Recusar) + convites enviados (status pendente)
- **Tab Buscar**: Searchbar + resultados da busca de usuarios + botao "Convidar"
- EmptyState quando nenhum contato/convite/resultado

**ContactCard:**
- Avatar (iniciais ou imagem)
- Nome do contato
- Email
- Status (para pendentes)
- Acoes contextuais (Aceitar/Recusar para recebidos, Remover para aceitos)

---

### FASE 4: Eventos Compartilhados

#### 4.4.1 Novos Arquivos

| Arquivo | Tipo | Descricao |
|---|---|---|
| `src/services/sharedShowRepository.ts` | Repository | Gestao de participantes |
| `src/hooks/useSharedShows.ts` | Hook | Estado de shows compartilhados |
| `src/components/ParticipantSelector.tsx` | Component | Seletor de contatos para compartilhar |
| `src/components/ParticipantList.tsx` | Component | Lista de participantes de um show |
| `src/screens/ShowParticipantsScreen.tsx` | Screen | Detalhes e gestao de participantes |

#### 4.4.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/types/index.ts` | Adicionar `ShowParticipant`, campos em `Show` |
| `src/screens/CreateShowScreen.tsx` | Adicionar Step 6 (selecao de participantes) |
| `src/components/ShowCard.tsx` | Indicador visual de compartilhado + badge |
| `src/screens/ShowsScreen.tsx` | Filtro "Compartilhados comigo" |
| `src/navigation/AppNavigator.tsx` | Rota `ShowParticipants` |

#### 4.4.3 Tipos Novos

```typescript
// Em src/types/index.ts

type ParticipantRole = 'owner' | 'participant';
type ParticipantStatus = 'pending' | 'accepted' | 'declined';

interface ShowParticipant {
  id: string;
  showId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  role: ParticipantRole;
  status: ParticipantStatus;
  invitedBy: string;
  respondedAt?: string;
  createdAt: string;
}

// Atualizar Show:
interface Show {
  // ... campos existentes ...
  isShared: boolean;
  ownerId?: string;
  participants?: ShowParticipant[];
}

// Adicionar ao RootStackParamList:
ShowParticipants: { showId: string };
```

#### 4.4.4 sharedShowRepository - Interface

```typescript
// src/services/sharedShowRepository.ts

interface ISharedShowRepository {
  shareShow(showId: string, userIds: string[]): Promise<OperationResult<ShowParticipant[]>>;
  getParticipants(showId: string): Promise<OperationResult<ShowParticipant[]>>;
  removeParticipant(showId: string, userId: string): Promise<OperationResult<void>>;
  respondToInvite(showId: string, accept: boolean): Promise<OperationResult<void>>;
  getSharedWithMe(): Promise<OperationResult<Show[]>>;
  getMySharedShows(): Promise<OperationResult<Show[]>>;
  getPendingInvites(): Promise<OperationResult<ShowParticipant[]>>;
}
```

#### 4.4.5 CreateShowScreen - Step 6 (Novo)

**Fluxo no formulario de criacao:**
```
Step 1: Informacoes Basicas (existente)
Step 2: Artista (existente)
Step 3: Local (existente)
Step 4: Financeiro (existente)
Step 5: Observacoes (existente)
Step 6: Compartilhar (NOVO - opcional)
  |
  +-> "Compartilhar com participantes?"
  |    [Pular] -> Cria show normal (local only)
  |    [Adicionar Participantes] -> Abre ParticipantSelector
  |
  +-> ParticipantSelector:
       - Lista de contatos aceitos com checkboxes
       - Searchbar para filtrar
       - Chips mostrando selecionados
       - Botao "Confirmar"
```

**Regras de negocio:**
- Step 6 so aparece se o usuario estiver autenticado e tiver contatos
- Se nenhum participante for selecionado, o show permanece local
- Se participantes forem selecionados, `isShared = true` e o show e enviado ao Supabase
- O criador e automaticamente adicionado como participante com `role = 'owner'`

#### 4.4.6 ShowCard - Modificacoes

Adicionar ao ShowCard existente:
- Icone de grupo (material-community: "account-group") quando `isShared === true`
- Badge com numero de participantes (ex: "3 participantes")
- Indicacao visual diferente para shows recebidos vs proprios
- Se o show for compartilhado e o usuario for participante (nao owner), exibir nome do organizador

#### 4.4.7 ShowsScreen - Filtro Novo

Adicionar opcao ao filtro existente:
```
Filtros atuais: "Proximos" | "Este Mes" | "Todos" | "Realizados"
Novo filtro:    "Compartilhados"
```

O filtro "Compartilhados" exibe:
- Shows compartilhados comigo (status: accepted)
- Convites pendentes de shows (status: pending) com botoes Aceitar/Recusar

#### 4.4.8 ShowParticipantsScreen - UI

**Layout:**
- Header com titulo do show
- Lista de participantes (ParticipantList)
  - Avatar, nome, role (Organizador/Participante), status (badge)
- Se owner: botao "Adicionar Participante" -> abre ParticipantSelector
- Se owner: opcao de remover participantes (swipe ou botao)
- Se participante: botao "Sair do Evento"

---

### FASE 5: Notificacoes

#### 4.5.1 Novos Arquivos

| Arquivo | Tipo | Descricao |
|---|---|---|
| `src/services/notificationService.ts` | Service | Push notifications + realtime |
| `src/hooks/useNotifications.ts` | Hook | Estado de notificacoes |
| `src/screens/NotificationsScreen.tsx` | Screen | Inbox de notificacoes |
| `src/components/NotificationBadge.tsx` | Component | Badge com contador |

#### 4.5.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/screens/HomeScreen.tsx` | Badge de notificacoes |
| `src/navigation/AppNavigator.tsx` | Rota `Notifications` |
| `src/types/index.ts` | Tipo `AppNotification` |
| `src/utils/constants.ts` | Mensagens de notificacao |

#### 4.5.3 Tipos Novos

```typescript
// Em src/types/index.ts

type NotificationType =
  | 'show_invite'         // Convite para evento
  | 'invite_accepted'     // Participante aceitou
  | 'invite_declined'     // Participante recusou
  | 'show_updated'        // Evento atualizado
  | 'show_cancelled'      // Evento cancelado
  | 'contact_invite'      // Convite de contato
  | 'contact_accepted';   // Contato aceitou

interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, string>;  // showId, userId, etc.
  read: boolean;
  createdAt: string;
}

// Adicionar ao RootStackParamList:
Notifications: undefined;
```

#### 4.5.4 Supabase Realtime - Channels

```typescript
// Canais de escuta para o usuario logado:

// 1. Novos convites de show
supabase
  .channel('show-invites')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'show_participants',
    filter: `user_id=eq.${userId}`
  }, handleNewShowInvite)
  .subscribe();

// 2. Respostas a convites (para o owner)
supabase
  .channel('invite-responses')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'show_participants',
    filter: `invited_by=eq.${userId}`
  }, handleInviteResponse)
  .subscribe();

// 3. Atualizacoes em shows compartilhados
supabase
  .channel('shared-show-updates')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'shows',
  }, handleShowUpdate)
  .subscribe();

// 4. Convites de contato
supabase
  .channel('contact-invites')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'user_contacts',
    filter: `contact_user_id=eq.${userId}`
  }, handleContactInvite)
  .subscribe();
```

#### 4.5.5 Push Notifications

**Setup com expo-notifications:**
1. Registrar push token no mount do app
2. Salvar token na tabela `users.push_token`
3. Supabase Edge Function para enviar push via Expo Push API

**Edge Function (deploy no Supabase):**
```typescript
// supabase/functions/send-push/index.ts
// Trigger: chamado via database webhook ou diretamente

// Recebe: { userId, title, body, data }
// Busca push_token do usuario
// Envia via https://exp.host/--/api/v2/push/send
```

#### 4.5.6 NotificationsScreen - UI

**Layout:**
- Lista de notificacoes ordenadas por data (mais recentes primeiro)
- Cada item mostra: icone por tipo, titulo, descricao, timestamp
- Notificacoes nao lidas com fundo destacado
- Swipe para marcar como lida/deletar
- Toque na notificacao navega para o contexto relevante (show, contato)
- EmptyState quando sem notificacoes

---

### FASE 6: Refinamentos e Polish

#### 4.6.1 Novos Arquivos

| Arquivo | Tipo | Descricao |
|---|---|---|
| `src/screens/ProfileScreen.tsx` | Screen | Tela de perfil do usuario |

#### 4.6.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/screens/SettingsScreen.tsx` | Link para ProfileScreen, botao logout |
| `src/navigation/AppNavigator.tsx` | Rota `Profile` |
| `src/services/syncService.ts` | Migracao de dados antigos |

#### 4.6.3 Migracao de Dados Locais

**Fluxo no primeiro login de usuario existente:**
```
1. Usuario faz login pela primeira vez
2. App detecta dados locais no AsyncStorage (@nails/shows, @nails/venues, @nails/artists)
3. Exibe dialogo: "Encontramos dados locais. Deseja sincronizar com a nuvem?"
4. Se sim:
   a. Le todos os shows locais
   b. Atribui owner_id = userId logado
   c. Envia para Supabase em batch
   d. Marca como synced
5. Se nao: dados locais permanecem mas nao sao sincronizados
```

#### 4.6.4 ProfileScreen - UI

**Layout:**
- Avatar (editavel - upload de imagem)
- Campo: Nome (editavel)
- Campo: Email (somente leitura)
- Botao: "Salvar Alteracoes"
- Secao: Estatisticas (total de shows, contatos, eventos compartilhados)
- Botao: "Sair" (logout)

#### 4.6.5 Melhorias de UX

- Loading states com Skeleton screens nos componentes de lista
- Indicador de status de sync (icone na toolbar: synced/syncing/offline)
- Retry automatico para operacoes de rede falhadas (exponential backoff)
- Snackbar para feedback de acoes de rede
- Pull-to-refresh nas listas de shows, contatos e notificacoes

---

## 5. Estrutura Final de Arquivos

```
src/
  context/
    ThemeContext.tsx                 [EXISTENTE]
    AuthContext.tsx                  [FASE 1 - NOVO]

  screens/
    HomeScreen.tsx                  [EXISTENTE - mod FASE 3, 5]
    ShowsScreen.tsx                 [EXISTENTE - mod FASE 4]
    CreateShowScreen.tsx            [EXISTENTE - mod FASE 4]
    VenuesScreen.tsx                [EXISTENTE]
    CreateVenueScreen.tsx           [EXISTENTE]
    ArtistsScreen.tsx               [EXISTENTE]
    CreateArtistScreen.tsx          [EXISTENTE]
    SettingsScreen.tsx              [EXISTENTE - mod FASE 6]
    ReportsScreen.tsx               [EXISTENTE]
    LoginScreen.tsx                 [FASE 1 - NOVO]
    RegisterScreen.tsx              [FASE 1 - NOVO]
    ForgotPasswordScreen.tsx        [FASE 1 - NOVO]
    ContactsScreen.tsx              [FASE 3 - NOVO]
    ShowParticipantsScreen.tsx      [FASE 4 - NOVO]
    NotificationsScreen.tsx         [FASE 5 - NOVO]
    ProfileScreen.tsx               [FASE 6 - NOVO]

  services/
    showRepository.ts               [EXISTENTE]
    venueRepository.ts              [EXISTENTE]
    artistRepository.ts             [EXISTENTE]
    settingsRepository.ts           [EXISTENTE]
    calendarService.ts              [EXISTENTE]
    supabase.ts                     [FASE 1 - NOVO]
    userRepository.ts               [FASE 1 - NOVO]
    cloudShowRepository.ts          [FASE 2 - NOVO]
    syncService.ts                  [FASE 2 - NOVO]
    contactRepository.ts            [FASE 3 - NOVO]
    sharedShowRepository.ts         [FASE 4 - NOVO]
    notificationService.ts          [FASE 5 - NOVO]
    index.ts                        [EXISTENTE - mod todas as fases]

  hooks/
    useShows.ts                     [EXISTENTE - mod FASE 2]
    useVenues.ts                    [EXISTENTE]
    useArtists.ts                   [EXISTENTE]
    useSettings.ts                  [EXISTENTE]
    useAuth.ts                      [FASE 1 - NOVO]
    useContacts.ts                  [FASE 3 - NOVO]
    useSharedShows.ts               [FASE 4 - NOVO]
    useNotifications.ts             [FASE 5 - NOVO]
    index.ts                        [EXISTENTE - mod todas as fases]

  components/
    ShowCard.tsx                    [EXISTENTE - mod FASE 4]
    VenueCard.tsx                   [EXISTENTE]
    ArtistCard.tsx                  [EXISTENTE]
    BigButton.tsx                   [EXISTENTE]
    ScreenContainer.tsx             [EXISTENTE]
    EmptyState.tsx                  [EXISTENTE]
    LoadingState.tsx                [EXISTENTE]
    ConfirmDialog.tsx               [EXISTENTE]
    ContactCard.tsx                 [FASE 3 - NOVO]
    ParticipantSelector.tsx         [FASE 4 - NOVO]
    ParticipantList.tsx             [FASE 4 - NOVO]
    NotificationBadge.tsx           [FASE 5 - NOVO]
    index.ts                        [EXISTENTE - mod todas as fases]

  types/
    index.ts                        [EXISTENTE - mod todas as fases]

  storage/
    asyncStorage.ts                 [EXISTENTE]

  navigation/
    AppNavigator.tsx                [EXISTENTE - mod FASE 1, 3, 4, 5, 6]

  utils/
    constants.ts                    [EXISTENTE - mod todas as fases]
    helpers.ts                      [EXISTENTE]
    theme.ts                        [EXISTENTE]
```

---

## 6. Dependencias Finais

### Existentes (manter)
```json
{
  "@react-native-async-storage/async-storage": "^2.2.0",
  "@react-navigation/native": "^7.1.28",
  "@react-navigation/stack": "^7.6.15",
  "dayjs": "^1.11.19",
  "expo": "~54.0.31",
  "expo-calendar": "^15.0.8",
  "expo-notifications": "^0.32.16",
  "react": "19.1.0",
  "react-native": "0.81.5",
  "react-native-paper": "^5.14.5",
  "react-native-safe-area-context": "^5.6.2",
  "react-native-screens": "~4.16.0",
  "uuid": "^13.0.0"
}
```

### Novas (adicionar)
```json
{
  "@supabase/supabase-js": "^2.x",
  "react-native-url-polyfill": "^2.x",
  "expo-auth-session": "~6.x",
  "expo-web-browser": "~14.x",
  "expo-crypto": "~14.x"
}
```

---

## 7. Variaveis de Ambiente

Arquivo `.env` (ja existente na raiz):

```env
# Database connection string (uso em migrations/scripts)
DATABASE_URL=postgresql://postgres:****@db.vztwvygivqhwuuactpwo.supabase.co:5432/postgres

# Supabase Client Config (adicionar)
SUPABASE_URL=https://vztwvygivqhwuuactpwo.supabase.co
SUPABASE_ANON_KEY=<obter-do-dashboard>
```

> **Importante:** A `SUPABASE_ANON_KEY` deve ser obtida em: Supabase Dashboard > Settings > API > Project API Keys > `anon` `public`.

---

## 8. Ordem de Execucao

```
FASE 1: Supabase + Auth
  ├── 1.1 Criar tabela users + trigger no Supabase
  ├── 1.2 Configurar client Supabase (supabase.ts)
  ├── 1.3 Implementar AuthContext + useAuth
  ├── 1.4 Criar telas de auth (Login, Register, ForgotPassword)
  ├── 1.5 Implementar userRepository
  ├── 1.6 Atualizar navegacao condicional
  └── 1.7 Atualizar tipos e constantes

FASE 2: Sync de Shows
  ├── 2.1 Criar tabela shows + RLS no Supabase
  ├── 2.2 Implementar cloudShowRepository
  ├── 2.3 Implementar syncService
  ├── 2.4 Integrar useShows com syncService
  └── 2.5 Adicionar indicador de sync na UI

FASE 3: Sistema de Contatos
  ├── 3.1 Criar tabela user_contacts + RLS no Supabase
  ├── 3.2 Implementar contactRepository
  ├── 3.3 Implementar useContacts
  ├── 3.4 Criar ContactsScreen + ContactCard
  ├── 3.5 Adicionar botao Contatos na HomeScreen
  └── 3.6 Atualizar navegacao

FASE 4: Eventos Compartilhados
  ├── 4.1 Criar tabela show_participants + RLS no Supabase
  ├── 4.2 Implementar sharedShowRepository
  ├── 4.3 Implementar useSharedShows
  ├── 4.4 Criar ParticipantSelector + ParticipantList
  ├── 4.5 Adicionar Step 6 ao CreateShowScreen
  ├── 4.6 Atualizar ShowCard (indicador compartilhado)
  ├── 4.7 Adicionar filtro "Compartilhados" ao ShowsScreen
  ├── 4.8 Criar ShowParticipantsScreen
  └── 4.9 Atualizar navegacao

FASE 5: Notificacoes
  ├── 5.1 Implementar notificationService
  ├── 5.2 Configurar Supabase Realtime channels
  ├── 5.3 Implementar useNotifications
  ├── 5.4 Criar NotificationsScreen
  ├── 5.5 Criar NotificationBadge
  ├── 5.6 Deploy Edge Function para push
  └── 5.7 Adicionar badge na HomeScreen

FASE 6: Refinamentos
  ├── 6.1 Criar ProfileScreen
  ├── 6.2 Implementar migracao de dados locais
  ├── 6.3 Adicionar skeleton/loading states
  ├── 6.4 Indicador de sync na toolbar
  ├── 6.5 Retry automatico para operacoes de rede
  └── 6.6 Pull-to-refresh nas listas
```

---

## 9. Consideracoes Tecnicas

### Seguranca
- **RLS obrigatorio** em todas as tabelas do Supabase
- A `anon key` e segura para client-side pois o RLS restringe acesso
- Nunca expor a `service_role key` no app
- Validar input no client e no servidor (constraints SQL)
- Tokens de sessao gerenciados pelo SDK Supabase (auto-refresh)

### Performance
- **Local-first**: operacoes no AsyncStorage sao instantaneas
- **Background sync**: nao bloqueia a UI
- **Paginacao**: limitar queries Supabase com `.range(from, to)`
- **Cache**: dados do Supabase cacheados localmente via AsyncStorage
- **Realtime**: apenas para tabelas que precisam (show_participants, user_contacts)

### Offline
- App funciona 100% offline para funcionalidades locais
- Operacoes de rede sao enfileiradas quando offline
- Sync automatico ao reconectar
- Indicador visual de status de conexao

### Compatibilidade
- Manter retrocompatibilidade com dados existentes no AsyncStorage
- Usuarios sem conta continuam usando o app normalmente (funcionalidades locais)
- Features de compartilhamento requerem login
