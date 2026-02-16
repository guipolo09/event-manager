import { supabase } from './supabase';
import type { Show, OperationResult } from '../types';

export interface ICloudShowRepository {
  getAll(userId: string): Promise<OperationResult<Show[]>>;
  getById(showId: string): Promise<OperationResult<Show>>;
  create(show: Show, userId: string): Promise<OperationResult<Show>>;
  update(showId: string, data: Partial<Show>): Promise<OperationResult<Show>>;
  delete(showId: string): Promise<OperationResult<void>>;
  getByDateRange(userId: string, start: string, end: string): Promise<OperationResult<Show[]>>;
}

function mapShowToSupabase(show: Show, userId: string): Record<string, unknown> {
  return {
    id: show.id,
    owner_id: userId,
    title: show.title,
    artist_id: show.artistId,
    artist_name: show.artistName,
    venue_id: show.venueId,
    venue_name: show.venueName,
    date: show.date,
    start_time: show.startTime,
    end_time: show.endTime,
    duration_minutes: show.durationMinutes,
    status: show.status,
    notes: show.notes || null,
    setlist: show.setlist ? JSON.stringify(show.setlist) : null,
    fee_amount: show.fee.amount,
    fee_type: show.fee.type,
    fee_paid: show.fee.paid,
    fee_paid_date: show.fee.paidDate || null,
    fee_notes: show.fee.notes || null,
    costs: show.costs || [],
    is_shared: show.isShared || false,
    calendar_event_id: show.calendarEventId || null,
    created_at: show.createdAt,
    updated_at: show.updatedAt,
  };
}

