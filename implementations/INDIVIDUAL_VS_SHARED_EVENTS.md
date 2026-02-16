# Guia de Implementacao: Separacao de Eventos Individuais e Compartilhados

> Documento de implementacao passo a passo para separar o fluxo de criacao e gestao de eventos individuais e eventos compartilhados.

---

## 1. Visao Geral

### 1.1 Problema Atual

Atualmente, todos os eventos sao criados pela mesma tela (`CreateShowScreen`) e listados na mesma tela (`ShowsScreen`). O fluxo de criacao mistura funcionalidades de evento simples (individual) com evento compartilhado (com participantes, custos categorizados, etc). Isso dificulta a organizacao e polui a experiencia do usuario que quer apenas registrar um evento rapido.

### 1.2 Solucao Proposta

Separar completamente os dois fluxos:

- **Evento Individual**: criacao rapida e simples, sem compartilhamento. Segue o fluxo classico: local -> data -> artista/cache -> custos -> confirmar.
- **Evento Compartilhado**: criacao completa com participantes, custos categorizados por escopo, cache por participante, etc. Acessado por uma tela/secao separada.

### 1.3 Principios

- O fluxo de cadastro de eventos compartilhados **NAO muda** - apenas e acessado de um lugar diferente
- Eventos individuais usam o fluxo simplificado (sem step de compartilhamento)
- A separacao e apenas de **organizacao e navegacao**, nao de modelo de dados
- Um evento individual pode ter `isShared: false` e nao ter participantes
- Um evento compartilhado tem `isShared: true` e pelo menos 1 participante convidado

---

## 2. Mudancas na Navegacao

### 2.1 Nova Estrutura de Telas

```
HomeScreen
  |
  +-> "Eventos" (BigButton) ----------> ShowsScreen (eventos individuais)
  |                                       +-> FAB "Novo Evento" -> CreateShowScreen (fluxo simplificado, 5 steps)
  |
  +-> "Eventos Compartilhados" --------> SharedShowsScreen (NOVA TELA)
       (novo BigButton)                    +-> FAB "Novo Evento Compartilhado" -> CreateSharedShowScreen (fluxo completo, 6 steps)
                                           +-> Lista de convites pendentes
                                           +-> Lista de eventos compartilhados (meus + de outros)
```

### 2.2 Novas Rotas

Adicionar ao `RootStackParamList` em `src/types/index.ts`:

```typescript
export type RootStackParamList = {
  // ... rotas existentes ...
  SharedShows: undefined;                           // NOVA - lista de eventos compartilhados
  CreateSharedShow: { showId?: string };             // NOVA - criacao de evento compartilhado
};
```

### 2.3 Atualizacao do AppNavigator

Adicionar em `src/navigation/AppNavigator.tsx`:

```typescript
import { SharedShowsScreen, CreateSharedShowScreen } from '../screens';

// Dentro do Stack.Navigator, apos a rota "Shows":
<Stack.Screen
  name="SharedShows"
  component={SharedShowsScreen}
  options={{ title: 'Eventos Compartilhados' }}
/>
<Stack.Screen
  name="CreateSharedShow"
  component={CreateSharedShowScreen}
  options={({ route }) => ({
    title: route.params?.showId ? 'Editar Evento Compartilhado' : 'Novo Evento Compartilhado',
  })}
/>
```

---

## 3. Mudancas na HomeScreen

### 3.1 Novo Layout dos Botoes

Substituir o botao grande "Eventos" por dois botoes lado a lado, e reorganizar os botoes de acao rapida:

```
[Meus Eventos]          [Eventos Compartilhados]   <- linha 1 (dois botoes grandes)
[Locais]  [Artistas]                                <- linha 2
[Contatos] [Relatorios]                             <- linha 3
[Config]  [Perfil]                                  <- linha 4
```

### 3.2 Implementacao

