# Event Manager

Aplicativo mobile para gerenciamento de shows, apresentações e eventos musicais. Ideal para músicos, bandas, produtores e agentes que precisam organizar sua agenda de apresentações de forma simples e eficiente.

## Sobre o Projeto

O **Event Manager** é uma solução completa para profissionais da música que precisam gerenciar suas apresentações. O aplicativo permite cadastrar eventos, controlar locais e artistas, acompanhar pagamentos, registrar custos extras e visualizar relatórios financeiros detalhados.

### Principais Funcionalidades

#### Gerenciamento de Eventos
- Cadastro completo de shows e apresentações
- Informações de data, horário de início e duração
- Controle de status: confirmado, realizado ou cancelado
- Valor do cachê com controle de pagamento (pago/pendente)
- Adição de múltiplos custos extras por evento (viagem, hospedagem, alimentação, etc.)
- Sincronização automática com o calendário do dispositivo

#### Cadastro de Locais
- Registro de casas de show, bares, restaurantes e outros estabelecimentos
- Informações de contato e endereço
- Histórico de eventos realizados em cada local

#### Cadastro de Artistas
- Perfis de artistas e bandas
- Gênero musical e informações de contato
- Associação rápida ao criar novos eventos

#### Relatórios Mensais Completos
- **Resumo Geral:** Total de eventos e horas tocadas no mês
- **Controle Financeiro:**
  - Receita total do mês
  - Valores pagos e quantidade de eventos
  - Valores a receber e quantidade de eventos
  - Total de custos extras
  - **Lucro Líquido** (receita - custos) com indicador visual
- **Rankings:** Locais e artistas mais frequentes
- **Pendências:** Lista de pagamentos a receber
- **Custos Detalhados:** Cada custo com nome, valor, data e evento associado
- **Histórico:** Eventos cancelados com valores não recebidos

#### Dashboard Intuitivo
- Card do próximo evento confirmado com todas as informações
- Estatísticas rápidas do mês (eventos e receita)
- Acesso rápido a todas as funcionalidades

#### Personalização Visual
- **8 temas de cores** para personalizar o app
- Modo claro e escuro
- Interface moderna com Material Design 3

#### Configurações
- Definição de horário de funcionamento
- Cadastro de feriados e dias de folga
- Preferências de tema e cores

## Tech Stack

### Core
- **React** 19.1.0
- **React Native** 0.81.5
- **TypeScript** 5.9.2
- **Expo** ~54.0.31

### UI & Navigation
- **React Navigation** (v7) - Navegação entre telas
- **React Native Paper** (v5) - Componentes Material Design 3
- **React Native Gesture Handler** - Gestos e interações

### Data & Storage
- **AsyncStorage** - Armazenamento local persistente
- **Day.js** - Manipulação de datas
- **UUID** - Geração de identificadores únicos

### Integrações
- **Expo Calendar** - Sincronização com calendários nativos
- **Expo Notifications** - Suporte a notificações
- **@react-native-community/datetimepicker** - Seleção nativa de datas e horários

## Estrutura do Projeto

