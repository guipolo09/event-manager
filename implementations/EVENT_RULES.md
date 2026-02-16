# Guia de Implementacao: Regras de Eventos e Sistema de Custos

> Documento de implementacao para regras de permissao, edicao e sistema financeiro de eventos compartilhados.

---

## 1. Regras de Permissao de Edicao

### 1.1 Matriz de Permissoes

| Campo / Acao | Owner (criador) | Participante |
|---|---|---|
| Titulo | Editar | Somente leitura |
| Data | Editar | Somente leitura |
| Horario (inicio/fim) | Editar | Somente leitura |
| Local (venue) | Editar | Somente leitura |
| Artista | Editar | Somente leitura |
| Status (confirmar/cancelar/completar) | Editar | Somente leitura |
| Cache total do evento (fee) | Editar | Somente leitura |
| Cache do participante | Definir/Editar | Editar o proprio |
| Custos gerais do evento | Criar/Editar/Remover | Somente leitura |
| Custos privados do owner | Criar/Editar/Remover | Nao visivel |
| Custos proprios (meus custos) | Criar/Editar/Remover | Criar/Editar/Remover os proprios |
| Custos pre-definidos p/ participante | Criar/Editar/Remover | Editar valor (se editavel) |
| Adicionar participantes | Sim | Nao |
| Remover participantes | Sim | Nao |
| Deletar evento | Sim | Nao (pode sair) |
| Notas/observacoes | Editar | Somente leitura |

### 1.2 Implementacao no Frontend

```typescript
// src/utils/permissions.ts

interface EventPermissions {
  canEditDetails: boolean;     // titulo, data, hora, local, artista
  canEditStatus: boolean;      // confirmar, cancelar, completar
  canEditEventFee: boolean;    // cache total do evento
  canEditOwnFee: boolean;      // cache proprio (participante)
  canEditEventCosts: boolean;  // custos gerais do evento
  canEditOwnCosts: boolean;    // custos proprios
  canEditPrivateCosts: boolean;// custos privados (so owner)
  canManageParticipants: boolean;
  canDeleteEvent: boolean;
  canLeaveEvent: boolean;
}

function getEventPermissions(
  show: Show,
  currentUserId: string
): EventPermissions {
  const isOwner = show.ownerId === currentUserId;
  const isParticipant = !isOwner && show.participants?.some(
    p => p.userId === currentUserId && p.status === 'accepted'
  );

  return {
    canEditDetails: isOwner,
    canEditStatus: isOwner,
    canEditEventFee: isOwner,
    canEditOwnFee: isParticipant,      // participante edita seu proprio cache
    canEditEventCosts: isOwner,
    canEditOwnCosts: isOwner || isParticipant,
    canEditPrivateCosts: isOwner,
    canManageParticipants: isOwner,
    canDeleteEvent: isOwner,
    canLeaveEvent: isParticipant,
  };
}
```

### 1.3 RLS no Supabase (Complementar ao existente)

A policy atual `"Users can update own shows"` ja restringe UPDATE ao owner. Para custos de participantes, a logica sera via tabela separada `show_costs` (ver secao 2).

```sql
-- Participantes podem atualizar SOMENTE seu proprio cache/custos
-- Isso e feito via tabela show_participants e show_costs (novas policies)

-- Participantes NAO podem alterar a tabela shows diretamente
-- (a policy existente ja garante isso: USING owner_id = auth.uid())
```

---

## 2. Novo Sistema de Custos

### 2.1 Categorias de Custos

O sistema de custos antigo (array simples de `EventCost[]`) sera substituido por um modelo com **4 categorias**:

| Categoria | Chave | Visivel para | Entra na contabilidade de | Editavel por |
|---|---|---|---|---|
| Custos gerais do evento | `event_shared` | Owner + todos participantes | Owner | Owner |
| Custos privados do owner | `owner_private` | Somente owner | Owner | Owner |
| Custos do participante (proprio) | `participant_own` | Participante + Owner | Participante | Participante |
| Custos pre-definidos (pelo owner para participante) | `participant_predefined` | Participante alvo + Owner | Participante alvo | Owner define, participante pode editar valor |