```typescript
// Substituir o BigButton "Eventos" atual por:
<View style={styles.row}>
  <BigButton
    label="Meus Eventos"
    icon="music"
    onPress={() => navigation.navigate('Shows')}
    style={styles.halfButton}
  />
  <BigButton
    label="Compartilhados"
    icon="account-group"
    onPress={() => navigation.navigate('SharedShows')}
    style={styles.halfButton}
  />
</View>
```

---

## 4. ShowsScreen - Apenas Eventos Individuais

### 4.1 O Que Muda

A `ShowsScreen` passa a exibir **somente eventos individuais** (nao compartilhados). As mudancas:

1. **Remover a aba "Compartilhados"** do `SegmentedButtons`
2. **Remover logica de merge** com `sharedWithMe` nos filtros `upcoming`, `thisMonth` e `all`
3. **Remover secao de convites pendentes**
4. **Remover import e uso de `useSharedShows`**
5. **FAB cria evento individual** (fluxo sem step de compartilhamento)
6. **Titulo da pagina**: manter "Eventos" ou mudar para "Meus Eventos"

### 4.2 Novos Filtros

```typescript
type FilterType = 'upcoming' | 'thisMonth' | 'all' | 'completed';

// Botoes do SegmentedButtons:
buttons={[
  { value: 'upcoming', label: 'Proximos' },
  { value: 'thisMonth', label: 'Este Mes' },
  { value: 'all', label: 'Todos' },
  { value: 'completed', label: 'Realizados' },
]}
```

### 4.3 Filtros Simplificados

Cada filtro exibe apenas eventos locais (individuais):

```typescript
const filterShows = async () => {
  let result: Show[] = [];

  switch (filter) {
    case 'upcoming':
      result = (await getUpcomingShows()).filter(s => !s.isShared);
      break;
    case 'thisMonth': {
      const now = new Date();
      const local = await getShowsByMonth(now.getFullYear(), now.getMonth() + 1);
      result = local.filter(s => s.status !== 'cancelled' && !s.isShared);
      break;
    }
    case 'completed': {
      const monthShows = await getShowsByMonth(selectedYear, selectedMonth);
      result = monthShows.filter(s => s.status === 'completed' && !s.isShared);
      break;
    }
    case 'all':
    default: {
      const local = await getShowsByMonth(selectedYear, selectedMonth);
      result = local.filter(s => !s.isShared);
      break;
    }
  }

  setFilteredShows(result);
};
```

### 4.4 FAB - Evento Individual

O FAB navega para `CreateShow` que agora sempre cria um evento individual (sem step de compartilhamento):

```typescript
<FAB
  icon="plus"
  style={[styles.fab, { backgroundColor: theme.colors.primary }]}
  onPress={() => navigation.navigate('CreateShow', {})}
  label="Novo Evento"
/>
```

---

## 5. CreateShowScreen - Fluxo Simplificado (Individual)

### 5.1 O Que Muda

A `CreateShowScreen` passa a criar **somente eventos individuais**. As mudancas:

1. **Remover Step 5 (Share)** completamente
2. **Remover imports** de `useContacts`, `useSharedShows`, `ParticipantSelector`
3. **Remover logica** de `canShare`, `selectedParticipantIds`, `handleShareNext`, `handleSkipShare`
4. **Remover logica** de compartilhamento no `handleConfirm` (nao precisa mais do `cloudShowRepository.create` e `shareShow`)
5. **Garantir** que `isShared: false` ao criar o evento
6. **Custos simplificados**: manter apenas `owner_private` como scope (sem `event_shared` pois nao ha participantes)

### 5.2 Novo Fluxo (5 Steps)

```
Step 1: Titulo e Local (igual)
Step 2: Data e Horario (igual)
Step 3: Artista e Cache (igual)
Step 4: Custos (simplificado - sem opcao de scope, todos sao privados)
Step 5: Confirmacao (sem secao de compartilhamento)
```

### 5.3 Step 4 - Custos Simplificado

Como o evento e individual, todos os custos sao do owner. Remover o seletor de scope:

