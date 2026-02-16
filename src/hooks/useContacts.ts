import { useState, useEffect, useCallback } from 'react';
import { contactRepository } from '../services/contactRepository';
import type { Contact, UserProfile, OperationResult } from '../types';

export interface UseContactsReturn {
  contacts: Contact[];
  pendingReceived: Contact[];
  pendingSent: Contact[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  searchUsers: (query: string) => Promise<UserProfile[]>;
  sendInvite: (userId: string) => Promise<OperationResult<Contact>>;
  acceptInvite: (contactId: string) => Promise<OperationResult<Contact>>;
  declineInvite: (contactId: string) => Promise<OperationResult<void>>;
  removeContact: (contactId: string) => Promise<OperationResult<void>>;
}

export const useContacts = (): UseContactsReturn => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pendingReceived, setPendingReceived] = useState<Contact[]>([]);
  const [pendingSent, setPendingSent] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [contactsResult, receivedResult, sentResult] = await Promise.all([
        contactRepository.getContacts(),
        contactRepository.getPendingReceived(),
        contactRepository.getPendingSent(),
      ]);

      if (contactsResult.success) setContacts(contactsResult.data || []);
      if (receivedResult.success) setPendingReceived(receivedResult.data || []);
      if (sentResult.success) setPendingSent(sentResult.data || []);
    } catch (err) {
      setError('Erro ao carregar contatos');
      console.error('Error loading contacts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await loadAll();
  }, [loadAll]);

  const searchUsers = useCallback(async (query: string): Promise<UserProfile[]> => {
    const result = await contactRepository.searchUsers(query);
    return result.success ? (result.data || []) : [];
  }, []);

  const sendInvite = useCallback(
    async (userId: string): Promise<OperationResult<Contact>> => {
      const result = await contactRepository.sendInvite(userId);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  const acceptInvite = useCallback(
    async (contactId: string): Promise<OperationResult<Contact>> => {
      const result = await contactRepository.acceptInvite(contactId);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  const declineInvite = useCallback(
    async (contactId: string): Promise<OperationResult<void>> => {
      const result = await contactRepository.declineInvite(contactId);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  const removeContact = useCallback(
    async (contactId: string): Promise<OperationResult<void>> => {
      const result = await contactRepository.removeContact(contactId);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return {
    contacts,
    pendingReceived,
    pendingSent,
    loading,
    error,
    refresh,
    searchUsers,
    sendInvite,
    acceptInvite,
    declineInvite,
    removeContact,
  };
};
