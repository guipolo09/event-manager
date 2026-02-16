import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import {
  Text,
  Snackbar,
  Divider,
  TextInput,
  useTheme,
  Card,
  Button,
  Chip,
  IconButton,
} from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, LoadingState } from '../components';
import { useShows, useShowCosts } from '../hooks';
import { useAuth } from '../hooks/useAuth';
import { showCostRepository } from '../services/showCostRepository';
import { SHOW_STATUS_LABELS, SHOW_STATUS_COLORS } from '../utils/constants';
import { formatDate, formatDateLong } from '../utils/helpers';
import type { RootStackParamList, ShowCost } from '../types';

type ParticipantShowNavigationProp = StackNavigationProp<RootStackParamList, 'ParticipantShow'>;
type ParticipantShowRouteProp = RouteProp<RootStackParamList, 'ParticipantShow'>;

export const ParticipantShowScreen: React.FC = () => {
  const navigation = useNavigation<ParticipantShowNavigationProp>();
  const route = useRoute<ParticipantShowRouteProp>();
  const theme = useTheme();

  const { showId } = route.params;
  const { getShowById } = useShows();
  const { state: authState } = useAuth();
  const {
    costs,
    loading: costsLoading,
    loadParticipantCosts,
    addCost,
    updateCost,
    removeCost,
    getParticipantFinancials,
  } = useShowCosts();

  const currentUserId = authState.user?.id;
  const show = getShowById(showId);

  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [newCostName, setNewCostName] = useState('');
  const [newCostAmount, setNewCostAmount] = useState('');

  useEffect(() => {
    if (showId && currentUserId) {
      loadParticipantCosts(showId, currentUserId);
    }
  }, [showId, currentUserId, loadParticipantCosts]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const handleAddCost = async () => {
    if (!newCostName.trim()) {
      showSnackbar('Informe o nome do custo');
      return;
    }
    if (!newCostAmount || parseFloat(newCostAmount) <= 0) {
      showSnackbar('Informe um valor valido');
      return;
    }
    if (!currentUserId || !show) return;

    const result = await addCost({
      showId: show.id,
      name: newCostName.trim(),
      amount: parseFloat(newCostAmount),
      scope: 'participant_own',
      participantId: currentUserId,
      createdBy: currentUserId,
      isEditable: true,
    });

    if (result.success) {
      setNewCostName('');
      setNewCostAmount('');
      showSnackbar('Custo adicionado');
    } else {
      showSnackbar(result.message);
    }
  };

  const handleRemoveCost = (costId: string) => {
    Alert.alert(
      'Remover custo',
      'Deseja remover este custo?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            const result = await removeCost(costId);
            if (result.success) {
              showSnackbar('Custo removido');
            } else {
              showSnackbar(result.message);
            }
          },
        },
      ]
    );
  };

  const handleUpdatePredefinedCost = async (cost: ShowCost, newAmount: string) => {
    const amount = parseFloat(newAmount);
    if (isNaN(amount) || amount < 0) return;

    const result = await updateCost(cost.id, { amount });
    if (result.success) {
      showSnackbar('Custo atualizado');
    } else {
      showSnackbar(result.message);
    }
  };

  if (!show) {
    return (
      <ScreenContainer>
        <LoadingState />
      </ScreenContainer>
    );
  }

  const statusColor = SHOW_STATUS_COLORS[show.status];
  const financials = currentUserId ? getParticipantFinancials(show, currentUserId) : null;

  const eventSharedCosts = costs.filter(c => c.scope === 'event_shared');
  const myCosts = costs.filter(
    c => c.participantId === currentUserId &&
      (c.scope === 'participant_own' || c.scope === 'participant_predefined')
  );
  const myOwnCosts = myCosts.filter(c => c.scope === 'participant_own');
  const myPredefinedCosts = myCosts.filter(c => c.scope === 'participant_predefined');

  const totalMyCosts = myCosts.reduce((sum, c) => sum + c.amount, 0);
  const myFee = financials?.fee ?? 0;
  const myNetProfit = myFee - totalMyCosts;

  return (
    <ScreenContainer scroll={false}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Detalhes do evento (somente leitura) */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.headerRow}>
              <Text style={[styles.eventTitle, { color: theme.colors.onSurface }]}>
                {show.title}
              </Text>
              <Chip
                compact
                style={[styles.statusChip, { backgroundColor: statusColor }]}
                textStyle={styles.statusChipText}
              >
                {SHOW_STATUS_LABELS[show.status]}
              </Chip>
            </View>

            {show.ownerName && (
              <Text style={[styles.organizer, { color: theme.colors.onSurfaceVariant }]}>
                Organizador: {show.ownerName}
              </Text>
            )}

            <Divider style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>Local</Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>{show.venueName}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>Data</Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>{formatDateLong(show.date)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>Horario</Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>{show.startTime} - {show.endTime}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>Artista</Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>{show.artistName}</Text>
            </View>
          </Card.Content>
        </Card>

        {/* Meu Cache */}
        <Card style={[styles.card, { backgroundColor: theme.colors.primaryContainer }]}>
          <Card.Content>
            <Text style={[styles.sectionTitle, { color: theme.colors.onPrimaryContainer }]}>
              Meu Cache
            </Text>
            <Text style={[styles.feeValue, { color: theme.colors.onPrimaryContainer }]}>
              R$ {myFee.toFixed(2)}
            </Text>
            <Chip
              compact
              icon={financials?.feePaid ? 'check-circle' : 'alert-circle'}
              style={styles.feeStatusChip}
            >
              {financials?.feePaid ? 'Pago' : 'A receber'}
            </Chip>
          </Card.Content>
        </Card>

        {/* Custos Gerais do Evento (informativo) */}
        {eventSharedCosts.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                Custos Gerais do Evento (informativo)
              </Text>
              {eventSharedCosts.map(cost => (
                <View key={cost.id} style={styles.costRow}>
                  <Text style={[styles.costName, { color: theme.colors.onSurface }]}>{cost.name}</Text>
                  <Text style={[styles.costAmount, { color: theme.colors.onSurface }]}>R$ {cost.amount.toFixed(2)}</Text>
                </View>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Custos pre-definidos pelo owner */}
        {myPredefinedCosts.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                Custos Definidos pelo Organizador
              </Text>
              {myPredefinedCosts.map(cost => (
                <View key={cost.id} style={styles.costRow}>
                  <Text style={[styles.costName, { color: theme.colors.onSurface }]}>{cost.name}</Text>
                  {cost.isEditable ? (
                    <TextInput
                      value={cost.amount.toString()}
                      onEndEditing={(e) => handleUpdatePredefinedCost(cost, e.nativeEvent.text)}
                      mode="outlined"
                      dense
                      keyboardType="decimal-pad"
                      style={styles.editableAmountInput}
                    />
                  ) : (
                    <Text style={[styles.costAmount, { color: theme.colors.onSurface }]}>R$ {cost.amount.toFixed(2)}</Text>
                  )}
                </View>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Meus Custos (editavel) */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Meus Custos
            </Text>

            {myOwnCosts.map(cost => (
              <View key={cost.id} style={styles.costRow}>
                <Text style={[styles.costName, { color: theme.colors.onSurface }]}>{cost.name}</Text>
                <View style={styles.costActions}>
                  <Text style={[styles.costAmount, { color: theme.colors.onSurface }]}>R$ {cost.amount.toFixed(2)}</Text>
                  <IconButton
                    icon="delete"
                    size={18}
                    onPress={() => handleRemoveCost(cost.id)}
                    iconColor={theme.colors.error}
                  />
                </View>
              </View>
            ))}

            {myOwnCosts.length === 0 && (
              <Text style={[styles.emptyCosts, { color: theme.colors.onSurfaceVariant }]}>
                Nenhum custo adicionado
              </Text>
            )}

            <Divider style={styles.divider} />

            <Text style={[styles.addCostLabel, { color: theme.colors.onSurfaceVariant }]}>
              Adicionar custo
            </Text>

            <TextInput
              label="Nome do custo"
              value={newCostName}
              onChangeText={setNewCostName}
              mode="outlined"
              dense
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: Gasolina, Cordas"
            />

            <TextInput
              label="Valor (R$)"
              value={newCostAmount}
              onChangeText={setNewCostAmount}
              mode="outlined"
              dense
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            <Button mode="outlined" icon="plus" onPress={handleAddCost}>
              Adicionar
            </Button>
          </Card.Content>
        </Card>

        {/* Resumo Financeiro */}
        <Card style={[styles.card, { backgroundColor: theme.colors.tertiaryContainer }]}>
          <Card.Content>
            <Text style={[styles.sectionTitle, { color: theme.colors.onTertiaryContainer }]}>
              Meu Resumo Financeiro
            </Text>

            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.colors.onTertiaryContainer }]}>Cache</Text>
              <Text style={[styles.summaryValue, { color: theme.colors.onTertiaryContainer }]}>R$ {myFee.toFixed(2)}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.colors.onTertiaryContainer }]}>Custos</Text>
              <Text style={[styles.summaryValue, { color: theme.colors.onTertiaryContainer }]}>- R$ {totalMyCosts.toFixed(2)}</Text>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={[styles.netProfitLabel, { color: theme.colors.onTertiaryContainer }]}>Lucro Liquido</Text>
              <Text style={[
                styles.netProfitValue,
                { color: myNetProfit >= 0 ? '#4CAF50' : '#F44336' }
              ]}>
                R$ {myNetProfit.toFixed(2)}
              </Text>
            </View>
          </Card.Content>
        </Card>

        <View style={styles.footer} />
      </ScrollView>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
      >
        {snackbarMessage}
      </Snackbar>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  statusChip: {
    height: 24,
  },
  statusChipText: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  organizer: {
    fontSize: 13,
    marginBottom: 8,
  },
  divider: {
    marginVertical: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  feeValue: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  feeStatusChip: {
    alignSelf: 'flex-start',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  costName: {
    fontSize: 14,
    flex: 1,
  },
  costAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  costActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editableAmountInput: {
    width: 100,
    height: 36,
  },
  emptyCosts: {
    fontSize: 13,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  addCostLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  netProfitLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  netProfitValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  footer: {
    height: 20,
  },
});