```typescript
const renderCostsStep = () => (
  <>
    <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
      Custos do Evento (Opcional)
    </Text>

    {/* Sem seletor de scope - todos os custos sao privados */}
    <TextInput
      label="Nome do custo"
      value={currentCostName}
      onChangeText={setCurrentCostName}
      mode="outlined"
      placeholder="Ex: Viagem, Hospedagem, Pedagio"
    />

    <TextInput
      label="Valor (R$)"
      value={currentCostAmount}
      onChangeText={setCurrentCostAmount}
      mode="outlined"
      placeholder="0.00"
      keyboardType="decimal-pad"
    />

    <BigButton label="Adicionar custo" mode="outlined" icon="plus" onPress={handleAddCost} />

    {/* Lista unica de custos (sem separacao por scope) */}
    {costs.map((cost, index) => (
      <View key={index} style={styles.costItem}>
        <Text>{cost.name} - R$ {parseFloat(cost.amount).toFixed(2)}</Text>
        <Button onPress={() => handleRemoveCost(index)} textColor={theme.colors.error}>
          Remover
        </Button>
      </View>
    ))}
  </>
);
```

### 5.4 handleConfirm Simplificado

```typescript
const handleConfirm = async () => {
  // ... validacoes ...

  setLoading(true);
  try {
    const showData = {
      title: title.trim(),
      venueId: selectedVenue.id,
      artistId: selectedArtist.id,
      date: selectedDate,
      startTime,
      endTime,
      feeAmount: parseFloat(feeAmount) || 0,
      feePaid,
      feeNotes: feeNotes.trim() || undefined,
      costs: costs.length > 0
        ? costs.map(c => ({ name: c.name, amount: parseFloat(c.amount) }))
        : undefined,
      status: 'confirmed' as const,
    };

    let result;
    if (isEditMode && showId) {
      result = await updateShow(showId, showData);
    } else {
      result = await createShow(showData);
    }

    if (result.success) {
      // SEM logica de compartilhamento - evento individual
      showSnackbar(result.message);
      setTimeout(() => {
        navigation.reset({
          index: 1,
          routes: [{ name: 'Home' }, { name: 'Shows' }],
        });
      }, 1500);
    } else {
      showSnackbar(result.message);
    }
  } finally {
    setLoading(false);
  }
};
```

### 5.5 Step Indicator Atualizado

```typescript
const steps: { key: Step; number: number }[] = [
  { key: 'titleLocation', number: 1 },
  { key: 'dateTime', number: 2 },
  { key: 'artistFee', number: 3 },
  { key: 'costs', number: 4 },
  { key: 'confirm', number: 5 },
];
```

---

## 6. SharedShowsScreen - Nova Tela

### 6.1 Descricao

Nova tela dedicada a listar e gerenciar eventos compartilhados. Combina funcionalidades que estavam na aba "Compartilhados" da `ShowsScreen` com funcionalidades novas.

### 6.2 Layout

```
+------------------------------------------+
| Eventos Compartilhados                   |
| Gerencie eventos com outros participantes|
+------------------------------------------+
| [Meus Eventos] [Participando] [Convites] |  <- SegmentedButtons
+------------------------------------------+
|                                          |
| --- Convites Pendentes (se houver) ---   |
| [ShowCard convite 1] [Aceitar] [Recusar] |
| [ShowCard convite 2] [Aceitar] [Recusar] |
|                                          |
| --- Lista de Eventos ---                 |
| [ShowCard evento compartilhado 1]        |
| [ShowCard evento compartilhado 2]        |
| [ShowCard evento compartilhado 3]        |
|                                          |
|                          [+ Novo Evento] |  <- FAB
+------------------------------------------+
```

### 6.3 Filtros

```typescript
type SharedFilterType = 'myShared' | 'participating' | 'invites';
```

| Filtro | Descricao | Dados |
|---|---|---|
| `myShared` | Eventos que EU criei e compartilhei | `useSharedShows().mySharedShows` + shows locais com `isShared: true` |
| `participating` | Eventos que outros compartilharam comigo (aceitos) | `useSharedShows().sharedWithMe` |
| `invites` | Convites pendentes | `useSharedShows().pendingInvites` |

