// ============================================
// HOOK DE CONFIGURAÇÕES
// Gerencia estado e operações de configurações do sistema
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { settingsRepository } from '../services/settingsRepository';
import type { AppSettings, UpdateSettingsDTO, ThemeMode } from '../types';

/**
 * Hook customizado para gerenciar configurações do sistema
 */
export const useSettings = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Carrega as configurações
   */
  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await settingsRepository.getSettings();
      setSettings(data);
    } catch (err) {
      setError('Erro ao carregar configurações');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Atualiza as configurações
   */
  const updateSettings = useCallback(async (updates: UpdateSettingsDTO) => {
    try {
      setError(null);
      const updated = await settingsRepository.updateSettings(updates);
      setSettings(updated);
      return { success: true, data: updated };
    } catch (err) {
      setError('Erro ao atualizar configurações');
      console.error(err);
      return { success: false, error: 'Erro ao atualizar configurações' };
    }
  }, []);

  /**
   * Atualiza tema
   */
  const updateTheme = useCallback(async (theme: ThemeMode) => {
    return await updateSettings({ theme });
  }, [updateSettings]);

  /**
   * Adiciona uma data indisponível
   */
  const addUnavailableDate = useCallback(async (date: string) => {
    try {
      setError(null);
      const updated = await settingsRepository.addUnavailableDate(date);
      setSettings(updated);
      return { success: true, data: updated };
    } catch (err) {
      setError('Erro ao adicionar data indisponível');
      console.error(err);
      return { success: false, error: 'Erro ao adicionar data indisponível' };
    }
  }, []);

  /**
   * Remove uma data indisponível
   */
  const removeUnavailableDate = useCallback(async (date: string) => {
    try {
      setError(null);
      const updated = await settingsRepository.removeUnavailableDate(date);
      setSettings(updated);
      return { success: true, data: updated };
    } catch (err) {
      setError('Erro ao remover data indisponível');
      console.error(err);
      return { success: false, error: 'Erro ao remover data indisponível' };
    }
  }, []);

  /**
   * Verifica se uma data é indisponível
   */
  const isUnavailableDate = useCallback((date: string): boolean => {
    return settings?.unavailableDates.includes(date) || false;
  }, [settings]);

  /**
   * Reseta configurações para padrão
   */
  const resetToDefaults = useCallback(async () => {
    try {
      setError(null);
      const defaults = await settingsRepository.resetToDefaults();
      setSettings(defaults);
      return { success: true, data: defaults };
    } catch (err) {
      setError('Erro ao resetar configurações');
      console.error(err);
      return { success: false, error: 'Erro ao resetar configurações' };
    }
  }, []);

  // Carrega as configurações ao montar o componente
  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  return {
    settings,
    loading,
    error,
    loadSettings,
    updateSettings,
    updateTheme,
    addUnavailableDate,
    removeUnavailableDate,
    isUnavailableDate,
    resetToDefaults,
  };
};