### 2.2 Novo Modelo de Dados (TypeScript)

```typescript
// src/types/index.ts

/**
 * Escopo/categoria do custo
 */
type CostScope =
  | 'event_shared'           // Custos gerais do evento (todos veem)
  | 'owner_private'          // Custos privados do owner (so ele ve)
  | 'participant_own'        // Custos proprios do participante
  | 'participant_predefined'; // Custos pre-definidos pelo owner para um participante

/**
 * Custo de evento (modelo novo)
 */
interface ShowCost {
  id: string;
  showId: string;
  name: string;                 // "Viagem", "Hospedagem", "Pedágio"
  amount: number;               // Valor em reais
  scope: CostScope;
  participantId?: string;       // userId do participante (quando scope = participant_*)
  participantName?: string;     // Nome do participante (desnormalizado)
  createdBy: string;            // userId de quem criou
  isEditable: boolean;          // Se o participante pode editar o valor
  createdAt: string;
  updatedAt: string;
}

/**
 * Financeiro por participante
 */
interface ParticipantFinancials {
  participantId: string;
  displayName: string;
  fee: number;                  // Cache do participante
  feePaid: boolean;
  feePaidDate?: string;
  costs: ShowCost[];            // Custos do participante (own + predefined)
  totalCosts: number;           // Soma dos custos
  netProfit: number;            // fee - totalCosts
}

/**
 * Resumo financeiro do evento (visao do owner)
 */
interface EventFinancialSummary {
  // Cache
  totalEventFee: number;        // Cache total do evento
  distributedFee: number;       // Soma dos caches distribuidos aos participantes
  ownerFee: number;             // Cache do owner (totalEventFee - distributedFee, ou definido manualmente)

  // Custos
  eventSharedCosts: ShowCost[]; // Custos gerais do evento
  ownerPrivateCosts: ShowCost[];// Custos privados do owner
  totalEventSharedCosts: number;
  totalOwnerPrivateCosts: number;

  // Contabilidade do owner
  ownerNetProfit: number;       // ownerFee - eventSharedCosts - ownerPrivateCosts

  // Participantes (nao entra na contabilidade do owner)
  participantsSummary: ParticipantFinancials[];
  totalParticipantsCosts: number; // Soma de todos custos de participantes (informativo)
}
```

### 2.3 Atualizacao do tipo Show

```typescript
interface Show {
  // ... campos existentes ...

  // Financeiro (atualizado)
  fee: Fee;                     // Cache total do evento (mantido)
  costs?: EventCost[];          // DEPRECADO - manter para retrocompatibilidade
  showCosts?: ShowCost[];       // NOVO - custos categorizados
  participantFees?: {           // NOVO - cache por participante
    participantId: string;
    fee: number;
    paid: boolean;
    paidDate?: string;
  }[];
}
```

### 2.4 Tabela `show_costs` (SQL - Supabase)