### 6.4 Estrutura do Componente

```typescript
// src/screens/SharedShowsScreen.tsx

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, FlatList, Alert } from 'react-native';
import { FAB, SegmentedButtons, useTheme, Text, Button, Chip } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, ShowCard, EmptyState, LoadingState } from '../components';
import { useShows, useSharedShows } from '../hooks';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/helpers';
import { isShowOwner } from '../utils/permissions';
import type { RootStackParamList, Show } from '../types';

type SharedShowsNavigationProp = StackNavigationProp<RootStackParamList, 'SharedShows'>;
type SharedFilterType = 'myShared' | 'participating' | 'invites';

export const SharedShowsScreen: React.FC = () => {
  const navigation = useNavigation<SharedShowsNavigationProp>();
  const theme = useTheme();
  const { shows, updateShow, deleteShow, markAsPaid, markAsCompleted } = useShows();
  const {
    sharedWithMe,
    mySharedShows,
    pendingInvites,
    loading,
    refresh,
    respondToInvite,
  } = useSharedShows();
  const { state: authState } = useAuth();
  const currentUserId = authState.user?.id;

  const [filter, setFilter] = useState<SharedFilterType>('myShared');
  const [filteredShows, setFilteredShows] = useState<Show[]>([]);

  useEffect(() => {
    filterShows();
  }, [filter, shows, sharedWithMe, mySharedShows]);

  const filterShows = () => {
    switch (filter) {
      case 'myShared':
        // Eventos que EU criei e compartilhei
        // Combinar shows locais isShared=true com mySharedShows do Supabase
        const localShared = shows.filter(s => s.isShared);
        const cloudIds = new Set(mySharedShows.map(s => s.id));
        const merged = [...mySharedShows, ...localShared.filter(s => !cloudIds.has(s.id))];
        setFilteredShows(merged.sort((a, b) => b.date.localeCompare(a.date)));
        break;
      case 'participating':
        setFilteredShows(sharedWithMe);
        break;
      case 'invites':
        setFilteredShows([]); // Convites sao exibidos separadamente
        break;
    }
  };

  // ... handlers para edit, delete, cancel, markPaid, markCompleted, respondInvite ...
  // (mesma logica da ShowsScreen atual)

  const handleCreateSharedShow = () => {
    navigation.navigate('CreateSharedShow', {});
  };

  const handleEditShow = (show: Show) => {
    if (show.isShared && !isShowOwner(show, currentUserId)) {
      navigation.navigate('ParticipantShow', { showId: show.id });
    } else {
      navigation.navigate('CreateSharedShow', { showId: show.id });
    }
  };

  // ... render (similar a ShowsScreen mas com filtros de shared) ...

  return (
    <ScreenContainer scroll={false}>
      {/* Header */}
      {/* SegmentedButtons com 3 filtros */}
      {/* Lista de convites pendentes (quando filtro = 'invites' ou sempre visivel no topo) */}
      {/* Lista de eventos */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateSharedShow}
        label="Novo Compartilhado"
      />
    </ScreenContainer>
  );
};
```

### 6.5 Mensagens de Estado Vazio

```typescript
const getEmptyMessage = () => {
  switch (filter) {
    case 'myShared':
      return {
        icon: 'account-group',
        title: 'Nenhum evento compartilhado',
        description: 'Crie um evento e compartilhe com seus contatos',
      };
    case 'participating':
      return {
        icon: 'account-group',
        title: 'Nenhum convite aceito',
        description: 'Eventos que voce aceitar participar aparecerao aqui',
      };
    case 'invites':
      return {
        icon: 'email-outline',
        title: 'Nenhum convite pendente',
        description: 'Quando alguem compartilhar um evento com voce, aparecera aqui',
      };
  }
};
```

---

## 7. CreateSharedShowScreen - Fluxo Completo

### 7.1 Descricao

