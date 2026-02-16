import { supabase } from './supabase';
import { mapSupabaseToShow } from './cloudShowRepository';
import type { Show, ShowParticipant, OperationResult } from '../types';

export interface ISharedShowRepository {
  shareShow(showId: string, userIds: string[]): Promise<OperationResult<ShowParticipant[]>>;
  getParticipants(showId: string): Promise<OperationResult<ShowParticipant[]>>;
  removeParticipant(showId: string, userId: string): Promise<OperationResult<void>>;
  respondToInvite(showId: string, accept: boolean): Promise<OperationResult<void>>;
  getSharedWithMe(): Promise<OperationResult<Show[]>>;
  getMySharedShows(): Promise<OperationResult<Show[]>>;
  getPendingInvites(): Promise<OperationResult<ShowParticipant[]>>;
}

function mapRowToParticipant(row: any): ShowParticipant {
  return {
    id: row.id,
    showId: row.show_id,
    userId: row.user_id,
    displayName: row.user?.display_name || row.display_name || 'Usuário',
    avatarUrl: row.user?.avatar_url || row.avatar_url,
    role: row.role,
    status: row.status,
    invitedBy: row.invited_by,
    respondedAt: row.responded_at,
    createdAt: row.created_at,
    showTitle: row.show?.title,
    showDate: row.show?.date,
    showVenueName: row.show?.venue_name,
    inviterName: row.inviter?.display_name,
  };
}

class SupabaseSharedShowRepository implements ISharedShowRepository {
  async shareShow(showId: string, userIds: string[]): Promise<OperationResult<ShowParticipant[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      // Marcar show como compartilhado
      await supabase
        .from('shows')
        .update({ is_shared: true })
        .eq('id', showId);

      // Adicionar owner como participante (se ainda não for)
      await supabase
        .from('show_participants')
        .upsert({
          show_id: showId,
          user_id: user.id,
          role: 'owner',
          status: 'accepted',
          invited_by: user.id,
        }, { onConflict: 'show_id,user_id' });

      // Adicionar participantes
      const participants = userIds.map(userId => ({
        show_id: showId,
        user_id: userId,
        role: 'participant' as const,
        status: 'pending' as const,
        invited_by: user.id,
      }));

      const { data, error } = await supabase
        .from('show_participants')
        .upsert(participants, { onConflict: 'show_id,user_id' })
        .select('*, user:users!user_id(*)');

      if (error) {
        return { success: false, message: `Erro ao compartilhar: ${error.message}` };
      }

      return {
        success: true,
        data: (data || []).map(mapRowToParticipant),
        message: 'Evento compartilhado!',
      };
    } catch (err) {
      console.error('Error sharing show:', err);
      return { success: false, message: 'Erro ao compartilhar evento' };
    }
  }

  async getParticipants(showId: string): Promise<OperationResult<ShowParticipant[]>> {
    try {
      const { data, error } = await supabase
        .from('show_participants')
        .select('*, user:users!user_id(*)')
        .eq('show_id', showId)
        .order('created_at', { ascending: true });

      if (error) {
        return { success: false, message: 'Erro ao carregar participantes' };
      }

      return {
        success: true,
        data: (data || []).map(mapRowToParticipant),
        message: 'Participantes carregados',
      };
    } catch (err) {
      console.error('Error getting participants:', err);
      return { success: false, message: 'Erro ao carregar participantes' };
    }
  }

  async removeParticipant(showId: string, userId: string): Promise<OperationResult<void>> {
    try {
      const { error } = await supabase
        .from('show_participants')
        .delete()
        .eq('show_id', showId)
        .eq('user_id', userId);

      if (error) {
        return { success: false, message: 'Erro ao remover participante' };
      }

      return { success: true, message: 'Participante removido' };
    } catch (err) {
      console.error('Error removing participant:', err);
      return { success: false, message: 'Erro ao remover participante' };
    }
  }

  async respondToInvite(showId: string, accept: boolean): Promise<OperationResult<void>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { error } = await supabase
        .from('show_participants')
        .update({
          status: accept ? 'accepted' : 'declined',
          responded_at: new Date().toISOString(),
        })
        .eq('show_id', showId)
        .eq('user_id', user.id);

      if (error) {
        return { success: false, message: 'Erro ao responder convite' };
      }

      return {
        success: true,
        message: accept ? 'Convite aceito!' : 'Convite recusado',
      };
    } catch (err) {
      console.error('Error responding to invite:', err);
      return { success: false, message: 'Erro ao responder convite' };
    }
  }

  async getSharedWithMe(): Promise<OperationResult<Show[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      // Buscar IDs de shows onde sou participante aceito
      const { data: participations, error: partError } = await supabase
        .from('show_participants')
        .select('show_id')
        .eq('user_id', user.id)
        .eq('status', 'accepted')
        .eq('role', 'participant');

      if (partError || !participations?.length) {
        return { success: true, data: [], message: 'Nenhum evento compartilhado' };
      }

      const showIds = participations.map(p => p.show_id);

      const { data: shows, error: showError } = await supabase
        .from('shows')
        .select('*')
        .in('id', showIds)
        .order('date', { ascending: false });

      if (showError) {
        return { success: false, message: 'Erro ao carregar eventos compartilhados' };
      }

      return {
        success: true,
        data: (shows || []).map(mapSupabaseToShow),
        message: 'Eventos carregados',
      };
    } catch (err) {
      console.error('Error getting shared shows:', err);
      return { success: false, message: 'Erro ao carregar eventos compartilhados' };
    }
  }

  async getMySharedShows(): Promise<OperationResult<Show[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { data, error } = await supabase
        .from('shows')
        .select('*')
        .eq('owner_id', user.id)
        .eq('is_shared', true)
        .order('date', { ascending: false });

      if (error) {
        return { success: false, message: 'Erro ao carregar meus eventos compartilhados' };
      }

      return {
        success: true,
        data: (data || []).map(mapSupabaseToShow),
        message: 'Eventos carregados',
      };
    } catch (err) {
      console.error('Error getting my shared shows:', err);
      return { success: false, message: 'Erro ao carregar eventos compartilhados' };
    }
  }

  async getPendingInvites(): Promise<OperationResult<ShowParticipant[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { data, error } = await supabase
        .from('show_participants')
        .select('*, user:users!user_id(*), show:shows!show_id(title, date, venue_name), inviter:users!invited_by(display_name)')
        .eq('user_id', user.id)
        .eq('status', 'pending');

      if (error) {
        console.error('Error fetching pending invites:', error);
        return { success: false, message: 'Erro ao carregar convites' };
      }

      return {
        success: true,
        data: (data || []).map(mapRowToParticipant),
        message: 'Convites carregados',
      };
    } catch (err) {
      console.error('Error getting pending invites:', err);
      return { success: false, message: 'Erro ao carregar convites' };
    }
  }
}

export const sharedShowRepository: ISharedShowRepository = new SupabaseSharedShowRepository();