```sql
CREATE TABLE show_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id TEXT NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  scope TEXT NOT NULL DEFAULT 'event_shared'
    CHECK (scope IN ('event_shared', 'owner_private', 'participant_own', 'participant_predefined')),
  participant_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  is_editable BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE show_costs ENABLE ROW LEVEL SECURITY;

-- Owner ve TODOS os custos do seu evento
CREATE POLICY "Owner can view all show costs"
  ON show_costs FOR SELECT
  USING (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );

-- Participante ve: custos gerais (event_shared) + seus proprios custos
CREATE POLICY "Participant can view relevant costs"
  ON show_costs FOR SELECT
  USING (
    -- Custos gerais do evento (se e participante aceito)
    (scope = 'event_shared' AND show_id IN (
      SELECT show_id FROM show_participants
      WHERE user_id = auth.uid() AND status = 'accepted'
    ))
    OR
    -- Seus proprios custos (own ou predefined para ele)
    (participant_id = auth.uid() AND scope IN ('participant_own', 'participant_predefined'))
  );

-- Owner pode criar qualquer custo no seu evento
CREATE POLICY "Owner can insert costs"
  ON show_costs FOR INSERT
  WITH CHECK (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );

-- Participante pode criar custos proprios (participant_own)
CREATE POLICY "Participant can insert own costs"
  ON show_costs FOR INSERT
  WITH CHECK (
    scope = 'participant_own'
    AND participant_id = auth.uid()
    AND created_by = auth.uid()
    AND show_id IN (
      SELECT show_id FROM show_participants
      WHERE user_id = auth.uid() AND status = 'accepted'
    )
  );

-- Owner pode editar qualquer custo do seu evento
CREATE POLICY "Owner can update costs"
  ON show_costs FOR UPDATE
  USING (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );

-- Participante pode editar seus proprios custos OU custos pre-definidos marcados como editaveis
CREATE POLICY "Participant can update own/editable costs"
  ON show_costs FOR UPDATE
  USING (
    participant_id = auth.uid()
    AND (
      scope = 'participant_own'
      OR (scope = 'participant_predefined' AND is_editable = true)
    )
  );

-- Owner pode deletar qualquer custo do seu evento
CREATE POLICY "Owner can delete costs"
  ON show_costs FOR DELETE
  USING (
    show_id IN (
      SELECT id FROM shows WHERE owner_id = auth.uid()
    )
  );

-- Participante pode deletar somente custos que ele mesmo criou
CREATE POLICY "Participant can delete own created costs"
  ON show_costs FOR DELETE
  USING (
    created_by = auth.uid()
    AND scope = 'participant_own'
  );
```

### 2.5 Atualizacao da tabela `show_participants`

```sql
-- Adicionar campos de cache individual por participante
ALTER TABLE show_participants
  ADD COLUMN fee_amount NUMERIC DEFAULT 0,
  ADD COLUMN fee_paid BOOLEAN DEFAULT false,
  ADD COLUMN fee_paid_date TEXT;
```

RLS adicional para permitir que participante edite seu proprio cache:

```sql
-- Ja existe: "Users can update own participation" (user_id = auth.uid())
-- Esse policy ja cobre a edicao de fee_amount pelo participante
```

---

## 3. Visao Financeira por Papel

### 3.1 Visao do Owner

O owner ve o panorama completo do evento:

```
+------------------------------------------+
| RESUMO FINANCEIRO DO EVENTO              |
+------------------------------------------+
| Cache total do evento:     R$ 5.000,00   |
| Meu cache:                 R$ 2.000,00   |
+------------------------------------------+
| CUSTOS GERAIS DO EVENTO                  |
|   Aluguel de som          R$   500,00    |
|   Van (transporte grupo)  R$   300,00    |
|   Subtotal:               R$   800,00    |
+------------------------------------------+
| MEUS CUSTOS (privado)                    |
|   Gasolina                R$   150,00    |
|   Estacionamento          R$    30,00    |
|   Subtotal:               R$   180,00    |
+------------------------------------------+
| MEU LUCRO LIQUIDO                        |
|   R$ 2.000 - R$ 800 - R$ 180            |
|   = R$ 1.020,00                          |
+------------------------------------------+
|                                          |
| PARTICIPANTES                            |
| +--------------------------------------+ |
| | Joao (guitarra)                      | |
| |   Cache: R$ 1.500,00                | |
| |   Custos: R$ 120,00                 | |
| |   (nao entra na minha contabilidade)| |
| +--------------------------------------+ |
| | Maria (baixo)                        | |
| |   Cache: R$ 1.500,00                | |
| |   Custos: R$ 80,00                  | |
| |   (nao entra na minha contabilidade)| |
| +--------------------------------------+ |
+------------------------------------------+
```

### 3.2 Visao do Participante

O participante ve apenas o que e relevante para ele:

```
+------------------------------------------+
| EVENTO: Show no Bar do Joao             |
| Organizador: Pedro (owner)              |
+------------------------------------------+
| MEU CACHE:                R$ 1.500,00    |
|   Status: A receber                      |
+------------------------------------------+
| CUSTOS GERAIS DO EVENTO (informativo)    |
|   Aluguel de som          R$   500,00    |
|   Van (transporte grupo)  R$   300,00    |
+------------------------------------------+
| MEUS CUSTOS                              |
|   Gasolina                R$    80,00    |
|   Cordas                  R$    40,00    |
|   Subtotal:               R$   120,00   |
+------------------------------------------+
| MEU LUCRO LIQUIDO                        |
|   R$ 1.500 - R$ 120 = R$ 1.380,00       |
+------------------------------------------+
```

**Nota:** O participante NAO ve:
- O cache total do evento
- O cache do owner
- Custos privados do owner
- Custos de outros participantes

---

## 4. ShowCard - Indicadores Visuais

### 4.1 Modificacoes no ShowCard

O `ShowCard` precisa exibir informacoes diferentes dependendo do papel do usuario:

```
EVENTO NORMAL (nao compartilhado):
+------------------------------------------+
| Show no Bar do Joao          [Confirmado]|
| Local: Bar do Joao                       |
| Data: 15/03/2026 - 19:00 - 22:00        |
| Artista: Banda XYZ                       |
|                                          |
| R$ 2.000,00           [Pago] [$] [v]    |
+------------------------------------------+

EVENTO COMPARTILHADO (eu sou owner):
+------------------------------------------+
| Show no Bar do Joao          [Confirmado]|
| Local: Bar do Joao                       |
| Data: 15/03/2026 - 19:00 - 22:00        |
| Artista: Banda XYZ                       |
|                                          |
| R$ 5.000,00 (total)   [A receber]       |
| Meu cache: R$ 2.000,00                  |
|                                          |
| [crown] Meu Evento  [group] 3 part.     |
+------------------------------------------+

EVENTO COMPARTILHADO (eu sou participante):
+------------------------------------------+
| Show no Bar do Joao          [Confirmado]|
| Local: Bar do Joao                       |
| Data: 15/03/2026 - 19:00 - 22:00        |
| Artista: Banda XYZ                       |
|                                          |
| Meu cache: R$ 1.500,00  [A receber]     |
|                                          |
| [group] Compartilhado  Org: Pedro       |
+------------------------------------------+
```

### 4.2 Icones e Badges

| Situacao | Icone | Texto | Cor |
|---|---|---|---|
| Evento compartilhado (owner) | `crown` | "Meu Evento" | primaryContainer |
| Evento compartilhado (participante) | `account-group` | "Compartilhado" | secondaryContainer |
| Numero de participantes | `account-multiple` | "3 participantes" | outline |
| Nome do organizador (se participante) | `account-star` | "Org: Pedro" | onSurfaceVariant |

### 4.3 Implementacao no ShowCard

```typescript
// Adicionar props ao ShowCard
interface ShowCardProps {
  show: Show;
  currentUserId?: string;  // NOVO - para determinar papel
  // ... props existentes ...
}

// Dentro do componente
const isOwner = show.ownerId === currentUserId;
const isParticipant = !isOwner && show.isShared;

// Exibir cache correto
const displayFee = isParticipant
  ? show.participantFees?.find(pf => pf.participantId === currentUserId)?.fee ?? 0
  : show.fee.amount;

// Exibir badge correto
{show.isShared && (
  <View style={styles.sharedBadge}>
    {isOwner ? (
      <Chip compact icon="crown" ...>
        Meu Evento ({show.participants?.length ?? 0} part.)
      </Chip>
    ) : (
      <Chip compact icon="account-group" ...>
        Compartilhado - Org: {show.ownerName}
      </Chip>
    )}
  </View>
)}
```

---

## 5. Fluxo de Edicao do Evento

### 5.1 Owner editando evento

