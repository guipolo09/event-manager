# 🎸 Proposta de Migração: App de Shows Musicais

**De:** Gerenciador de Salão de Manicure
**Para:** Gerenciador de Shows e Eventos para Músicos Freelancers

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Análise do Domínio](#análise-do-domínio)
3. [Mapeamento de Conceitos](#mapeamento-de-conceitos)
4. [Nova Estrutura de Dados](#nova-estrutura-de-dados)
5. [Funcionalidades Necessárias](#funcionalidades-necessárias)
6. [Sugestões de UX/UI](#sugestões-de-uxui)
7. [Plano de Implementação](#plano-de-implementação)
8. [Relatórios e Analytics](#relatórios-e-analytics)
9. [Perguntas para Definição](#perguntas-para-definição)

---

## 🎯 Visão Geral

### Objetivo
Transformar o aplicativo atual em uma ferramenta completa para músicos freelancers gerenciarem seus shows, incluindo:
- ✅ Cadastro de shows/eventos
- ✅ Registro de cachê (valores recebidos)
- ✅ Gerenciamento de artistas colaboradores
- ✅ Integração com Google Calendar (manter)
- ✅ Relatórios mensais de shows e receitas
- ✅ Interface fluida, fácil e intuitiva

### Filosofia do Novo App
- **Rapidez**: Cadastrar um show em menos de 30 segundos
- **Visual**: Cards com informações visuais (local, cachê, artistas)
- **Mobile-first**: Otimizado para uso rápido no celular
- **Offline-first**: Funciona sem internet, sincroniza quando possível

---

## 🔄 Análise do Domínio

### Domínio Atual: Salão de Manicure

**Entidades Principais:**
- **Serviço**: Tipo de procedimento (ex: Unha em gel, Pedicure)
- **Agendamento**: Cliente marca um serviço em determinado horário
- **Horários**: Slots de tempo disponíveis (8h-18h, 30 em 30 min)

**Regras de Negócio:**
- Um horário não pode ter dois agendamentos simultâneos
- Duração do serviço determina o fim do agendamento
- Feriados bloqueiam agendamentos

**Fluxo Principal:**
1. Cadastrar serviços (tipos de procedimentos)
2. Cliente escolhe serviço
3. Cliente escolhe data e horário
4. Sistema confirma agendamento

---

### Novo Domínio: Shows Musicais

**Entidades Principais:**
- **Show/Evento**: Apresentação musical em determinado local
- **Local**: Onde o show acontece (bar, casa de shows, evento privado)
- **Artistas/Banda**: Com quem você toca (solo, banda fixa, convidados)
- **Cachê**: Valor recebido pelo show
- **Setlist** (opcional): Músicas tocadas

**Regras de Negócio:**
- Um músico pode ter múltiplos shows no mesmo dia (raro, mas possível)
- Shows têm horário de início e fim (ex: 21h-00h)
- Cachê pode ser fixo, por hora, ou percentual
- Podem ter múltiplos artistas no mesmo show
- Status do show: Confirmado, Tentativo, Realizado, Cancelado

**Fluxo Principal:**
1. Cadastrar um novo show (data, local, horário)
2. Adicionar informações financeiras (cachê)
3. Adicionar artistas colaboradores (opcional)
4. Sincronizar com Google Calendar
5. Após o show, marcar como realizado
6. Gerar relatórios mensais de shows e receita

---

## 🗺️ Mapeamento de Conceitos

### Migração Direta (Conceitos Similares)

| Conceito Antigo | Conceito Novo | Mudanças |
|----------------|---------------|----------|
| **Service** (Serviço) | **Show/Event** (Show/Evento) | ✅ Manter estrutura base |
| `serviceName` | `showTitle` / `eventName` | Renomear campo |
| `durationMinutes` | `durationMinutes` | ✅ Manter igual |
| **Appointment** (Agendamento) | **Show** (Show) | ⚠️ Conceito diferente! |
| `clientName` | ❌ Remover | Não se aplica |
| `date` + `startTime` | `date` + `startTime` | ✅ Manter |
| `calendarEventId` | `calendarEventId` | ✅ Manter |
| **Settings** (Configurações) | **Settings** | ✅ Manter estrutura |
| `businessHours` | `preferredHours` | Renomear (mais flexível) |
| `holidays` | `unavailableDates` | Renomear |

### Novos Conceitos (Não Existem Atualmente)

| Conceito | Descrição | Prioridade |
|----------|-----------|------------|
| **Venue** (Local) | Casa de shows, bar, evento | 🔴 Alta |
| **Fee/Payment** (Cachê) | Valor recebido pelo show | 🔴 Alta |
| **Artists/Collaborators** | Músicos que tocam junto | 🟡 Média |
| **Show Status** | Confirmado, Tentativo, Realizado, Cancelado | 🔴 Alta |
| **Monthly Report** | Relatório mensal de shows e receita | 🟡 Média |
| **Setlist** (opcional) | Lista de músicas tocadas | 🟢 Baixa |
| **Equipment** (opcional) | Equipamento usado no show | 🟢 Baixa |

---

## 📊 Nova Estrutura de Dados

### 1. Show (Entidade Principal)

```typescript
interface Show {
  id: string;

  // Informações básicas
  title: string;                    // "Show no Bar do João"
  venue: Venue;                     // Local do show
  date: string;                     // YYYY-MM-DD
  startTime: string;                // HH:mm (ex: "21:00")
  endTime: string;                  // HH:mm (ex: "00:00")
  durationMinutes: number;          // Calculado automaticamente

  // Informações financeiras
  fee: Fee;                         // Cachê/pagamento

  // Artistas
  artists: Artist[];                // Quem toca junto (pode incluir você)

  // Status e metadata
  status: ShowStatus;               // confirmed | tentative | completed | cancelled
  notes?: string;                   // Observações gerais

  // Opcional (Fase 2)
  setlist?: string[];               // Lista de músicas
  equipment?: string[];             // Equipamento usado

  // Integração
  calendarEventId?: string;         // ID do Google Calendar

  // Auditoria
  createdAt: string;
  updatedAt: string;
}

// Tipos auxiliares
type ShowStatus = 'confirmed' | 'tentative' | 'completed' | 'cancelled';

interface Venue {
  id: string;
  name: string;                     // "Bar do João"
  type: VenueType;                  // bar | venue | private | festival | other
  address?: string;                 // "Rua X, 123 - São Paulo"
  contact?: {
    name?: string;
    phone?: string;
    email?: string;
  };
}

type VenueType = 'bar' | 'venue' | 'private' | 'festival' | 'wedding' | 'corporate' | 'other';

interface Fee {
  amount: number;                   // 500.00
  currency: string;                 // "BRL"
  type: FeeType;                    // fixed | hourly | percentage
  paid: boolean;                    // Se já foi pago
  paidDate?: string;                // YYYY-MM-DD (quando foi pago)
  notes?: string;                   // "50% adiantado"
}

type FeeType = 'fixed' | 'hourly' | 'percentage' | 'other';

interface Artist {
  id: string;
  name: string;                     // "João Silva (Baixo)"
  role?: string;                    // "Guitarrista", "Vocalista", etc
  isMainArtist?: boolean;           // Se é você (músico principal)
}
```

### 2. DTOs (Data Transfer Objects)

```typescript
interface CreateShowDTO {
  title: string;
  venueId: string;                  // Referência a um local existente ou novo
  date: string;
  startTime: string;
  endTime: string;

  // Financeiro
  feeAmount: number;
  feeType: FeeType;
  feePaid?: boolean;

  // Opcional
  artistIds?: string[];             // IDs de artistas existentes
  notes?: string;
  status?: ShowStatus;              // Default: 'confirmed'
}

interface UpdateShowDTO {
  title?: string;
  venueId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;

  feeAmount?: number;
  feeType?: FeeType;
  feePaid?: boolean;
  feePaidDate?: string;

  artistIds?: string[];
  notes?: string;
  status?: ShowStatus;
}

interface CreateVenueDTO {
  name: string;
  type: VenueType;
  address?: string;
  contactName?: string;
  contactPhone?: string;
}

interface CreateArtistDTO {
  name: string;
  role?: string;
  isMainArtist?: boolean;
}
```

### 3. Configurações Atualizadas

```typescript
interface AppSettings {
  // Horários preferenciais (mais flexível que "business hours")
  preferredHours?: {
    start: number;                  // Ex: 18 (6 PM)
    end: number;                    // Ex: 2 (2 AM do dia seguinte)
  };

  // Tema
  theme: ThemeMode;                 // 'light' | 'dark'

  // Datas indisponíveis (feriados, férias, etc)
  unavailableDates: string[];       // Array de YYYY-MM-DD

  // Configurações de relatório
  reportSettings?: {
    defaultCurrency: string;        // "BRL"
    showOnlyPaidShows: boolean;     // Filtrar apenas shows pagos nos relatórios
  };

  // Metadata
  createdAt: string;
  updatedAt: string;
}
```

---

## ✨ Funcionalidades Necessárias

### 🔴 Prioridade ALTA (MVP - Versão 1.0)

#### 1. CRUD de Shows
- ✅ Criar novo show
- ✅ Editar show existente
- ✅ Deletar show
- ✅ Listar shows (filtros: próximos, todos, por mês)
- ✅ Marcar show como realizado/cancelado

**Fluxo de Criação de Show (Wizard de 5 etapas):**
1. **Título e Local**: Nome do show + selecionar local (existente ou criar novo)
2. **Data e Horário**: Escolher data + hora início/fim
3. **Cachê**: Valor + tipo (fixo/hora) + se já foi pago
4. **Artistas** (opcional): Adicionar colaboradores
5. **Confirmação**: Revisar tudo antes de salvar

#### 2. CRUD de Locais (Venues)
- ✅ Cadastrar locais frequentes (ex: "Bar do João", "Casa X")
- ✅ Listar locais
- ✅ Editar/deletar locais
- ✅ Histórico: Quantos shows já fez em cada local

#### 3. CRUD de Artistas
- ✅ Cadastrar artistas colaboradores
- ✅ Listar artistas
- ✅ Editar/deletar artistas
- ✅ Marcar artista principal (você mesmo)

#### 4. Relatório Mensal Básico
- ✅ Total de shows no mês
- ✅ Total de receita (cachê) no mês
- ✅ Filtrar por mês/ano
- ✅ Separar: Shows pagos vs não pagos
- ✅ Exportar para compartilhar (futuro: PDF ou imagem)

#### 5. Integração Google Calendar
- ✅ Manter integração atual
- ✅ Criar evento ao salvar show
- ✅ Atualizar evento ao editar show
- ✅ Deletar evento ao cancelar/deletar show

---

### 🟡 Prioridade MÉDIA (Versão 1.1)

#### 6. Dashboard/Home Aprimorado
- Total de shows este mês
- Próximo show (card destacado)
- Receita total do mês
- Atalhos rápidos

#### 7. Filtros e Buscas Avançadas
- Filtrar shows por status
- Filtrar por local
- Filtrar por artista
- Buscar por nome do show

#### 8. Gestão Financeira
- Marcar cachê como pago/não pago
- Adicionar data de pagamento
- Relatório de shows não pagos (a receber)

#### 9. Setlist (Lista de Músicas)
- Adicionar músicas ao show
- Reutilizar setlists de shows anteriores
- Banco de músicas favoritas

---

### 🟢 Prioridade BAIXA (Versão 2.0+)

#### 10. Exportação de Relatórios
- PDF mensal
- Compartilhar via WhatsApp/Email
- Gráficos de receita ao longo do tempo

#### 11. Fotos e Mídia
- Adicionar fotos do show
- Galeria de shows realizados

#### 12. Equipamento
- Cadastrar equipamentos usados
- Checklist pré-show

#### 13. Notas e Observações
- Anotações sobre o show
- Feedbacks e lembretes

---

## 🎨 Sugestões de UX/UI

### 1. Cores e Tema

**Opção 1: Manter Rosa (Atual)**
- Primária: `#E91E63` (Rosa vibrante)
- Adequado para eventos, moderno

**Opção 2: Tema Musical (Recomendado)**
- Primária: `#FF5722` (Laranja/Coral - energia, música)
- Ou: `#673AB7` (Roxo profundo - criatividade, arte)
- Ou: `#2196F3` (Azul - profissional, clean)

**Sugestão:** Adicionar em Settings a opção de escolher entre 3-4 paletas de cores.

---

### 2. Navegação Principal (Home Screen)

#### Opção A: Cards Grandes (Atual)
```
┌─────────────────────────────┐
│  🎸 Meus Shows              │
│  15 shows este mês          │
└─────────────────────────────┘

┌─────────────────────────────┐
│  📍 Locais                  │
│  8 locais cadastrados       │
└─────────────────────────────┘

┌─────────────────────────────┐
│  💰 Relatório               │
│  R$ 4.500 este mês          │
└─────────────────────────────┘
```

#### Opção B: Dashboard + Ações Rápidas (Recomendado)
```
┌─────────────────────────────────────┐
│  📅 Próximo Show                    │
│  ─────────────────────────────────  │
│  Show no Bar do João                │
│  Sábado, 25 Jan · 21:00            │
│  R$ 500,00 · 🎸 + 2 artistas       │
└─────────────────────────────────────┘

┌──────────────┬──────────────────────┐
│ 15 Shows     │  R$ 4.500            │
│ Este mês     │  Receita             │
└──────────────┴──────────────────────┘

[➕ Novo Show]  [📊 Relatórios]  [⚙️ Config]
```

**Justificativa:** Músicos querem ver rapidamente:
1. Quando é o próximo show
2. Quanto estão ganhando no mês
3. Adicionar um novo show com 1 toque

---

### 3. Listagem de Shows

#### Tela "Meus Shows" (Similar ao Schedule atual)

**Filtros no topo:**
```
[ Próximos ]  [ Este Mês ]  [ Todos ]  [ Realizados ]
```

**Card de Show:**
```
┌─────────────────────────────────────────┐
│ 🎸 Show no Bar do João                  │ ← Título
│ ──────────────────────────────────────  │
│ 📍 Bar do João - Centro                 │ ← Local
│ 📅 Sáb, 25 Jan · 21:00 - 00:00         │ ← Data/Hora
│ 💰 R$ 500 (Pago ✓)                     │ ← Cachê
│ 👥 João Silva, Maria Costa              │ ← Artistas
│                                         │
│           [Editar]  [Cancelar]          │
└─────────────────────────────────────────┘
```

**Status Visual:**
- **Verde**: Show confirmado (borda verde)
- **Amarelo**: Tentativo (borda amarela)
- **Cinza**: Realizado (fundo levemente cinza)
- **Vermelho**: Cancelado (texto riscado)

---

### 4. Criação de Show (Wizard)

**Melhorias no fluxo atual:**

#### Passo 1: Título e Local
```
┌─────────────────────────────┐
│ Título do Show              │
│ ┌─────────────────────────┐ │
│ │ Ex: Show no Bar do João │ │
│ └─────────────────────────┘ │
│                             │
│ Local                       │
│ ┌─────────────────────────┐ │
│ │ [Selecionar...]         │ │  ← Dropdown
│ └─────────────────────────┘ │
│ ou                          │
│ [➕ Cadastrar novo local]   │
└─────────────────────────────┘
```

#### Passo 2: Data e Horário
```
┌─────────────────────────────┐
│ Data                        │
│ ┌─────────────────────────┐ │
│ │ 📅 25/01/2026          │ │  ← Date Picker
│ └─────────────────────────┘ │
│                             │
│ Horário                     │
│ ┌───────┐      ┌───────┐   │
│ │ 21:00 │  até │ 00:00 │   │  ← Time Pickers
│ └───────┘      └───────┘   │
│                             │
│ Duração: 3h 00min           │  ← Calculado auto
└─────────────────────────────┘
```

#### Passo 3: Cachê
```
┌─────────────────────────────┐
│ Valor do Cachê              │
│ ┌─────────────────────────┐ │
│ │ R$ 500,00               │ │  ← Input numérico
│ └─────────────────────────┘ │
│                             │
│ Tipo de Cachê               │
│ ( ) Valor fixo              │  ← Radio buttons
│ ( ) Por hora                │
│ ( ) Percentual da bilheteria│
│                             │
│ ☑ Cachê já foi pago         │  ← Checkbox
│                             │
│ Observações (opcional)      │
│ ┌─────────────────────────┐ │
│ │ 50% adiantado           │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

#### Passo 4: Artistas (Opcional)
```
┌─────────────────────────────┐
│ Quem toca junto?            │
│                             │
│ [Pular este passo]          │  ← Sempre opcional
│                             │
│ Artistas selecionados:      │
│ ┌─────────────────────────┐ │
│ │ ☑ João Silva (Baixo)    │ │
│ │ ☐ Maria Costa (Vocal)   │ │
│ │ ☐ Pedro Drums           │ │
│ └─────────────────────────┘ │
│                             │
│ [➕ Adicionar novo artista] │
└─────────────────────────────┘
```

#### Passo 5: Confirmação
```
┌─────────────────────────────────────┐
│ ✅ Confirme os dados do show        │
│ ───────────────────────────────────  │
│ 🎸 Show no Bar do João              │
│ 📍 Bar do João - Centro             │
│ 📅 Sábado, 25 Jan 2026              │
│ 🕒 21:00 - 00:00 (3h)               │
│ 💰 R$ 500 (Valor fixo, pago ✓)     │
│ 👥 João Silva, Maria Costa          │
│                                     │
│ ☑ Adicionar ao Google Calendar     │
│                                     │
│     [← Voltar]  [Salvar Show]      │
└─────────────────────────────────────┘
```

---

### 5. Tela de Locais (Nova)

```
┌────────────────────────────────────┐
│ 📍 Locais                     [+]  │
├────────────────────────────────────┤
│                                    │
│ ┌────────────────────────────────┐ │
│ │ 🍺 Bar do João                 │ │
│ │ Centro · Bar                   │ │
│ │ 12 shows realizados            │ │
│ │             [Editar] [Deletar] │ │
│ └────────────────────────────────┘ │
│                                    │
│ ┌────────────────────────────────┐ │
│ │ 🎤 Casa de Shows X             │ │
│ │ Zona Sul · Casa de Shows       │ │
│ │ 5 shows realizados             │ │
│ │             [Editar] [Deletar] │ │
│ └────────────────────────────────┘ │
│                                    │
└────────────────────────────────────┘
```

---

### 6. Tela de Artistas (Nova)

```
┌────────────────────────────────────┐
│ 👥 Artistas                   [+]  │
├────────────────────────────────────┤
│                                    │
│ ┌────────────────────────────────┐ │
│ │ 🎸 Você (Guitarrista)      ⭐  │ │  ← Artista principal
│ │ 15 shows este mês              │ │
│ └────────────────────────────────┘ │
│                                    │
│ ┌────────────────────────────────┐ │
│ │ 🥁 João Silva (Baixista)       │ │
│ │ 8 shows juntos                 │ │
│ │             [Editar] [Deletar] │ │
│ └────────────────────────────────┘ │
│                                    │
│ ┌────────────────────────────────┐ │
│ │ 🎤 Maria Costa (Vocalista)     │ │
│ │ 3 shows juntos                 │ │
│ │             [Editar] [Deletar] │ │
│ └────────────────────────────────┘ │
│                                    │
└────────────────────────────────────┘
```

---

### 7. Relatório Mensal

```
┌─────────────────────────────────────┐
│ 📊 Relatório                        │
├─────────────────────────────────────┤
│                                     │
│ Mês: [ Janeiro 2026  ▼ ]           │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │   📅 Total de Shows             │ │
│ │   15 shows                      │ │
│ │                                 │ │
│ │   💰 Receita Total              │ │
│ │   R$ 4.500,00                   │ │
│ │                                 │ │
│ │   ✅ Shows Pagos                │ │
│ │   12 de 15 (80%)                │ │
│ │                                 │ │
│ │   ⏰ Horas Tocadas              │ │
│ │   45 horas                      │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ 📍 Locais Mais Frequentes       │ │
│ │ ─────────────────────────────── │ │
│ │ 1. Bar do João (6 shows)        │ │
│ │ 2. Casa de Shows X (4 shows)    │ │
│ │ 3. Outros (5 shows)             │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ 💸 A Receber                    │ │
│ │ ─────────────────────────────── │ │
│ │ Show no Bar Y - R$ 300          │ │
│ │ Evento Z - R$ 400               │ │
│ │                                 │ │
│ │ Total: R$ 700                   │ │
│ └─────────────────────────────────┘ │
│                                     │
│        [📤 Compartilhar]            │
│                                     │
└─────────────────────────────────────┘
```

---

## 🚀 Plano de Implementação

### Fase 1: Refatoração de Base (1-2 dias)

**Objetivo:** Preparar a arquitetura sem quebrar o app atual

#### Tarefas:
1. ✅ Criar novos tipos (`Show`, `Venue`, `Artist`, `Fee`)
2. ✅ Renomear tipos antigos mas manter retrocompatibilidade
3. ✅ Criar repositórios novos:
   - `showRepository.ts`
   - `venueRepository.ts`
   - `artistRepository.ts`
4. ✅ Criar hooks:
   - `useShows.ts`
   - `useVenues.ts`
   - `useArtists.ts`
5. ✅ Atualizar constantes e mensagens

**Resultado:** Código base pronto, app atual ainda funciona.

---

### Fase 2: CRUD de Locais e Artistas (1 dia)

**Objetivo:** Cadastrar locais e artistas antes de shows

#### Tarefas:
1. ✅ Criar `VenuesScreen.tsx` (listagem)
2. ✅ Criar `CreateVenueScreen.tsx` (formulário simples)
3. ✅ Criar `ArtistsScreen.tsx` (listagem)
4. ✅ Criar `CreateArtistScreen.tsx` (formulário simples)
5. ✅ Adicionar rotas na navegação
6. ✅ Criar componentes `VenueCard.tsx` e `ArtistCard.tsx`

**Resultado:** Consegue cadastrar locais e artistas.

---

### Fase 3: CRUD de Shows (2-3 dias)

**Objetivo:** Substituir agendamentos por shows

#### Tarefas:
1. ✅ Criar `ShowsScreen.tsx` (substituir `ScheduleScreen.tsx`)
2. ✅ Criar `CreateShowScreen.tsx` (wizard de 5 etapas):
   - Passo 1: Título e Local
   - Passo 2: Data e Horário
   - Passo 3: Cachê
   - Passo 4: Artistas (opcional)
   - Passo 5: Confirmação
3. ✅ Criar `ShowCard.tsx` (substituir `AppointmentCard.tsx`)
4. ✅ Implementar filtros (Próximos, Este Mês, Todos, Realizados)
5. ✅ Atualizar integração com Google Calendar
6. ✅ Migrar dados antigos (se necessário)

**Resultado:** App funcional com shows ao invés de agendamentos.

---

### Fase 4: Dashboard e Home (1 dia)

**Objetivo:** Home screen focado em músicos

#### Tarefas:
1. ✅ Redesenhar `HomeScreen.tsx`:
   - Card "Próximo Show"
   - Estatísticas do mês (shows e receita)
   - Botões de ação rápida
2. ✅ Atualizar navegação (remover "Serviços", adicionar "Locais", "Artistas")

**Resultado:** Interface intuitiva e focada no objetivo.

---

### Fase 5: Relatórios (1-2 dias)

**Objetivo:** Relatório mensal de shows e receita

#### Tarefas:
1. ✅ Criar `ReportsScreen.tsx`
2. ✅ Implementar filtro por mês/ano
3. ✅ Calcular estatísticas:
   - Total de shows
   - Receita total
   - Shows pagos vs não pagos
   - Horas tocadas
   - Locais mais frequentes
   - Shows a receber
4. ✅ Criar componentes de visualização (cards de estatísticas)

**Resultado:** Visão completa do mês financeiro.

---

### Fase 6: Gestão Financeira (1 dia)

**Objetivo:** Marcar shows como pagos, data de pagamento

#### Tarefas:
1. ✅ Adicionar botão "Marcar como pago" no `ShowCard`
2. ✅ Tela de detalhes do show com informações financeiras
3. ✅ Filtro "A receber" nos shows
4. ✅ Atualizar relatório com separação "Pago vs Não Pago"

**Resultado:** Controle financeiro básico.

---

### Fase 7: Polimento e Ajustes (1 dia)

**Objetivo:** Melhorias de UX e performance

#### Tarefas:
1. ✅ Ajustar cores e tema (se necessário)
2. ✅ Animações de transição
3. ✅ Loading states
4. ✅ Mensagens de erro amigáveis
5. ✅ Testes manuais completos
6. ✅ Atualizar README.md

**Resultado:** App pronto para uso.

---

### Fase 8 (Opcional): Funcionalidades Extras

- Setlist (lista de músicas)
- Exportar relatório como PDF
- Fotos de shows
- Equipamento
- Gráficos de evolução

---

## 📈 Relatórios e Analytics

### Relatório Mensal (Essencial)

**Informações:**
- ✅ Total de shows no mês
- ✅ Receita total (soma de todos os cachês)
- ✅ Shows pagos vs não pagos
- ✅ Horas totais tocadas
- ✅ Locais mais frequentes
- ✅ Artistas mais frequentes
- ✅ Shows a receber (não pagos)

**Filtros:**
- Por mês/ano
- Apenas shows pagos
- Por local específico
- Por artista específico

---

### Relatório Anual (Futuro)

- Total de shows no ano
- Receita total anual
- Média de cachê por show
- Mês mais lucrativo
- Gráfico de evolução mensal

---

### Exportação

**Formatos:**
- 📸 Imagem (para compartilhar no Instagram Stories)
- 📄 PDF (para documentação pessoal)
- 📊 CSV (para importar em planilhas)

---

## ✅ Definições Aprovadas pelo Usuário

### 1. Nomenclatura
**Decisão:** **"Evento"**
- Exemplo: "Evento no Bar do João"
- Mais formal e abrangente para diferentes tipos de apresentações

### 2. Artista Principal
**Decisão:** Sempre é o usuário que toca, **MAS** pode escolher para qual artista/banda está tocando.
- Sistema permite cadastrar eventos para diferentes artistas
- Útil quando gerencia shows de outros artistas também
- Campo obrigatório: "Tocando para qual artista/banda?"

### 3. Cachê
**Decisão:** Valor fixo por evento
- Sempre valor único por evento (não por hora ou percentual)
- Definido durante cadastro
- **Pode ser R$ 0,00** (shows gratuitos ou a combinar)

### 4. Moeda
**Decisão:** Apenas BRL (Real Brasileiro)
- Simplifica interface (não precisa selecionar moeda)
- Formato sempre R$ XXX,XX

### 5. Eventos no Mesmo Dia
**Decisão:** Raramente acontece
- Por isso é importante anotar horário de início e fim
- Sistema pode mostrar aviso ao cadastrar evento no mesmo dia

### 6. Status de Evento
**Decisão:** 4 status personalizados:
- ✅ **Confirmado**: Evento anotado e vai acontecer
- 🎵 **Realizado**: Já aconteceu
- ❌ **Cancelado**: Cancelado com antecedência ou durante (chuva, etc)
- 📅 **Data Segurada**: Artista pediu para segurar a data mas ainda não confirmou

### 7. Integração Google Calendar
**Decisão:** Sempre sincronizar automaticamente
- Sem checkbox (sincroniza direto)
- **Alerta/notificação 1 dia antes** do evento

### 8. Tema/Cores
**Decisão:** **8 paletas de cores** selecionáveis nas configurações:
1. Dark (preto/cinza escuro)
2. Rosa (#E91E63 - atual)
3. Azul (#2196F3)
4. Verde (#4CAF50)
5. Vermelho (#F44336)
6. Laranja (#FF5722)
7. Marrom (#795548)
8. Cinza (#9E9E9E)

### 9. Prioridades de Implementação
**Ordem definida:**
1. 🔴 Cadastrar eventos rapidamente
2. 🔴 Controle financeiro (cachê pago/não pago)
3. 🔴 Relatórios mensais
4. 🟡 Gerenciar artistas e colaboradores
5. 🟢 Armazenar repertórios (setlist)

### 10. Dados Antigos
**Decisão:** Não possui dados antigos
- Começar do zero (sem migração necessária)

---

## 🎯 Recomendações Finais

### Interface Ideal para Músico Freelancer

**Princípios:**
1. **Rapidez acima de tudo**: Cadastrar show em < 30 segundos
2. **Visual primeiro**: Informações importantes em destaque (data, valor)
3. **Menos cliques**: Wizard inteligente com valores padrão
4. **Offline-first**: Funciona sem internet (sincroniza depois)
5. **Mobile-first**: Otimizado para uso com uma mão

### Fluxo Rápido Recomendado

**Cenário:** Você acabou de fechar um show e quer cadastrar rapidamente.

1. Abre o app
2. Clica em "➕ Novo Show" (botão grande na home)
3. **Título automático**: "Show em [Local]" (sugere baseado em histórico)
4. **Data/Hora**: Seleção rápida (calendário + pickers)
5. **Cachê**: Input numérico grande, fácil de digitar
6. **Salvar**: Um toque, já sincroniza com calendário

**Tempo total:** 20-30 segundos.

### Features "Nice to Have" (Futuro)

- **Notificações**: Lembrete 1 dia antes do show
- **Template de Show**: Salvar configurações frequentes
- **Compartilhamento**: Compartilhar relatório mensal no Stories
- **Backup na Nuvem**: Google Drive ou Dropbox
- **Modo Web**: Versão web para consultar no computador

---

## ✅ Próximos Passos

1. **Revisar este documento** e responder às perguntas da seção anterior
2. **Aprovar o plano de implementação** (ou sugerir ajustes)
3. **Definir prioridades** (quais fases implementar primeiro)
4. **Começar Fase 1**: Refatoração de base

---

**Documento criado em:** 2026-01-27
**Versão:** 1.0
**Autor:** Claude Code (Sonnet 4.5)
