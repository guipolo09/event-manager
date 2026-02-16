import React, { useState, useEffect } from 'react';
import { StyleSheet, View, FlatList, Alert } from 'react-native';
import { FAB, SegmentedButtons, useTheme, Text, IconButton, Button, Chip } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, ShowCard, EmptyState, LoadingState } from '../components';
import { useShows, useSharedShows } from '../hooks';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/helpers';
import { isShowOwner } from '../utils/permissions';
import type { RootStackParamList, Show } from '../types';

type SharedShowsNavigationProp = StackNavigationProp<RootStackParamList, 'SharedShows'>;

type SharedFilterType = 'myShared' | 'participating' | 'invites';

export const SharedShowsScreen: React.FC = () => {
  const navigation = useNavigation<SharedShowsNavigationProp>();
  const theme = useTheme();
  const {
    shows,
    loading,
    deleteShow,
    updateShow,
    markAsPaid,
    markAsCompleted,
  } = useShows();
  const {
    sharedWithMe,
    mySharedShows,
    pendingInvites,
    loading: sharedLoading,
    refresh: refreshShared,
    respondToInvite,
  } = useSharedShows();
  const { state: authState } = useAuth();
  const currentUserId = authState.user?.id;

  const [filter, setFilter] = useState<SharedFilterType>('myShared');
  const [filteredShows, setFilteredShows] = useState<Show[]>([]);

  useEffect(() => {
    filterShows();
  }, [filter, shows, sharedWithMe, mySharedShows]);

  const filterShows = () => {
    switch (filter) {
      case 'myShared': {
        const localShared = shows.filter(s => s.isShared);
        const cloudIds = new Set(mySharedShows.map(s => s.id));
        const merged = [...mySharedShows, ...localShared.filter(s => !cloudIds.has(s.id))];
        setFilteredShows(merged.sort((a, b) => b.date.localeCompare(a.date)));
        break;
      }
      case 'participating':
        setFilteredShows(sharedWithMe);
        break;
      case 'invites':
        setFilteredShows([]);
        break;
    }
  };

  const handleCreateSharedShow = () => {
    navigation.navigate('CreateSharedShow', {});
  };

  const handleEditShow = (show: Show) => {
    if (show.isShared && !isShowOwner(show, currentUserId)) {
      navigation.navigate('ParticipantShow', { showId: show.id });
    } else {
      navigation.navigate('CreateSharedShow', { showId: show.id });
    }
  };

  const handleDeleteShow = (show: Show) => {
    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente excluir o evento "${show.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteShow(show.id);
            if (!result.success) {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]
    );
  };

  const handleMarkPaid = (show: Show) => {
    Alert.alert(
      'Confirmar pagamento',
      `Marcar cachê de R$ ${show.fee.amount.toFixed(2)} como pago?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            const result = await markAsPaid(show.id);
            if (!result.success) {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]
    );
  };

  const handleMarkCompleted = (show: Show) => {
    Alert.alert(
      'Marcar como realizado',
      `Confirmar que o evento "${show.title}" foi realizado?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            const result = await markAsCompleted(show.id);
            if (!result.success) {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]
    );
  };

  const handleCancelShow = (show: Show) => {
    Alert.alert(
      'Cancelar evento',
      `Deseja cancelar o evento "${show.title}"? O evento será mantido na agenda com status de cancelado.`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Cancelar Evento',
          style: 'destructive',
          onPress: async () => {
            const result = await updateShow(show.id, { status: 'cancelled' });
            if (!result.success) {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]
    );
  };

  const handleViewParticipants = (show: Show) => {
    navigation.navigate('ShowParticipants', { showId: show.id });
  };

  const handleRespondInvite = async (showId: string, accept: boolean) => {
    const result = await respondToInvite(showId, accept);
    if (result.success) {
      Alert.alert('Sucesso', accept ? 'Convite aceito!' : 'Convite recusado.');
    } else {
      Alert.alert('Erro', result.message);
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  const getEmptyMessage = () => {
    switch (filter) {
      case 'myShared':
        return {
          icon: 'account-group',
          title: 'Nenhum evento compartilhado',
          description: 'Crie um evento e compartilhe com seus contatos',
        };
      case 'participating':
        return {
          icon: 'account-group',
          title: 'Nenhum convite aceito',
          description: 'Eventos que você aceitar participar aparecerão aqui',
        };
      case 'invites':
        return {
          icon: 'email-outline',
          title: 'Nenhum convite pendente',
          description: 'Quando alguém compartilhar um evento com você, aparecerá aqui',
        };
    }
  };

  const emptyMessage = getEmptyMessage();

  return (
    <ScreenContainer scroll={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.onBackground }]}>
          Eventos Compartilhados
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Gerencie eventos com outros participantes
        </Text>
      </View>

      <SegmentedButtons
        value={filter}
        onValueChange={(value) => setFilter(value as SharedFilterType)}
        buttons={[
          { value: 'myShared', label: 'Meus Eventos' },
          { value: 'participating', label: 'Participando' },
          { value: 'invites', label: `Convites${pendingInvites.length > 0 ? ` (${pendingInvites.length})` : ''}` },
        ]}
        style={[styles.segmentedButtons, { backgroundColor: theme.colors.surface }]}
      />

      {/* Convites pendentes na aba invites */}
      {filter === 'invites' && pendingInvites.length > 0 && (
        <FlatList
          data={pendingInvites}
          keyExtractor={item => item.id}
          renderItem={({ item: invite }) => (
            <View style={[styles.pendingCard, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.pendingInfo}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pendingShowName, { color: theme.colors.onSurface }]}>
                    {invite.showTitle || `Evento #${invite.showId.substring(0, 8)}`}
                  </Text>
                  {(invite.inviterName || invite.showDate) && (
                    <Text style={[styles.pendingDetail, { color: theme.colors.onSurfaceVariant }]}>
                      {invite.inviterName ? `Convite de ${invite.inviterName}` : ''}
                      {invite.inviterName && invite.showDate ? ' · ' : ''}
                      {invite.showDate ? formatDate(invite.showDate) : ''}
                    </Text>
                  )}
                </View>
                <Chip compact style={{ backgroundColor: theme.colors.secondaryContainer }}>
                  Pendente
                </Chip>
              </View>
              <View style={styles.pendingActions}>
                <Button
                  mode="contained"
                  compact
                  onPress={() => handleRespondInvite(invite.showId, true)}
                  style={styles.acceptBtn}
                >
                  Aceitar
                </Button>
                <Button
                  mode="outlined"
                  compact
                  onPress={() => handleRespondInvite(invite.showId, false)}
                >
                  Recusar
                </Button>
              </View>
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onRefresh={refreshShared}
          refreshing={sharedLoading}
        />
      )}

      {/* Lista vazia para aba invites sem convites */}
      {filter === 'invites' && pendingInvites.length === 0 && (
        <EmptyState
          icon={emptyMessage.icon}
          title={emptyMessage.title}
          description={emptyMessage.description}
        />
      )}

      {/* Lista de eventos para abas myShared e participating */}
      {filter !== 'invites' && filteredShows.length === 0 && (
        <EmptyState
          icon={emptyMessage.icon}
          title={emptyMessage.title}
          description={emptyMessage.description}
        />
      )}

      {filter !== 'invites' && filteredShows.length > 0 && (
        <FlatList
          data={filteredShows}
          keyExtractor={item => item.id}
          renderItem={({ item }) => {
            const userIsOwner = isShowOwner(item, currentUserId);
            return (
              <ShowCard
                show={item}
                currentUserId={currentUserId}
                onEdit={handleEditShow}
                onDelete={userIsOwner ? handleDeleteShow : undefined}
                onCancel={userIsOwner ? handleCancelShow : undefined}
                onMarkPaid={userIsOwner ? handleMarkPaid : undefined}
                onMarkCompleted={userIsOwner ? handleMarkCompleted : undefined}
                onViewParticipants={item.isShared ? handleViewParticipants : undefined}
              />
            );
          }}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onRefresh={refreshShared}
          refreshing={sharedLoading}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateSharedShow}
        label="Novo Compartilhado"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  segmentedButtons: {
    marginBottom: 16,
  },
  pendingCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 1,
  },
  pendingInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pendingShowName: {
    fontSize: 14,
    fontWeight: '600',
  },
  pendingDetail: {
    fontSize: 12,
    marginTop: 2,
  },
  pendingActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptBtn: {
    flex: 1,
  },
  list: {
    paddingBottom: 80,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