```
[Owner abre evento para editar]
  |
  v
[Tela de edicao com TODOS os campos habilitados]
  |
  +-> Step 1: Titulo e Local (editavel)
  +-> Step 2: Data e Horario (editavel)
  +-> Step 3: Artista e Cache (editavel)
  +-> Step 4: Custos
  |     |
  |     +-> Secao "Custos Gerais do Evento" (visiveis a todos)
  |     +-> Secao "Meus Custos" (privados, so eu vejo)
  |     +-> Secao "Custos por Participante" (pre-definir para cada um)
  |
  +-> Step 5: Participantes (adicionar/remover)
  +-> Step 6: Confirmacao
```

### 5.2 Participante editando evento

```
[Participante abre evento]
  |
  v
[Tela de visualizacao com campos LIMITADOS]
  |
  +-> Detalhes do evento (somente leitura)
  |     Titulo, data, hora, local, artista (nao editavel)
  |
  +-> Meu Cache (editavel)
  |     Valor do cache, status de pagamento
  |
  +-> Meus Custos (editavel)
  |     Adicionar/editar/remover custos proprios
  |     Editar custos pre-definidos pelo owner (se editaveis)
  |
  +-> Custos Gerais (somente leitura, informativo)
  |
  +-> Meu Resumo Financeiro
        Cache - Custos = Lucro
```

### 5.3 Implementacao da tela de edicao

A `CreateShowScreen` precisa ser adaptada para verificar permissoes:

```typescript
// No CreateShowScreen, ao carregar show para edicao:

const { state: authState } = useAuth();
const currentUserId = authState.user?.id;

// Determinar permissoes
const permissions = getEventPermissions(show, currentUserId);

// Desabilitar campos que o usuario nao pode editar
<TextInput
  label="Titulo do evento"
  value={title}
  onChangeText={setTitle}
  disabled={!permissions.canEditDetails}  // <-- Desabilitado para participantes
/>
```

Alternativa (recomendada): criar uma tela separada para a visao do participante, pois o fluxo e bem diferente do owner. Isso evita poluir o `CreateShowScreen` com muitas condicionais.

```
src/screens/
  CreateShowScreen.tsx        -> Criacao/edicao pelo owner (existente, adaptar)
  ParticipantShowScreen.tsx   -> Visao/edicao pelo participante (NOVO)
```

---

## 6. Migracao de Custos Existentes

Os custos existentes (campo `costs: EventCost[]` no Show) devem ser migrados para o novo modelo:

```typescript
// Estrategia de migracao
function migrateLegacyCosts(show: Show): ShowCost[] {
  if (!show.costs || show.costs.length === 0) return [];

  return show.costs.map(cost => ({
    id: cost.id,
    showId: show.id,
    name: cost.name,
    amount: cost.amount,
    scope: 'owner_private' as CostScope,  // custos antigos viram privados do owner
    createdBy: show.ownerId || '',
    isEditable: false,
    createdAt: show.createdAt,
    updatedAt: show.updatedAt,
  }));
}
```

---

## 7. Sugestoes de Melhoria no Sistema de Custos

### 7.1 Categorias pre-definidas de custos

Facilitar o cadastro com categorias comuns para musicos:

```typescript
const COST_CATEGORIES = [
  { key: 'transport', label: 'Transporte', icon: 'car' },
  { key: 'fuel', label: 'Combustivel', icon: 'gas-station' },
  { key: 'lodging', label: 'Hospedagem', icon: 'bed' },
  { key: 'food', label: 'Alimentacao', icon: 'food' },
  { key: 'equipment', label: 'Equipamento', icon: 'amplifier' },
  { key: 'toll', label: 'Pedagio', icon: 'road' },
  { key: 'parking', label: 'Estacionamento', icon: 'parking' },
  { key: 'sound', label: 'Sonorizacao', icon: 'speaker' },
  { key: 'other', label: 'Outro', icon: 'dots-horizontal' },
] as const;
```

Adicionar campo `category` ao `ShowCost`:

```typescript
interface ShowCost {
  // ... campos existentes ...
  category?: string;  // Chave da categoria (transport, fuel, etc)
}
```