function mapSupabaseToShow(row: any): Show {
  // Mapear participantFees a partir dos dados de show_participants (se disponivel)
  const participantFees = row.show_participants
    ? row.show_participants
        .filter((p: any) => p.status === 'accepted')
        .map((p: any) => ({
          participantId: p.user_id,
          fee: p.fee_amount || 0,
          paid: p.fee_paid || false,
          paidDate: p.fee_paid_date,
        }))
    : undefined;

  // Owner name (se disponivel via join com users)
  const ownerName = row.owner?.display_name || row.owner_name || undefined;

  return {
    id: row.id,
    title: row.title,
    artistId: row.artist_id || '',
    artistName: row.artist_name || '',
    venueId: row.venue_id || '',
    venueName: row.venue_name || '',
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    durationMinutes: row.duration_minutes || 0,
    fee: {
      amount: row.fee_amount || 0,
      currency: 'BRL',
      type: row.fee_type || 'fixed',
      paid: row.fee_paid || false,
      paidDate: row.fee_paid_date,
      notes: row.fee_notes,
    },
    costs: row.costs || [],
    status: row.status || 'confirmed',
    notes: row.notes,
    setlist: row.setlist ? JSON.parse(row.setlist) : undefined,
    calendarEventId: row.calendar_event_id,
    isShared: row.is_shared || false,
    ownerId: row.owner_id,
    ownerName,
    participantFees,
    syncStatus: 'synced',
    lastSyncedAt: new Date().toISOString(),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

class SupabaseCloudShowRepository implements ICloudShowRepository {
  async getAll(userId: string): Promise<OperationResult<Show[]>> {
    try {
      const { data, error } = await supabase
        .from('shows')
        .select('*')
        .eq('owner_id', userId)
        .order('date', { ascending: false });

      if (error) {
        return { success: false, message: `Erro ao buscar shows: ${error.message}` };
      }

      return {
        success: true,
        data: (data || []).map(mapSupabaseToShow),
        message: 'Shows carregados',
      };
    } catch (err) {
      console.error('Error getting cloud shows:', err);
      return { success: false, message: 'Erro ao buscar shows na nuvem' };
    }
  }

  async getById(showId: string): Promise<OperationResult<Show>> {
    try {
      const { data, error } = await supabase
        .from('shows')
        .select('*')
        .eq('id', showId)
        .single();

      if (error) {
        return { success: false, message: 'Show não encontrado na nuvem' };
      }

      return {
        success: true,
        data: mapSupabaseToShow(data),
        message: 'Show carregado',
      };
    } catch (err) {
      console.error('Error getting cloud show:', err);
      return { success: false, message: 'Erro ao buscar show na nuvem' };
    }
  }

  async create(show: Show, userId: string): Promise<OperationResult<Show>> {
    try {
      const row = mapShowToSupabase(show, userId);
      const { data, error } = await supabase
        .from('shows')
        .upsert(row)
        .select()
        .single();

      if (error) {
        return { success: false, message: `Erro ao criar show na nuvem: ${error.message}` };
      }

      return {
        success: true,
        data: mapSupabaseToShow(data),
        message: 'Show sincronizado',
      };
    } catch (err) {
      console.error('Error creating cloud show:', err);
      return { success: false, message: 'Erro ao criar show na nuvem' };
    }
  }

  async update(showId: string, data: Partial<Show>): Promise<OperationResult<Show>> {
    try {
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

      if (data.title !== undefined) updates.title = data.title;
      if (data.artistId !== undefined) updates.artist_id = data.artistId;
      if (data.artistName !== undefined) updates.artist_name = data.artistName;
      if (data.venueId !== undefined) updates.venue_id = data.venueId;
      if (data.venueName !== undefined) updates.venue_name = data.venueName;
      if (data.date !== undefined) updates.date = data.date;
      if (data.startTime !== undefined) updates.start_time = data.startTime;
      if (data.endTime !== undefined) updates.end_time = data.endTime;
      if (data.durationMinutes !== undefined) updates.duration_minutes = data.durationMinutes;
      if (data.status !== undefined) updates.status = data.status;
      if (data.notes !== undefined) updates.notes = data.notes;
      if (data.setlist !== undefined) updates.setlist = JSON.stringify(data.setlist);
      if (data.fee) {
        if (data.fee.amount !== undefined) updates.fee_amount = data.fee.amount;
        if (data.fee.type !== undefined) updates.fee_type = data.fee.type;
        if (data.fee.paid !== undefined) updates.fee_paid = data.fee.paid;
        if (data.fee.paidDate !== undefined) updates.fee_paid_date = data.fee.paidDate;
        if (data.fee.notes !== undefined) updates.fee_notes = data.fee.notes;
      }
      if (data.costs !== undefined) updates.costs = data.costs;
      if (data.isShared !== undefined) updates.is_shared = data.isShared;
      if (data.calendarEventId !== undefined) updates.calendar_event_id = data.calendarEventId;

      const { data: updated, error } = await supabase
        .from('shows')
        .update(updates)
        .eq('id', showId)
        .select()
        .single();

      if (error) {
        return { success: false, message: `Erro ao atualizar show: ${error.message}` };
      }

      return {
        success: true,
        data: mapSupabaseToShow(updated),
        message: 'Show atualizado na nuvem',
      };
    } catch (err) {
      console.error('Error updating cloud show:', err);
      return { success: false, message: 'Erro ao atualizar show na nuvem' };
    }
  }

  async delete(showId: string): Promise<OperationResult<void>> {
    try {
      const { error } = await supabase
        .from('shows')
        .delete()
        .eq('id', showId);

      if (error) {
        return { success: false, message: `Erro ao deletar show: ${error.message}` };
      }

      return { success: true, message: 'Show removido da nuvem' };
    } catch (err) {
      console.error('Error deleting cloud show:', err);
      return { success: false, message: 'Erro ao deletar show na nuvem' };
    }
  }

  async getByDateRange(userId: string, start: string, end: string): Promise<OperationResult<Show[]>> {
    try {
      const { data, error } = await supabase
        .from('shows')
        .select('*')
        .eq('owner_id', userId)
        .gte('date', start)
        .lte('date', end)
        .order('date', { ascending: true });

      if (error) {
        return { success: false, message: 'Erro ao buscar shows por período' };
      }

      return {
        success: true,
        data: (data || []).map(mapSupabaseToShow),
        message: 'Shows carregados',
      };
    } catch (err) {
      console.error('Error getting shows by date range:', err);
      return { success: false, message: 'Erro ao buscar shows por período' };
    }
  }
}

export const cloudShowRepository: ICloudShowRepository = new SupabaseCloudShowRepository();
export { mapShowToSupabase, mapSupabaseToShow };
