import { supabase } from './supabase';
import { loadData, saveData } from '../storage/asyncStorage';
import type { AppNotification, NotificationType } from '../types';

const STORAGE_KEY = '@nails/notifications';

export interface INotificationService {
  getAll(): Promise<AppNotification[]>;
  getUnreadCount(): Promise<number>;
  markAsRead(id: string): Promise<void>;
  markAllAsRead(): Promise<void>;
  deleteNotification(id: string): Promise<void>;
  addNotification(notification: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): Promise<void>;
  sendShowChangeNotifications(
    showId: string,
    showTitle: string,
    changeBody: string,
    notificationType: 'show_updated' | 'show_cancelled',
    ownerId: string
  ): Promise<void>;
  subscribeToRealtime(userId: string): void;
  unsubscribeFromRealtime(): void;
}

class NotificationServiceImpl implements INotificationService {
  private channels: any[] = [];

  async getAll(): Promise<AppNotification[]> {
    const notifications = await loadData<AppNotification[]>(STORAGE_KEY);
    return (notifications || []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getUnreadCount(): Promise<number> {
    const all = await this.getAll();
    return all.filter(n => !n.read).length;
  }

  async markAsRead(id: string): Promise<void> {
    const all = await this.getAll();
    const updated = all.map(n => n.id === id ? { ...n, read: true } : n);
    await saveData(STORAGE_KEY, updated);
  }

  async markAllAsRead(): Promise<void> {
    const all = await this.getAll();
    const updated = all.map(n => ({ ...n, read: true }));
    await saveData(STORAGE_KEY, updated);
  }

  async deleteNotification(id: string): Promise<void> {
    const all = await this.getAll();
    const filtered = all.filter(n => n.id !== id);
    await saveData(STORAGE_KEY, filtered);
  }

  async addNotification(
    notification: Omit<AppNotification, 'id' | 'createdAt' | 'read'>
  ): Promise<void> {
    const all = await this.getAll();
    const newNotification: AppNotification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newNotification);
    // Manter no máximo 100 notificações
    const trimmed = all.slice(0, 100);
    await saveData(STORAGE_KEY, trimmed);
  }

  async sendShowChangeNotifications(
    showId: string,
    showTitle: string,
    changeBody: string,
    notificationType: 'show_updated' | 'show_cancelled',
    ownerId: string
  ): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('show_participants')
        .select('user_id')
        .eq('show_id', showId)
        .eq('status', 'accepted')
        .neq('user_id', ownerId);

      if (error || !data || data.length === 0) return;

      const title = notificationType === 'show_cancelled'
        ? 'Evento Cancelado'
        : 'Evento Atualizado';

      const rows = data.map((p: any) => ({
        show_id: showId,
        user_id: p.user_id,
        type: notificationType,
        title,
        body: changeBody,
      }));

      await supabase.from('show_notifications').insert(rows);
    } catch (err) {
      console.error('Error sending show change notifications:', err);
    }
  }

  subscribeToRealtime(userId: string): void {
    this.unsubscribeFromRealtime();

    // 1. Novos convites de show
    const showInvitesChannel = supabase
      .channel('show-invites')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'show_participants',
        filter: `user_id=eq.${userId}`,
      }, async (payload: any) => {
        const data = payload.new;
        if (data.role === 'participant') {
          // Buscar detalhes do show
          const { data: show } = await supabase
            .from('shows')
            .select('title')
            .eq('id', data.show_id)
            .single();

          await this.addNotification({
            type: 'show_invite',
            title: 'Convite para Evento',
            body: `Você foi convidado para "${show?.title || 'um evento'}"`,
            data: { showId: data.show_id },
          });
        }
      })
      .subscribe();

    // 2. Respostas a convites (para o owner)
    const inviteResponsesChannel = supabase
      .channel('invite-responses')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'show_participants',
        filter: `invited_by=eq.${userId}`,
      }, async (payload: any) => {
        const data = payload.new;
        if (data.status === 'accepted' || data.status === 'declined') {
          const { data: user } = await supabase
            .from('users')
            .select('display_name')
            .eq('id', data.user_id)
            .single();

          const type: NotificationType = data.status === 'accepted' ? 'invite_accepted' : 'invite_declined';
          const action = data.status === 'accepted' ? 'aceitou' : 'recusou';

          await this.addNotification({
            type,
            title: `Convite ${action}`,
            body: `${user?.display_name || 'Alguém'} ${action} o convite para o evento`,
            data: { showId: data.show_id, userId: data.user_id },
          });
        }
      })
      .subscribe();

    // 3. Convites de contato
    const contactInvitesChannel = supabase
      .channel('contact-invites')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'user_contacts',
        filter: `contact_user_id=eq.${userId}`,
      }, async (payload: any) => {
        const data = payload.new;
        const { data: user } = await supabase
          .from('users')
          .select('display_name')
          .eq('id', data.user_id)
          .single();

        await this.addNotification({
          type: 'contact_invite',
          title: 'Novo Contato',
          body: `${user?.display_name || 'Alguém'} quer te adicionar como contato`,
          data: { userId: data.user_id },
        });
      })
      .subscribe();

    // 4. Contato aceito
    const contactAcceptedChannel = supabase
      .channel('contact-accepted')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'user_contacts',
        filter: `user_id=eq.${userId}`,
      }, async (payload: any) => {
        const data = payload.new;
        if (data.status === 'accepted') {
          const { data: user } = await supabase
            .from('users')
            .select('display_name')
            .eq('id', data.contact_user_id)
            .single();

          await this.addNotification({
            type: 'contact_accepted',
            title: 'Contato Aceito',
            body: `${user?.display_name || 'Alguém'} aceitou seu convite de contato`,
            data: { userId: data.contact_user_id },
          });
        }
      })
      .subscribe();

    // 5. Notificações de alterações em eventos (para participantes)
    const showUpdatesChannel = supabase
      .channel('show-updates')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'show_notifications',
        filter: `user_id=eq.${userId}`,
      }, async (payload: any) => {
        const data = payload.new;
        await this.addNotification({
          type: (data.type || 'show_updated') as NotificationType,
          title: data.title,
          body: data.body,
          data: { showId: data.show_id },
        });
      })
      .subscribe();

    this.channels = [
      showInvitesChannel,
      inviteResponsesChannel,
      contactInvitesChannel,
      contactAcceptedChannel,
      showUpdatesChannel,
    ];
  }

  unsubscribeFromRealtime(): void {
    this.channels.forEach(channel => {
      supabase.removeChannel(channel);
    });
    this.channels = [];
  }
}

export const notificationService: INotificationService = new NotificationServiceImpl();