### 7.2 Rateio de custos gerais

Permitir que o owner divida custos gerais do evento entre os participantes. Exemplo: aluguel de van de R$ 300 dividido por 3 participantes = R$ 100 cada.

```typescript
interface ShowCost {
  // ... campos existentes ...
  splitType?: 'none' | 'equal' | 'custom';  // Tipo de rateio
  splitAmounts?: {                            // Valores por participante (se custom)
    participantId: string;
    amount: number;
  }[];
}
```

O rateio seria **informativo** - aparece no resumo de cada participante mas o custo real pertence ao owner.

### 7.3 Templates de custos

Permitir salvar "templates" de custos para reutilizar em eventos futuros:

```typescript
interface CostTemplate {
  id: string;
  name: string;           // "Setup padrao banda"
  costs: {
    name: string;
    amount: number;
    scope: CostScope;
    category?: string;
  }[];
}
```

Isso seria uma feature de conveniencia para o owner que sempre tem os mesmos custos.

### 7.4 Totalizadores no Reports

Adicionar ao `ReportsScreen` a capacidade de filtrar e totalizar por categoria de custo:

- Total gasto em transporte no mes
- Total gasto em alimentacao no periodo
- Custo medio por evento
- Margem de lucro media (cache - custos)

---

## 8. Arquivos Impactados

### Novos arquivos

| Arquivo | Descricao |
|---|---|
| `src/utils/permissions.ts` | Funcao `getEventPermissions()` |
| `src/screens/ParticipantShowScreen.tsx` | Tela de visualizacao/edicao para participantes |
| `src/services/showCostRepository.ts` | CRUD de custos categorizados (Supabase) |
| `src/hooks/useShowCosts.ts` | Hook para gerenciar custos |

### Arquivos modificados

| Arquivo | Modificacao |
|---|---|
| `src/types/index.ts` | Adicionar `ShowCost`, `CostScope`, `ParticipantFinancials`, `EventFinancialSummary` |
| `src/components/ShowCard.tsx` | Adicionar `currentUserId`, exibir badge owner/participante, exibir cache correto |
| `src/screens/CreateShowScreen.tsx` | Verificar permissoes, separar custos por categoria, step de custos expandido |
| `src/screens/ShowsScreen.tsx` | Passar `currentUserId` ao ShowCard |
| `src/navigation/AppNavigator.tsx` | Rota `ParticipantShow` |
| `src/services/cloudShowRepository.ts` | Suporte ao novo modelo de custos |
| `src/hooks/useShows.ts` | Integrar com `useShowCosts` |

---

## 9. Ordem de Implementacao

```
1. Criar tabela show_costs no Supabase + RLS
2. Alterar tabela show_participants (add fee_amount, fee_paid)
3. Criar src/utils/permissions.ts
4. Criar src/types (novos tipos ShowCost, CostScope, etc)
5. Criar src/services/showCostRepository.ts
6. Criar src/hooks/useShowCosts.ts
7. Atualizar ShowCard (badges, cache por papel, currentUserId)
8. Adaptar CreateShowScreen (custos por categoria, permissoes)
9. Criar ParticipantShowScreen (visao do participante)
10. Atualizar navegacao (rota nova, decisao owner vs participante)
11. Migrar custos existentes (legacy EventCost[] -> ShowCost[])
12. Atualizar ReportsScreen (totalizadores por categoria)
```

---

## 10. Consideracoes

- **Retrocompatibilidade**: O campo `costs: EventCost[]` no tipo `Show` deve ser mantido ate que todos os dados sejam migrados. O novo campo `showCosts: ShowCost[]` coexiste.
- **Offline**: Custos criados offline devem ser enfileirados no `syncService` e enviados quando houver conexao.
- **Performance**: Custos sao carregados sob demanda (ao abrir detalhes do evento), nao na listagem.
- **Notificacoes**: Quando o owner pre-definir custos para um participante, o participante deve ser notificado.
