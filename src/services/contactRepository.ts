import { supabase } from './supabase';
import type { Contact, UserProfile, OperationResult } from '../types';

export interface IContactRepository {
  searchUsers(query: string): Promise<OperationResult<UserProfile[]>>;
  sendInvite(contactUserId: string): Promise<OperationResult<Contact>>;
  acceptInvite(contactId: string): Promise<OperationResult<Contact>>;
  declineInvite(contactId: string): Promise<OperationResult<void>>;
  removeContact(contactId: string): Promise<OperationResult<void>>;
  getContacts(): Promise<OperationResult<Contact[]>>;
  getPendingReceived(): Promise<OperationResult<Contact[]>>;
  getPendingSent(): Promise<OperationResult<Contact[]>>;
}

function mapRowToProfile(row: any): UserProfile {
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

class SupabaseContactRepository implements IContactRepository {
  async searchUsers(query: string): Promise<OperationResult<UserProfile[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .or(`email.ilike.%${query}%,display_name.ilike.%${query}%`)
        .neq('id', user.id)
        .limit(20);

      if (error) {
        return { success: false, message: 'Erro ao buscar usuários' };
      }

      return {
        success: true,
        data: (data || []).map(mapRowToProfile),
        message: 'Busca concluída',
      };
    } catch (err) {
      console.error('Error searching users:', err);
      return { success: false, message: 'Erro ao buscar usuários' };
    }
  }

  async sendInvite(contactUserId: string): Promise<OperationResult<Contact>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { data, error } = await supabase
        .from('user_contacts')
        .insert({
          user_id: user.id,
          contact_user_id: contactUserId,
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          return { success: false, message: 'Convite já enviado' };
        }
        return { success: false, message: `Erro ao enviar convite: ${error.message}` };
      }

      // Buscar perfil do contato
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', contactUserId)
        .single();

      const contact: Contact = {
        id: data.id,
        userId: data.user_id,
        contactUserId: data.contact_user_id,
        contactProfile: profile ? mapRowToProfile(profile) : {
          id: contactUserId,
          email: '',
          displayName: 'Usuário',
          createdAt: '',
          updatedAt: '',
        },
        status: data.status,
        createdAt: data.created_at,
      };

      return {
        success: true,
        data: contact,
        message: 'Convite enviado!',
      };
    } catch (err) {
      console.error('Error sending invite:', err);
      return { success: false, message: 'Erro ao enviar convite' };
    }
  }

  async acceptInvite(contactId: string): Promise<OperationResult<Contact>> {
    try {
      const { data, error } = await supabase
        .from('user_contacts')
        .update({ status: 'accepted' })
        .eq('id', contactId)
        .select()
        .single();

      if (error) {
        return { success: false, message: 'Erro ao aceitar convite' };
      }

      // Buscar perfil do remetente
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user_id)
        .single();

      const contact: Contact = {
        id: data.id,
        userId: data.user_id,
        contactUserId: data.contact_user_id,
        contactProfile: profile ? mapRowToProfile(profile) : {
          id: data.user_id,
          email: '',
          displayName: 'Usuário',
          createdAt: '',
          updatedAt: '',
        },
        status: 'accepted',
        createdAt: data.created_at,
      };

      return {
        success: true,
        data: contact,
        message: 'Convite aceito!',
      };
    } catch (err) {
      console.error('Error accepting invite:', err);
      return { success: false, message: 'Erro ao aceitar convite' };
    }
  }

  async declineInvite(contactId: string): Promise<OperationResult<void>> {
    try {
      const { error } = await supabase
        .from('user_contacts')
        .delete()
        .eq('id', contactId);

      if (error) {
        return { success: false, message: 'Erro ao recusar convite' };
      }

      return { success: true, message: 'Convite recusado' };
    } catch (err) {
      console.error('Error declining invite:', err);
      return { success: false, message: 'Erro ao recusar convite' };
    }
  }

  async removeContact(contactId: string): Promise<OperationResult<void>> {
    try {
      const { error } = await supabase
        .from('user_contacts')
        .delete()
        .eq('id', contactId);

      if (error) {
        return { success: false, message: 'Erro ao remover contato' };
      }

      return { success: true, message: 'Contato removido' };
    } catch (err) {
      console.error('Error removing contact:', err);
      return { success: false, message: 'Erro ao remover contato' };
    }
  }

  async getContacts(): Promise<OperationResult<Contact[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      // Buscar contatos aceitos (enviados ou recebidos)
      const { data: sent, error: sentError } = await supabase
        .from('user_contacts')
        .select('*, contact:users!user_contacts_contact_user_id_fkey(*)')
        .eq('user_id', user.id)
        .eq('status', 'accepted');

      const { data: received, error: receivedError } = await supabase
        .from('user_contacts')
        .select('*, contact:users!user_contacts_user_id_fkey(*)')
        .eq('contact_user_id', user.id)
        .eq('status', 'accepted');

      if (sentError || receivedError) {
        return { success: false, message: 'Erro ao carregar contatos' };
      }

      const contacts: Contact[] = [
        ...(sent || []).map((row: any) => ({
          id: row.id,
          userId: row.user_id,
          contactUserId: row.contact_user_id,
          contactProfile: row.contact ? mapRowToProfile(row.contact) : {
            id: row.contact_user_id,
            email: '',
            displayName: 'Usuário',
            createdAt: '',
            updatedAt: '',
          },
          status: row.status as 'accepted',
          createdAt: row.created_at,
        })),
        ...(received || []).map((row: any) => ({
          id: row.id,
          userId: row.user_id,
          contactUserId: row.contact_user_id,
          contactProfile: row.contact ? mapRowToProfile(row.contact) : {
            id: row.user_id,
            email: '',
            displayName: 'Usuário',
            createdAt: '',
            updatedAt: '',
          },
          status: row.status as 'accepted',
          createdAt: row.created_at,
        })),
      ];

      return {
        success: true,
        data: contacts,
        message: 'Contatos carregados',
      };
    } catch (err) {
      console.error('Error getting contacts:', err);
      return { success: false, message: 'Erro ao carregar contatos' };
    }
  }

  async getPendingReceived(): Promise<OperationResult<Contact[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { data, error } = await supabase
        .from('user_contacts')
        .select('*, contact:users!user_contacts_user_id_fkey(*)')
        .eq('contact_user_id', user.id)
        .eq('status', 'pending');

      if (error) {
        return { success: false, message: 'Erro ao carregar convites' };
      }

      const contacts: Contact[] = (data || []).map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        contactUserId: row.contact_user_id,
        contactProfile: row.contact ? mapRowToProfile(row.contact) : {
          id: row.user_id,
          email: '',
          displayName: 'Usuário',
          createdAt: '',
          updatedAt: '',
        },
        status: 'pending' as const,
        createdAt: row.created_at,
      }));

      return {
        success: true,
        data: contacts,
        message: 'Convites carregados',
      };
    } catch (err) {
      console.error('Error getting pending received:', err);
      return { success: false, message: 'Erro ao carregar convites recebidos' };
    }
  }

  async getPendingSent(): Promise<OperationResult<Contact[]>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, message: 'Não autenticado' };
      }

      const { data, error } = await supabase
        .from('user_contacts')
        .select('*, contact:users!user_contacts_contact_user_id_fkey(*)')
        .eq('user_id', user.id)
        .eq('status', 'pending');

      if (error) {
        return { success: false, message: 'Erro ao carregar convites enviados' };
      }

      const contacts: Contact[] = (data || []).map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        contactUserId: row.contact_user_id,
        contactProfile: row.contact ? mapRowToProfile(row.contact) : {
          id: row.contact_user_id,
          email: '',
          displayName: 'Usuário',
          createdAt: '',
          updatedAt: '',
        },
        status: 'pending' as const,
        createdAt: row.created_at,
      }));

      return {
        success: true,
        data: contacts,
        message: 'Convites enviados carregados',
      };
    } catch (err) {
      console.error('Error getting pending sent:', err);
      return { success: false, message: 'Erro ao carregar convites enviados' };
    }
  }
}

export const contactRepository: IContactRepository = new SupabaseContactRepository();