Nova tela (ou copia adaptada da `CreateShowScreen` atual) para criacao de eventos compartilhados. Mantem o fluxo completo de 6 steps incluindo o step de compartilhamento.

### 7.2 Abordagem de Implementacao

**Opcao recomendada**: Copiar a `CreateShowScreen` atual para `CreateSharedShowScreen` e manter o fluxo completo com as seguintes diferencas:

1. **Step 4 (Custos)**: mantém seletor de scope (`event_shared` / `owner_private`)
2. **Step 5 (Compartilhar)**: mantém o `ParticipantSelector`
3. **handleConfirm**: mantém a logica de `cloudShowRepository.create` + `shareShow`
4. **isShared**: sempre `true` ao criar
5. **Apos confirmar**: navega de volta para `SharedShows` (nao `Shows`)

### 7.3 Fluxo (6 Steps)

```
Step 1: Titulo e Local (igual ao individual)
Step 2: Data e Horario (igual ao individual)
Step 3: Artista e Cache (igual ao individual)
Step 4: Custos (com seletor de scope: Geral do Evento / Meu Custo privado)
Step 5: Compartilhar (selecionar contatos para convidar)
Step 6: Confirmacao (com secao de compartilhamento)
```

### 7.4 Diferenca na Navegacao de Retorno

```typescript
// Apos criar evento compartilhado, voltar para SharedShows
setTimeout(() => {
  navigation.reset({
    index: 1,
    routes: [{ name: 'Home' }, { name: 'SharedShows' }],
  });
}, 1500);
```

### 7.5 Step 5 - Compartilhar (obrigatorio)

No evento compartilhado, o step de compartilhamento deve ser **obrigatorio** (pelo menos 1 participante):

```typescript
const handleShareNext = () => {
  if (selectedParticipantIds.length === 0) {
    showSnackbar('Selecione pelo menos um participante para compartilhar');
    return;
  }
  setCurrentStep('confirm');
};

// Remover botao "Pular" - compartilhamento e obrigatorio neste fluxo
```

Caso o usuario nao tenha contatos aceitos, exibir mensagem orientando a adicionar contatos primeiro:

```typescript
if (acceptedContacts.length === 0) {
  return (
    <EmptyState
      icon="account-group"
      title="Nenhum contato disponivel"
      description="Adicione contatos primeiro para poder compartilhar eventos"
    />
  );
}
```

---

## 8. Atualizacoes no Modelo Show

### 8.1 Garantir isShared Correto

Ao criar um evento individual, garantir `isShared: false`:

```typescript
// Em useShows.createShow (ou showRepository.create)
// O campo isShared deve ser false por padrao
const newShow: Show = {
  ...showData,
  isShared: false,
  // ... outros campos ...
};
```

Ao criar um evento compartilhado, garantir `isShared: true`:

```typescript
// Em CreateSharedShowScreen.handleConfirm
// Antes de chamar createShow, setar isShared: true
// Ou: apos compartilhar com sucesso, atualizar o show: updateShow(id, { isShared: true })
```

### 8.2 Nenhuma Mudanca no Tipo Show

O tipo `Show` em `src/types/index.ts` ja possui o campo `isShared: boolean` e nao precisa de alteracao. A distincao entre individual e compartilhado sera feita por:

- `isShared === false` -> Evento Individual (exibido em ShowsScreen)
- `isShared === true` -> Evento Compartilhado (exibido em SharedShowsScreen)

---

## 9. Atualizacoes na HomeScreen

### 9.1 Proximo Evento

O card "Proximo Evento" deve continuar mostrando o proximo evento independente de ser individual ou compartilhado. Nao precisa mudar.

### 9.2 Estatisticas do Mes

As estatisticas devem continuar incluindo tanto eventos individuais quanto compartilhados. Nao precisa mudar.

### 9.3 Badge de Convites

Adicionar indicador visual no botao "Compartilhados" quando houver convites pendentes:

```typescript
<BigButton
  label={`Compartilhados${pendingInvites.length > 0 ? ` (${pendingInvites.length})` : ''}`}
  icon="account-group"
  onPress={() => navigation.navigate('SharedShows')}
  style={styles.halfButton}
/>
```

