import { supabase } from './supabase';
import type { ShowCost, CostScope, OperationResult } from '../types';

function mapRowToShowCost(row: any): ShowCost {
  return {
    id: row.id,
    showId: row.show_id,
    name: row.name,
    amount: Number(row.amount) || 0,
    scope: row.scope as CostScope,
    participantId: row.participant_id || undefined,
    participantName: row.participant_name || undefined,
    createdBy: row.created_by,
    isEditable: row.is_editable ?? true,
    category: row.category || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapShowCostToRow(cost: Partial<ShowCost>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (cost.id !== undefined) row.id = cost.id;
  if (cost.showId !== undefined) row.show_id = cost.showId;
  if (cost.name !== undefined) row.name = cost.name;
  if (cost.amount !== undefined) row.amount = cost.amount;
  if (cost.scope !== undefined) row.scope = cost.scope;
  if (cost.participantId !== undefined) row.participant_id = cost.participantId;
  if (cost.createdBy !== undefined) row.created_by = cost.createdBy;
  if (cost.isEditable !== undefined) row.is_editable = cost.isEditable;
  if (cost.category !== undefined) row.category = cost.category;
  return row;
}

export interface IShowCostRepository {
  getByShowId(showId: string): Promise<OperationResult<ShowCost[]>>;
  getByParticipant(showId: string, participantId: string): Promise<OperationResult<ShowCost[]>>;
  create(cost: Omit<ShowCost, 'id' | 'createdAt' | 'updatedAt'>): Promise<OperationResult<ShowCost>>;
  update(costId: string, data: Partial<ShowCost>): Promise<OperationResult<ShowCost>>;
  delete(costId: string): Promise<OperationResult<void>>;
  deleteByShowId(showId: string): Promise<OperationResult<void>>;
}

class SupabaseShowCostRepository implements IShowCostRepository {
  async getByShowId(showId: string): Promise<OperationResult<ShowCost[]>> {
    try {
      const { data, error } = await supabase
        .from('show_costs')
        .select('*')
        .eq('show_id', showId)
        .order('created_at', { ascending: true });

      if (error) {
        return { success: false, message: `Erro ao buscar custos: ${error.message}` };
      }

      return {
        success: true,
        data: (data || []).map(mapRowToShowCost),
        message: 'Custos carregados',
      };
    } catch (err) {
      console.error('Error getting show costs:', err);
      return { success: false, message: 'Erro ao buscar custos' };
    }
  }

  async getByParticipant(showId: string, participantId: string): Promise<OperationResult<ShowCost[]>> {
    try {
      const { data, error } = await supabase
        .from('show_costs')
        .select('*')
        .eq('show_id', showId)
        .or(`scope.eq.event_shared,and(participant_id.eq.${participantId},scope.in.(participant_own,participant_predefined))`)
        .order('created_at', { ascending: true });

      if (error) {
        return { success: false, message: `Erro ao buscar custos: ${error.message}` };
      }

      return {
        success: true,
        data: (data || []).map(mapRowToShowCost),
        message: 'Custos carregados',
      };
    } catch (err) {
      console.error('Error getting participant costs:', err);
      return { success: false, message: 'Erro ao buscar custos do participante' };
    }
  }

  async create(cost: Omit<ShowCost, 'id' | 'createdAt' | 'updatedAt'>): Promise<OperationResult<ShowCost>> {
    try {
      const row = mapShowCostToRow(cost);
      const { data, error } = await supabase
        .from('show_costs')
        .insert(row)
        .select()
        .single();

      if (error) {
        return { success: false, message: `Erro ao criar custo: ${error.message}` };
      }

      return {
        success: true,
        data: mapRowToShowCost(data),
        message: 'Custo criado',
      };
    } catch (err) {
      console.error('Error creating show cost:', err);
      return { success: false, message: 'Erro ao criar custo' };
    }
  }

  async update(costId: string, data: Partial<ShowCost>): Promise<OperationResult<ShowCost>> {
    try {
      const row = mapShowCostToRow(data);
      row.updated_at = new Date().toISOString();

      const { data: updated, error } = await supabase
        .from('show_costs')
        .update(row)
        .eq('id', costId)
        .select()
        .single();

      if (error) {
        return { success: false, message: `Erro ao atualizar custo: ${error.message}` };
      }

      return {
        success: true,
        data: mapRowToShowCost(updated),
        message: 'Custo atualizado',
      };
    } catch (err) {
      console.error('Error updating show cost:', err);
      return { success: false, message: 'Erro ao atualizar custo' };
    }
  }

  async delete(costId: string): Promise<OperationResult<void>> {
    try {
      const { error } = await supabase
        .from('show_costs')
        .delete()
        .eq('id', costId);

      if (error) {
        return { success: false, message: `Erro ao remover custo: ${error.message}` };
      }

      return { success: true, message: 'Custo removido' };
    } catch (err) {
      console.error('Error deleting show cost:', err);
      return { success: false, message: 'Erro ao remover custo' };
    }
  }

  async deleteByShowId(showId: string): Promise<OperationResult<void>> {
    try {
      const { error } = await supabase
        .from('show_costs')
        .delete()
        .eq('show_id', showId);

      if (error) {
        return { success: false, message: `Erro ao remover custos: ${error.message}` };
      }

      return { success: true, message: 'Custos removidos' };
    } catch (err) {
      console.error('Error deleting show costs:', err);
      return { success: false, message: 'Erro ao remover custos' };
    }
  }
}

export const showCostRepository: IShowCostRepository = new SupabaseShowCostRepository();
