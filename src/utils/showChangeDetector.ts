import type { Show, UpdateShowDTO } from '../types';
import { formatDate } from './helpers';
import { SHOW_STATUS_LABELS } from './constants';

export interface ShowChange {
  field: string;
  message: string;
}

export function detectShowChanges(
  oldShow: Show,
  updates: UpdateShowDTO
): ShowChange[] {
  const changes: ShowChange[] = [];

  if (updates.title !== undefined && updates.title !== oldShow.title) {
    changes.push({
      field: 'title',
      message: `O titulo mudou de "${oldShow.title}" para "${updates.title}"`,
    });
  }

  if (updates.date !== undefined && updates.date !== oldShow.date) {
    changes.push({
      field: 'date',
      message: `A data mudou de ${formatDate(oldShow.date)} para ${formatDate(updates.date)}`,
    });
  }

  if (updates.startTime !== undefined && updates.startTime !== oldShow.startTime) {
    changes.push({
      field: 'startTime',
      message: `O horario de inicio mudou de ${oldShow.startTime} para ${updates.startTime}`,
    });
  }

  if (updates.endTime !== undefined && updates.endTime !== oldShow.endTime) {
    changes.push({
      field: 'endTime',
      message: `O horario de fim mudou de ${oldShow.endTime} para ${updates.endTime}`,
    });
  }

  if (updates.feeAmount !== undefined && updates.feeAmount !== oldShow.fee.amount) {
    changes.push({
      field: 'feeAmount',
      message: `O cache mudou de R$ ${oldShow.fee.amount.toFixed(2)} para R$ ${updates.feeAmount.toFixed(2)}`,
    });
  }

  if (updates.feePaid !== undefined && updates.feePaid !== oldShow.fee.paid) {
    changes.push({
      field: 'feePaid',
      message: updates.feePaid
        ? 'O cache foi marcado como pago'
        : 'O cache foi marcado como nao pago',
    });
  }

  if (updates.status !== undefined && updates.status !== oldShow.status) {
    const oldLabel = SHOW_STATUS_LABELS[oldShow.status] || oldShow.status;
    const newLabel = SHOW_STATUS_LABELS[updates.status] || updates.status;
    changes.push({
      field: 'status',
      message: `O status mudou de "${oldLabel}" para "${newLabel}"`,
    });
  }

  if (updates.venueId !== undefined && updates.venueId !== oldShow.venueId) {
    changes.push({
      field: 'venue',
      message: 'O local do evento foi alterado',
    });
  }

  if (updates.artistId !== undefined && updates.artistId !== oldShow.artistId) {
    changes.push({
      field: 'artist',
      message: 'O artista do evento foi alterado',
    });
  }

  return changes;
}

export function buildChangeNotificationBody(
  showTitle: string,
  changes: ShowChange[]
): string {
  if (changes.length === 0) return '';
  if (changes.length === 1) {
    return `"${showTitle}": ${changes[0].message}`;
  }
  const descriptions = changes.map(c => c.message).join('. ');
  return `"${showTitle}": ${descriptions}`;
}