---

## 10. Atualizacoes nos Exports

### 10.1 src/screens/index.ts

Adicionar exports das novas telas:

```typescript
export { SharedShowsScreen } from './SharedShowsScreen';
export { CreateSharedShowScreen } from './CreateSharedShowScreen';
```

### 10.2 Atualizacao do AppNavigator

Importar e registrar as novas telas conforme secao 2.3.

---

## 11. Resumo dos Arquivos

### 11.1 Arquivos Novos

| Arquivo | Descricao |
|---|---|
| `src/screens/SharedShowsScreen.tsx` | Tela de listagem de eventos compartilhados |
| `src/screens/CreateSharedShowScreen.tsx` | Tela de criacao de evento compartilhado (copia adaptada de CreateShowScreen) |

### 11.2 Arquivos Modificados

| Arquivo | Modificacao |
|---|---|
| `src/types/index.ts` | Adicionar rotas `SharedShows` e `CreateSharedShow` ao `RootStackParamList` |
| `src/navigation/AppNavigator.tsx` | Registrar novas rotas e importar novas telas |
| `src/screens/index.ts` | Exportar novas telas |
| `src/screens/HomeScreen.tsx` | Substituir botao "Eventos" por "Meus Eventos" + "Compartilhados" lado a lado |
| `src/screens/ShowsScreen.tsx` | Remover aba "Compartilhados", remover merge com sharedWithMe, filtrar apenas `!isShared` |
| `src/screens/CreateShowScreen.tsx` | Remover Step 5 (Share), remover logica de compartilhamento, simplificar custos |

### 11.3 Arquivos Nao Modificados

| Arquivo | Motivo |
|---|---|
| `src/components/ShowCard.tsx` | Ja possui logica para owner/participante, sem mudancas |
| `src/hooks/useShows.ts` | Sem mudancas - os filtros sao feitos nas telas |
| `src/hooks/useSharedShows.ts` | Sem mudancas - usado pela nova SharedShowsScreen |
| `src/services/*` | Sem mudancas nos repositorios |
| `src/screens/ParticipantShowScreen.tsx` | Sem mudancas - continua sendo a visao do participante |
| `src/screens/ShowParticipantsScreen.tsx` | Sem mudancas - continua gerenciando participantes |

---

## 12. Ordem de Implementacao (Passo a Passo)

### Passo 1: Atualizar tipos de navegacao

**Arquivo**: `src/types/index.ts`

Adicionar as novas rotas ao `RootStackParamList`:

```typescript
SharedShows: undefined;
CreateSharedShow: { showId?: string };
```

---

### Passo 2: Criar SharedShowsScreen

**Arquivo**: `src/screens/SharedShowsScreen.tsx`

1. Copiar a estrutura base da `ShowsScreen`
2. Substituir filtros por `myShared` / `participating` / `invites`
3. Usar `useSharedShows` para dados
4. Manter secao de convites pendentes
5. FAB navega para `CreateSharedShow`
6. Editar evento owner -> `CreateSharedShow`, participante -> `ParticipantShow`

---

### Passo 3: Criar CreateSharedShowScreen

**Arquivo**: `src/screens/CreateSharedShowScreen.tsx`

1. Copiar a `CreateShowScreen` atual inteira
2. Renomear componente para `CreateSharedShowScreen`
3. Ajustar navegacao de retorno para `SharedShows`
4. Tornar step de compartilhamento obrigatorio (remover "Pular")
5. Manter custos com seletor de scope
6. Manter logica de `cloudShowRepository.create` + `shareShow` no confirm

---

### Passo 4: Simplificar CreateShowScreen (Individual)

**Arquivo**: `src/screens/CreateShowScreen.tsx`

