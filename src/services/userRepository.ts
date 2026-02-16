import { supabase } from './supabase';
import type { UserProfile, OperationResult } from '../types';

export interface IUserRepository {
  getProfile(userId: string): Promise<OperationResult<UserProfile>>;
  updateProfile(userId: string, data: Partial<UserProfile>): Promise<OperationResult<UserProfile>>;
  searchUsers(query: string): Promise<OperationResult<UserProfile[]>>;
}

class SupabaseUserRepository implements IUserRepository {
  async getProfile(userId: string): Promise<OperationResult<UserProfile>> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        return { success: false, message: 'Erro ao buscar perfil' };
      }

      return {
        success: true,
        data: this.mapToProfile(data),
        message: 'Perfil carregado',
      };
    } catch (err) {
      console.error('Error getting profile:', err);
      return { success: false, message: 'Erro ao buscar perfil' };
    }
  }

  async updateProfile(
    userId: string,
    data: Partial<UserProfile>
  ): Promise<OperationResult<UserProfile>> {
    try {
      const updates: Record<string, unknown> = {};
      if (data.displayName !== undefined) updates.display_name = data.displayName;
      if (data.avatarUrl !== undefined) updates.avatar_url = data.avatarUrl;
      if (data.pushToken !== undefined) updates.push_token = data.pushToken;
      updates.updated_at = new Date().toISOString();

      const { data: updated, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        return { success: false, message: 'Erro ao atualizar perfil' };
      }

      return {
        success: true,
        data: this.mapToProfile(updated),
        message: 'Perfil atualizado com sucesso',
      };
    } catch (err) {
      console.error('Error updating profile:', err);
      return { success: false, message: 'Erro ao atualizar perfil' };
    }
  }

  async searchUsers(query: string): Promise<OperationResult<UserProfile[]>> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .or(`email.ilike.%${query}%,display_name.ilike.%${query}%`)
        .limit(20);

      if (error) {
        return { success: false, message: 'Erro ao buscar usuários' };
      }

      return {
        success: true,
        data: (data || []).map(this.mapToProfile),
        message: 'Busca concluída',
      };
    } catch (err) {
      console.error('Error searching users:', err);
      return { success: false, message: 'Erro ao buscar usuários' };
    }
  }

  private mapToProfile(row: any): UserProfile {
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      pushToken: row.push_token,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export const userRepository: IUserRepository = new SupabaseUserRepository();
