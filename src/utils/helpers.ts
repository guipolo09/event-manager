// ============================================
// FUNÇÕES UTILITÁRIAS
// ============================================

import dayjs from 'dayjs';
import type { Show, ShowCost, CostScope } from '../types';

/**
 * Gera um ID único (compatível com React Native)
 * Combina timestamp com valores aleatórios para garantir unicidade
 */
export const generateId = (): string => {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  const randomPart2 = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${randomPart}-${randomPart2}`;
};

/**
 * Formata data para exibição (DD/MM/YYYY)
 */
export const formatDate = (date: string): string => {
  return dayjs(date).format('DD/MM/YYYY');
};

/**
 * Formata data para exibição por extenso
 */
export const formatDateLong = (date: string): string => {
  const d = dayjs(date);
  const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  return `${weekdays[d.day()]}, ${d.date()} de ${months[d.month()]}`;
};

/**
 * Formata duração em minutos para texto legível
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}min`;
};

/**
 * Calcula o horário de término baseado no início e duração
 */
export const calculateEndTime = (startTime: string, durationMinutes: number): string => {
  const [hours, minutes] = startTime.split(':').map(Number);
  const startDate = dayjs().hour(hours).minute(minutes);
  const endDate = startDate.add(durationMinutes, 'minute');
  return endDate.format('HH:mm');
};

/**
 * Retorna a data de hoje no formato ISO
 */
export const getTodayISO = (): string => {
  return dayjs().format('YYYY-MM-DD');
};

/**
 * Retorna timestamp atual ISO
 */
export const getCurrentTimestamp = (): string => {
  return dayjs().toISOString();
};

/**
 * Migra custos legados (EventCost[]) para o novo modelo (ShowCost[]).
 * Custos antigos sao tratados como custos privados do owner.
 */
export const migrateLegacyCosts = (show: Show): Omit<ShowCost, 'id' | 'createdAt' | 'updatedAt'>[] => {
  if (!show.costs || show.costs.length === 0) return [];

  return show.costs.map(cost => ({
    showId: show.id,
    name: cost.name,
    amount: cost.amount,
    scope: 'owner_private' as CostScope,
    createdBy: show.ownerId || '',
    isEditable: false,
  }));
};