1. Remover Step `share` do type `Step`
2. Remover imports: `useContacts`, `useSharedShows`, `ParticipantSelector`, `cloudShowRepository`
3. Remover estados: `selectedParticipantIds`, `canShare`, `acceptedContacts`
4. Remover handlers: `handleShareNext`, `handleSkipShare`
5. Remover `renderShareStep`
6. Atualizar `handleCostsNext` para ir direto ao `confirm`
7. Atualizar `handleBack` no step `confirm` para voltar ao `costs`
8. Simplificar custos: remover seletor de scope, todos custos sao `owner_private`
9. Remover logica de compartilhamento do `handleConfirm`
10. Atualizar step indicator para 5 steps

---

### Passo 5: Simplificar ShowsScreen (Individual)

**Arquivo**: `src/screens/ShowsScreen.tsx`

1. Remover import `useSharedShows`
2. Remover aba `shared` do `SegmentedButtons`
3. Remover secao de convites pendentes
4. Atualizar `filterShows` para filtrar `!isShared` em todos os filtros
5. Remover merge com `sharedWithMe`
6. Remover `handleRespondInvite`
7. Atualizar `FilterType` para remover `'shared'`

---

### Passo 6: Atualizar HomeScreen

**Arquivo**: `src/screens/HomeScreen.tsx`

1. Substituir `BigButton "Eventos"` por dois botoes lado a lado
2. Botao "Meus Eventos" -> navega para `Shows`
3. Botao "Compartilhados" -> navega para `SharedShows`
4. Adicionar indicador de convites pendentes no botao "Compartilhados"
5. Importar `useSharedShows` para acessar `pendingInvites.length`

---

### Passo 7: Atualizar exports e navegacao

**Arquivos**:
- `src/screens/index.ts` - Exportar `SharedShowsScreen` e `CreateSharedShowScreen`
- `src/navigation/AppNavigator.tsx` - Registrar rotas `SharedShows` e `CreateSharedShow`

---

### Passo 8: Testar fluxos

1. **Evento Individual**:
   - Home -> "Meus Eventos" -> FAB "Novo Evento" -> preencher 5 steps -> Confirmar
   - Verificar que o evento aparece na lista de "Meus Eventos" (ShowsScreen)
   - Verificar que o evento NAO aparece em "Compartilhados" (SharedShowsScreen)

2. **Evento Compartilhado**:
   - Home -> "Compartilhados" -> FAB "Novo Compartilhado" -> preencher 6 steps -> Confirmar
   - Verificar que o evento aparece em "Compartilhados" (SharedShowsScreen)
   - Verificar que o evento NAO aparece em "Meus Eventos" (ShowsScreen)
   - Verificar que o participante recebe o convite

3. **Convites Pendentes**:
   - Verificar que o badge de convites aparece no botao "Compartilhados" da Home
   - Verificar que aceitar/recusar funciona corretamente

4. **Edicao**:
   - Evento individual: editar via ShowsScreen -> CreateShowScreen (sem step de share)
   - Evento compartilhado (owner): editar via SharedShowsScreen -> CreateSharedShowScreen
   - Evento compartilhado (participante): visualizar via SharedShowsScreen -> ParticipantShowScreen

5. **Dashboard**:
   - Proximo evento mostra o mais proximo independente de ser individual ou compartilhado
   - Estatisticas do mes incluem ambos os tipos

---

## 13. Consideracoes

- **Nao duplicar logica de negocio**: As duas telas de criacao compartilham a mesma base. Considerar extrair os steps em componentes reutilizaveis se a duplicacao ficar grande.
- **Retrocompatibilidade**: Eventos ja existentes com `isShared: true` serao exibidos na tela de compartilhados. Eventos com `isShared: false` ou `undefined` serao exibidos na tela individual.
- **Offline**: Eventos individuais funcionam 100% offline. Eventos compartilhados precisam de conexao para compartilhar, mas podem ser criados offline e compartilhados depois.
- **Custos**: No evento individual, todos os custos usam scope `owner_private`. No evento compartilhado, o owner pode escolher entre `event_shared` e `owner_private`.
- **Performance**: Nenhum impacto - a separacao e apenas de UI/navegacao.
