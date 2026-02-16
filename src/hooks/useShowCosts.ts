import { useState, useCallback } from 'react';
import { showCostRepository } from '../services/showCostRepository';
import { useAuth } from './useAuth';
import type {
  ShowCost,
  CostScope,
  OperationResult,
  EventFinancialSummary,
  ParticipantFinancials,
  Show,
} from '../types';

export interface UseShowCostsReturn {
  costs: ShowCost[];
  loading: boolean;
  loadCosts: (showId: string) => Promise<void>;
  loadParticipantCosts: (showId: string, participantId: string) => Promise<void>;
  addCost: (cost: Omit<ShowCost, 'id' | 'createdAt' | 'updatedAt'>) => Promise<OperationResult<ShowCost>>;
  updateCost: (costId: string, data: Partial<ShowCost>) => Promise<OperationResult<ShowCost>>;
  removeCost: (costId: string) => Promise<OperationResult<void>>;
  getFinancialSummary: (show: Show) => EventFinancialSummary;
  getParticipantFinancials: (show: Show, participantId: string) => ParticipantFinancials | null;
}

export const useShowCosts = (): UseShowCostsReturn => {
  const [costs, setCosts] = useState<ShowCost[]>([]);
  const [loading, setLoading] = useState(false);
  const { state: authState } = useAuth();

  const loadCosts = useCallback(async (showId: string) => {
    try {
      setLoading(true);
      const result = await showCostRepository.getByShowId(showId);
      if (result.success && result.data) {
        setCosts(result.data);
      }
    } catch (err) {
      console.error('Error loading show costs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadParticipantCosts = useCallback(async (showId: string, participantId: string) => {
    try {
      setLoading(true);
      const result = await showCostRepository.getByParticipant(showId, participantId);
      if (result.success && result.data) {
        setCosts(result.data);
      }
    } catch (err) {
      console.error('Error loading participant costs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addCost = useCallback(async (
    cost: Omit<ShowCost, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<OperationResult<ShowCost>> => {
    try {
      const result = await showCostRepository.create(cost);
      if (result.success && result.data) {
        setCosts(prev => [...prev, result.data!]);
      }
      return result;
    } catch (err) {
      console.error('Error adding cost:', err);
      return { success: false, message: 'Erro ao adicionar custo' };
    }
  }, []);

  const updateCost = useCallback(async (
    costId: string,
    data: Partial<ShowCost>
  ): Promise<OperationResult<ShowCost>> => {
    try {
      const result = await showCostRepository.update(costId, data);
      if (result.success && result.data) {
        setCosts(prev => prev.map(c => c.id === costId ? result.data! : c));
      }
      return result;
    } catch (err) {
      console.error('Error updating cost:', err);
      return { success: false, message: 'Erro ao atualizar custo' };
    }
  }, []);

  const removeCost = useCallback(async (costId: string): Promise<OperationResult<void>> => {
    try {
      const result = await showCostRepository.delete(costId);
      if (result.success) {
        setCosts(prev => prev.filter(c => c.id !== costId));
      }
      return result;
    } catch (err) {
      console.error('Error removing cost:', err);
      return { success: false, message: 'Erro ao remover custo' };
    }
  }, []);

  const getFinancialSummary = useCallback((show: Show): EventFinancialSummary => {
    const eventSharedCosts = costs.filter(c => c.scope === 'event_shared');
    const ownerPrivateCosts = costs.filter(c => c.scope === 'owner_private');
    const totalEventSharedCosts = eventSharedCosts.reduce((sum, c) => sum + c.amount, 0);
    const totalOwnerPrivateCosts = ownerPrivateCosts.reduce((sum, c) => sum + c.amount, 0);

    const participantsSummary: ParticipantFinancials[] = [];
    let distributedFee = 0;
    let totalParticipantsCosts = 0;

    if (show.participants) {
      const acceptedParticipants = show.participants.filter(p => p.status === 'accepted');
      for (const participant of acceptedParticipants) {
        const pFee = show.participantFees?.find(pf => pf.participantId === participant.userId);
        const fee = pFee?.fee ?? participant.feeAmount ?? 0;
        distributedFee += fee;

        const participantCosts = costs.filter(
          c => c.participantId === participant.userId &&
            (c.scope === 'participant_own' || c.scope === 'participant_predefined')
        );
        const totalCosts = participantCosts.reduce((sum, c) => sum + c.amount, 0);
        totalParticipantsCosts += totalCosts;

        participantsSummary.push({
          participantId: participant.userId,
          displayName: participant.displayName,
          fee,
          feePaid: pFee?.paid ?? participant.feePaid ?? false,
          feePaidDate: pFee?.paidDate ?? participant.feePaidDate,
          costs: participantCosts,
          totalCosts,
          netProfit: fee - totalCosts,
        });
      }
    }

    const ownerFee = show.fee.amount - distributedFee;
    const ownerNetProfit = ownerFee - totalEventSharedCosts - totalOwnerPrivateCosts;

    return {
      totalEventFee: show.fee.amount,
      distributedFee,
      ownerFee,
      eventSharedCosts,
      ownerPrivateCosts,
      totalEventSharedCosts,
      totalOwnerPrivateCosts,
      ownerNetProfit,
      participantsSummary,
      totalParticipantsCosts,
    };
  }, [costs]);

  const getParticipantFinancials = useCallback((
    show: Show,
    participantId: string
  ): ParticipantFinancials | null => {
    const participant = show.participants?.find(p => p.userId === participantId);
    if (!participant) return null;

    const pFee = show.participantFees?.find(pf => pf.participantId === participantId);
    const fee = pFee?.fee ?? participant.feeAmount ?? 0;

    const participantCosts = costs.filter(
      c => c.participantId === participantId &&
        (c.scope === 'participant_own' || c.scope === 'participant_predefined')
    );
    const eventSharedCosts = costs.filter(c => c.scope === 'event_shared');
    const allRelevantCosts = [...participantCosts, ...eventSharedCosts];

    const totalOwnCosts = participantCosts.reduce((sum, c) => sum + c.amount, 0);

    return {
      participantId,
      displayName: participant.displayName,
      fee,
      feePaid: pFee?.paid ?? participant.feePaid ?? false,
      feePaidDate: pFee?.paidDate ?? participant.feePaidDate,
      costs: allRelevantCosts,
      totalCosts: totalOwnCosts,
      netProfit: fee - totalOwnCosts,
    };
  }, [costs]);

  return {
    costs,
    loading,
    loadCosts,
    loadParticipantCosts,
    addCost,
    updateCost,
    removeCost,
    getFinancialSummary,
    getParticipantFinancials,
  };
};
