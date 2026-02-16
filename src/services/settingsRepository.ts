// ============================================
// REPOSITÓRIO DE CONFIGURAÇÕES
// Gerencia armazenamento e recuperação de configurações do app
// ============================================

import { getItem, setItem } from '../storage/asyncStorage';
import { STORAGE_KEYS } from '../utils/constants';
import type { AppSettings, UpdateSettingsDTO } from '../types';

/**
 * Configurações padrão do aplicativo
 */
const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  themeColor: 'pink',
  unavailableDates: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

/**
 * Repositório local de configurações usando AsyncStorage
 */
export class LocalSettingsRepository {
  /**
   * Obtém as configurações atuais ou retorna configurações padrão
   */
  async getSettings(): Promise<AppSettings> {
    try {
      const settings = await getItem<AppSettings>(STORAGE_KEYS.SETTINGS);

      if (!settings) {
        await setItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
        return DEFAULT_SETTINGS;
      }

      return settings;
    } catch (error) {
      console.error('Erro ao buscar configurações:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Atualiza as configurações do sistema
   */
  async updateSettings(updates: UpdateSettingsDTO): Promise<AppSettings> {
    try {
      const currentSettings = await this.getSettings();

      const updatedSettings: AppSettings = {
        ...currentSettings,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      await setItem(STORAGE_KEYS.SETTINGS, updatedSettings);
      return updatedSettings;
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error);
      throw error;
    }
  }

  /**
   * Adiciona uma data indisponível à lista
   */
  async addUnavailableDate(date: string): Promise<AppSettings> {
    try {
      const settings = await this.getSettings();

      if (settings.unavailableDates.includes(date)) {
        return settings;
      }

      const updatedDates = [...settings.unavailableDates, date].sort();
      return await this.updateSettings({ unavailableDates: updatedDates });
    } catch (error) {
      console.error('Erro ao adicionar data indisponível:', error);
      throw error;
    }
  }

  /**
   * Remove uma data indisponível da lista
   */
  async removeUnavailableDate(date: string): Promise<AppSettings> {
    try {
      const settings = await this.getSettings();
      const updatedDates = settings.unavailableDates.filter(d => d !== date);
      return await this.updateSettings({ unavailableDates: updatedDates });
    } catch (error) {
      console.error('Erro ao remover data indisponível:', error);
      throw error;
    }
  }

  /**
   * Verifica se uma data é indisponível
   */
  async isUnavailableDate(date: string): Promise<boolean> {
    try {
      const settings = await this.getSettings();
      return settings.unavailableDates.includes(date);
    } catch (error) {
      console.error('Erro ao verificar data indisponível:', error);
      return false;
    }
  }

  /**
   * Reseta as configurações para os valores padrão
   */
  async resetToDefaults(): Promise<AppSettings> {
    try {
      await setItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Erro ao resetar configurações:', error);
      throw error;
    }
  }
}

// Exporta instância única do repositório
export const settingsRepository = new LocalSettingsRepository();
