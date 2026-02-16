import { showRepository } from './showRepository';
import { cloudShowRepository } from './cloudShowRepository';
import type { Show, OperationResult } from '../types';
import NetInfo from '@react-native-community/netinfo';

export interface SyncResult {
  uploaded: number;
  downloaded: number;
  conflicts: number;
  errors: string[];
}

export interface ISyncService {
  syncAll(userId: string): Promise<OperationResult<SyncResult>>;
  syncShow(show: Show, userId: string): Promise<OperationResult<void>>;
  getPendingSyncs(): Promise<Show[]>;
  markAsSynced(showId: string): Promise<void>;
  isOnline(): Promise<boolean>;
  startAutoSync(userId: string, intervalMs?: number): void;
  stopAutoSync(): void;
  migrateLocalData(userId: string): Promise<OperationResult<number>>;
}

class SyncServiceImpl implements ISyncService {
  private autoSyncInterval: ReturnType<typeof setInterval> | null = null;

  async syncAll(userId: string): Promise<OperationResult<SyncResult>> {
    const result: SyncResult = {
      uploaded: 0,
      downloaded: 0,
      conflicts: 0,
      errors: [],
    };

    try {
      const online = await this.isOnline();
      if (!online) {
        return { success: false, message: 'Sem conexão com a internet' };
      }

      // 1. Buscar shows locais
      const localShows = await showRepository.getAll();

      // 2. Buscar shows da nuvem
      const cloudResult = await cloudShowRepository.getAll(userId);
      const cloudShows = cloudResult.success ? (cloudResult.data || []) : [];

      // 3. Mapa de shows da nuvem por ID
      const cloudMap = new Map(cloudShows.map(s => [s.id, s]));
      const localMap = new Map(localShows.map(s => [s.id, s]));

      // 4. Upload: shows locais que não estão na nuvem ou foram atualizados
      for (const localShow of localShows) {
        const cloudShow = cloudMap.get(localShow.id);

        if (!cloudShow) {
          // Show não existe na nuvem, fazer upload
          const uploadResult = await cloudShowRepository.create(localShow, userId);
          if (uploadResult.success) {
            result.uploaded++;
            await this.markAsSynced(localShow.id);
          } else {
            result.errors.push(`Upload falhou: ${localShow.title}`);
          }
        } else {
          // Show existe em ambos, verificar qual é mais recente (Last-Write-Wins)
          const localDate = new Date(localShow.updatedAt).getTime();
          const cloudDate = new Date(cloudShow.updatedAt).getTime();

          if (localDate > cloudDate) {
            // Local é mais recente, fazer upload
            const uploadResult = await cloudShowRepository.create(localShow, userId);
            if (uploadResult.success) {
              result.uploaded++;
              await this.markAsSynced(localShow.id);
            }
          } else if (cloudDate > localDate) {
            // Nuvem é mais recente, fazer download
            await showRepository.update(localShow.id, {
              title: cloudShow.title,
              artistId: cloudShow.artistId,
              venueId: cloudShow.venueId,
              date: cloudShow.date,
              startTime: cloudShow.startTime,
              endTime: cloudShow.endTime,
              feeAmount: cloudShow.fee.amount,
              feeType: cloudShow.fee.type,
              feePaid: cloudShow.fee.paid,
              status: cloudShow.status,
              notes: cloudShow.notes,
              isShared: cloudShow.isShared,
            });
            result.downloaded++;
          }
        }
      }

      // 5. Download: shows na nuvem que não existem localmente
      for (const cloudShow of cloudShows) {
        if (!localMap.has(cloudShow.id)) {
          await showRepository.create({
            title: cloudShow.title,
            artistId: cloudShow.artistId,
            venueId: cloudShow.venueId,
            date: cloudShow.date,
            startTime: cloudShow.startTime,
            endTime: cloudShow.endTime,
            feeAmount: cloudShow.fee.amount,
            feeType: cloudShow.fee.type,
            feePaid: cloudShow.fee.paid,
            status: cloudShow.status,
            notes: cloudShow.notes,
            isShared: cloudShow.isShared,
          });
          result.downloaded++;
        }
      }

      return {
        success: true,
        data: result,
        message: `Sync concluído: ${result.uploaded} enviados, ${result.downloaded} recebidos`,
      };
    } catch (err) {
      console.error('Error syncing:', err);
      return { success: false, message: 'Erro na sincronização' };
    }
  }

  async syncShow(show: Show, userId: string): Promise<OperationResult<void>> {
    try {
      const online = await this.isOnline();
      if (!online) {
        return { success: false, message: 'Sem conexão' };
      }

      const result = await cloudShowRepository.create(show, userId);
      if (result.success) {
        await this.markAsSynced(show.id);
        return { success: true, message: 'Show sincronizado' };
      }
      return { success: false, message: result.message };
    } catch (err) {
      console.error('Error syncing show:', err);
      return { success: false, message: 'Erro ao sincronizar show' };
    }
  }

  async getPendingSyncs(): Promise<Show[]> {
    const allShows = await showRepository.getAll();
    return allShows.filter(s => s.syncStatus === 'pending' || !s.syncStatus);
  }

  async markAsSynced(showId: string): Promise<void> {
    await showRepository.update(showId, {});
    // O syncStatus é controlado internamente
  }

  async isOnline(): Promise<boolean> {
    try {
      const netInfo = await NetInfo.fetch();
      return netInfo.isConnected === true;
    } catch {
      return true; // Assume online se não conseguir verificar
    }
  }

  startAutoSync(userId: string, intervalMs: number = 60000): void {
    this.stopAutoSync();
    this.autoSyncInterval = setInterval(async () => {
      try {
        const online = await this.isOnline();
        if (online) {
          await this.syncAll(userId);
        }
      } catch (err) {
        console.error('Auto sync error:', err);
      }
    }, intervalMs);
  }

  stopAutoSync(): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
    }
  }

  async migrateLocalData(userId: string): Promise<OperationResult<number>> {
    try {
      const online = await this.isOnline();
      if (!online) {
        return { success: false, message: 'Sem conexão para migrar dados' };
      }

      const localShows = await showRepository.getAll();
      let migrated = 0;

      for (const show of localShows) {
        const showWithOwner: Show = {
          ...show,
          ownerId: userId,
          isShared: show.isShared || false,
          syncStatus: 'pending',
        };

        const result = await cloudShowRepository.create(showWithOwner, userId);
        if (result.success) {
          migrated++;
        }
      }

      return {
        success: true,
        data: migrated,
        message: `${migrated} shows migrados para a nuvem`,
      };
    } catch (err) {
      console.error('Error migrating local data:', err);
      return { success: false, message: 'Erro ao migrar dados locais' };
    }
  }
}

export const syncService: ISyncService = new SyncServiceImpl();
