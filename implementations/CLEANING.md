### FASE 0: Limpeza de Codigo
**Objetivo:** Remover todo codigo legacy e sem uso antes de comecar.

**Tarefas:**
1. Remover telas legacy: `ScheduleScreen`, `CreateScheduleScreen`, `ServicesScreen`, `CreateServiceScreen`
2. Remover servicos legacy: `appointmentRepository`, `serviceRepository`
3. Remover hooks legacy: `useAppointments`, `useServices`
4. Remover componentes legacy: `ServiceCard`, `AppointmentCard`, `TimeSlotPicker`
5. Remover tipos legacy de `src/types/index.ts` (Service, Appointment, TimeSlot, etc.)
6. Remover funcoes inuteis de `src/utils/helpers.ts` (`formatTime`, `generateTimeSlots`, `isDateValid`)
7. Remover constantes obsoletas de `src/utils/constants.ts`
8. Remover campos legacy de `AppSettings` (`businessHours`, `timeSlotInterval`, `holidays`)
9. Limpar rotas legacy do `AppNavigator.tsx`
10. Atualizar todos os index.ts (exports)
11. Testar que o app continua funcionando normalmente

---
## 3. Limpeza de Codigo (Pre-Requisito)

Antes de iniciar a implementacao, o codigo precisa ser limpo. Os seguintes itens foram identificados como **codigo sem utilidade ou nao implementado**:

### 3.1 Codigo Legacy (Sistema de Salao - "Nails")
As telas e servicos abaixo sao do sistema antigo de salao e estao **inacessiveis** pela UI (nenhum botao leva a elas):

| Arquivo | Descricao | Acao |
|---------|-----------|------|
| `src/screens/ScheduleScreen.tsx` | Tela de agendamentos (salao) | REMOVER |
| `src/screens/CreateScheduleScreen.tsx` | Criar agendamento (salao) | REMOVER |
| `src/screens/ServicesScreen.tsx` | Tela de servicos (salao) | REMOVER |
| `src/screens/CreateServiceScreen.tsx` | Criar servico (salao) | REMOVER |
| `src/services/appointmentRepository.ts` | Repository de agendamentos | REMOVER |
| `src/services/serviceRepository.ts` | Repository de servicos | REMOVER |
| `src/hooks/useAppointments.ts` | Hook de agendamentos | REMOVER |
| `src/hooks/useServices.ts` | Hook de servicos | REMOVER |
| `src/components/ServiceCard.tsx` | Card de servico | REMOVER |
| `src/components/AppointmentCard.tsx` | Card de agendamento | REMOVER |
| `src/components/TimeSlotPicker.tsx` | Seletor de horarios (salao) | REMOVER |

### 3.2 Funcoes Sem Uso
| Arquivo | Funcao | Motivo |
|---------|--------|--------|
| `src/utils/helpers.ts` | `formatTime()` | No-op: retorna o input sem alteracao |
| `src/utils/helpers.ts` | `generateTimeSlots()` | Substituida por `generateTimeSlotsWithSettings()` |
| `src/utils/helpers.ts` | `isDateValid()` | Nunca importada em nenhum arquivo |

### 3.3 Tipos Legacy
| Arquivo | Tipo/Interface | Acao |
|---------|---------------|------|
| `src/types/index.ts` | `Service` | REMOVER (legacy salao) |
| `src/types/index.ts` | `CreateServiceDTO` | REMOVER |
| `src/types/index.ts` | `UpdateServiceDTO` | REMOVER |
| `src/types/index.ts` | `Appointment` | REMOVER |
| `src/types/index.ts` | `CreateAppointmentDTO` | REMOVER |
| `src/types/index.ts` | `TimeSlot` | REMOVER (usado apenas por codigo legacy) |
| `src/types/index.ts` | `TimeSlotInterval` | REMOVER |
| `src/types/index.ts` | Rotas `Services`, `CreateService`, `Schedule`, `CreateSchedule` em `RootStackParamList` | REMOVER |

### 3.4 Constantes Obsoletas
| Arquivo | Constante | Acao |
|---------|-----------|------|
| `src/utils/constants.ts` | `STORAGE_KEYS.SERVICES` | REMOVER |
| `src/utils/constants.ts` | `STORAGE_KEYS.APPOINTMENTS` | REMOVER |
| `src/utils/constants.ts` | `BUSINESS_HOURS` | AVALIAR remocao (usado por funcoes que serao removidas) |

### 3.5 Configuracoes Legacy em AppSettings
| Arquivo | Campo | Acao |
|---------|-------|------|
| `src/types/index.ts` | `AppSettings.businessHours` | REMOVER (comentario diz "nao usado mais") |
| `src/types/index.ts` | `AppSettings.timeSlotInterval` | REMOVER (legacy) |
| `src/types/index.ts` | `AppSettings.holidays` | REMOVER (alias de `unavailableDates`) |

### 3.6 Navegacao
| Arquivo | Item | Acao |
|---------|------|------|
| `src/navigation/AppNavigator.tsx` | Rotas `Services`, `CreateService`, `Schedule`, `CreateSchedule` | REMOVER |

---