```
src/
├── components/              # Componentes reutilizáveis
│   ├── BigButton.tsx       # Botões grandes para ações principais
│   ├── ShowCard.tsx        # Card de exibição de evento
│   ├── VenueCard.tsx       # Card de exibição de local
│   ├── ArtistCard.tsx      # Card de exibição de artista
│   ├── ScreenContainer.tsx # Container base para telas
│   ├── ConfirmDialog.tsx   # Modal de confirmação
│   ├── EmptyState.tsx      # Estado vazio
│   └── LoadingState.tsx    # Indicador de carregamento
│
├── screens/                 # Telas da aplicação
│   ├── HomeScreen.tsx      # Dashboard com próximo evento e estatísticas
│   ├── ShowsScreen.tsx     # Listagem de eventos
│   ├── CreateShowScreen.tsx # Criação de evento (wizard 5 etapas)
│   ├── VenuesScreen.tsx    # Listagem de locais
│   ├── CreateVenueScreen.tsx # Criação de local
│   ├── ArtistsScreen.tsx   # Listagem de artistas
│   ├── CreateArtistScreen.tsx # Criação de artista
│   ├── ReportsScreen.tsx   # Relatórios mensais completos
│   └── SettingsScreen.tsx  # Configurações do sistema
│
├── hooks/                   # Custom React Hooks
│   ├── useShows.ts         # Gerenciamento de eventos
│   ├── useVenues.ts        # Gerenciamento de locais
│   ├── useArtists.ts       # Gerenciamento de artistas
│   └── useSettings.ts      # Gerenciamento de configurações
│
├── services/                # Repositórios e serviços
│   ├── showRepository.ts   # CRUD de eventos
│   ├── venueRepository.ts  # CRUD de locais
│   ├── artistRepository.ts # CRUD de artistas
│   ├── settingsRepository.ts # Configurações do sistema
│   └── calendarService.ts  # Integração com calendário nativo
│
├── context/                 # Context API
│   └── ThemeContext.tsx    # Gerenciamento de tema e cores
│
├── types/                   # Definições TypeScript
│   └── index.ts            # Interfaces e tipos
│
└── utils/                   # Utilitários
    ├── constants.ts        # Constantes e cores do tema
    └── helpers.ts          # Funções utilitárias
```

## Como Começar

### Pré-requisitos

- Node.js 18+ instalado
- npm ou yarn
- Expo CLI (`npm install -g expo-cli`)
- Para iOS: macOS com Xcode instalado
- Para Android: Android Studio com emulador configurado

### Instalação

1. Clone o repositório:
```bash
git clone https://github.com/seu-usuario/event-manager.git
cd event-manager
```

2. Instale as dependências:
```bash
npm install
```

3. Inicie o projeto:
```bash
npm start
```

### Executar em Plataformas Específicas

```bash
# Android
npm run android

# iOS
npm run ios

# Web
npm run web
```

## Fluxo de Criação de Evento

O cadastro de eventos segue um wizard intuitivo de 5 etapas:

1. **Informações Básicas** - Título e descrição do evento
2. **Local** - Seleção do estabelecimento (ou cadastro rápido)
3. **Artista** - Seleção do artista/banda (ou cadastro rápido)
4. **Custos** - Adição de custos extras (viagem, hospedagem, etc.)
5. **Confirmação** - Revisão de todas as informações antes de salvar

## Temas de Cores

O app oferece 8 opções de cores para personalização:

| Cor | Nome | Código |
|-----|------|--------|
| Escuro | Dark | #212121 |
| Rosa | Pink | #E91E63 |
| Azul | Blue | #2196F3 |
| Verde | Green | #4CAF50 |
| Vermelho | Red | #F44336 |
| Laranja | Orange | #FF5722 |
| Marrom | Brown | #795548 |
| Cinza | Grey | #9E9E9E |

## Padrões Técnicos

### Repository Pattern
- Abstração de acesso a dados para todas as entidades
- Classes separadas para shows, venues, artists e settings
- Preparado para integração com API REST

### Custom Hooks
- `useShows()` - Gerencia eventos com filtros e estatísticas
- `useVenues()` - Gerencia locais
- `useArtists()` - Gerencia artistas
- `useSettings()` - Gerencia configurações do sistema

### TypeScript-First
- Modo strict habilitado
- Interfaces completas para todas as entidades
- DTOs para operações de criação/atualização
- Navegação type-safe

## Integrações

### Calendário Nativo
- Sincronização automática com Google Calendar (Android) e iCloud (iOS)
- Eventos criados aparecem no calendário do dispositivo
- Gerenciamento automático de permissões

### Permissões Necessárias

**Android:**
- `READ_CALENDAR`
- `WRITE_CALENDAR`

**iOS:**
- Acesso ao calendário (configurado no app.json)

## Scripts Disponíveis

```bash
npm start       # Inicia o servidor de desenvolvimento Expo
npm run android # Executa no Android
npm run ios     # Executa no iOS
npm run web     # Executa no navegador
```

## Licença

Este projeto está sob a licença MIT.

## Contato

Para dúvidas ou sugestões sobre o projeto, abra uma issue no repositório.

---

Desenvolvido com React Native + Expo
