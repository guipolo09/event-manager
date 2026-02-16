import type { Show } from '../types';

export interface EventPermissions {
  canEditDetails: boolean;
  canEditStatus: boolean;
  canEditEventFee: boolean;
  canEditOwnFee: boolean;
  canEditEventCosts: boolean;
  canEditOwnCosts: boolean;
  canEditPrivateCosts: boolean;
  canManageParticipants: boolean;
  canDeleteEvent: boolean;
  canLeaveEvent: boolean;
}

export function getEventPermissions(
  show: Show,
  currentUserId: string | undefined
): EventPermissions {
  if (!currentUserId) {
    return {
      canEditDetails: false,
      canEditStatus: false,
      canEditEventFee: false,
      canEditOwnFee: false,
      canEditEventCosts: false,
      canEditOwnCosts: false,
      canEditPrivateCosts: false,
      canManageParticipants: false,
      canDeleteEvent: false,
      canLeaveEvent: false,
    };
  }

  // Se nao tem ownerId (show local), o usuario atual e o owner
  const isOwner = !show.ownerId || show.ownerId === currentUserId;
  const isParticipant = !isOwner && show.participants?.some(
    p => p.userId === currentUserId && p.status === 'accepted'
  );

  return {
    canEditDetails: isOwner,
    canEditStatus: isOwner,
    canEditEventFee: isOwner,
    canEditOwnFee: !!isParticipant,
    canEditEventCosts: isOwner,
    canEditOwnCosts: isOwner || !!isParticipant,
    canEditPrivateCosts: isOwner,
    canManageParticipants: isOwner,
    canDeleteEvent: isOwner,
    canLeaveEvent: !!isParticipant,
  };
}

export function isShowOwner(show: Show, userId: string | undefined): boolean {
  if (!userId) return false;
  // Se nao tem ownerId (show local), o usuario atual e o owner
  if (!show.ownerId) return true;
  return show.ownerId === userId;
}

export function isShowParticipant(show: Show, userId: string | undefined): boolean {
  if (!userId) return false;
  // Se nao tem ownerId (show local), o usuario e owner, nao participante
  if (!show.ownerId) return false;
  return show.ownerId !== userId && !!show.participants?.some(
    p => p.userId === userId && p.status === 'accepted'
  );
}
