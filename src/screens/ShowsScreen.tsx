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

type ShowsNavigationProp = StackNavigationProp<RootStackParamList, 'Shows'>;

type MainTab = 'all' | 'mine' | 'shared';
type SubTab = 'upcoming' | 'thisMonth' | 'completed';
type SharedSubTab = 'myShared' | 'participating' | 'invites';

export const ShowsScreen: React.FC = () => {
  const navigation = useNavigation<ShowsNavigationProp>();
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

  const [mainTab, setMainTab] = useState<MainTab>('all');
  const [subTab, setSubTab] = useState<SubTab>('upcoming');
  const [sharedSubTab, setSharedSubTab] = useState<SharedSubTab>('myShared');
  const [filteredShows, setFilteredShows] = useState<Show[]>([]);

  // Seletor de mês para a sub-aba "completed"
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  useEffect(() => {
    filterShows();
  }, [mainTab, subTab, sharedSubTab, shows, selectedYear, selectedMonth, sharedWithMe, mySharedShows]);

  const sortByDateTime = (a: Show, b: Show) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.startTime.localeCompare(b.startTime);
  };

  // Merge local + cloud, preservando propriedades de compartilhamento do cloud
  // Nota: NÃO sobrescreve status - local pode ser mais recente que cloud
  const mergeShows = (local: Show[], shared: Show[]) => {
    const sharedMap = new Map(shared.map(s => [s.id, s]));
    const processedIds = new Set<string>();
    const result: Show[] = [];

    for (const show of local) {
      const cloudVersion = sharedMap.get(show.id);
      if (cloudVersion) {
        result.push({
          ...show,
          isShared: cloudVersion.isShared || show.isShared,
          ownerId: cloudVersion.ownerId || show.ownerId,
          ownerName: cloudVersion.ownerName || show.ownerName,
          participants: cloudVersion.participants || show.participants,
          participantFees: cloudVersion.participantFees || show.participantFees,
        });
      } else {
        result.push(show);
      }
      processedIds.add(show.id);
    }

    for (const show of shared) {
      if (!processedIds.has(show.id)) {
        result.push(show);
      }
    }

    return result.sort(sortByDateTime);
  };

  const filterShows = async () => {
    let result: Show[] = [];

    // Aba Compartilhados: usa mesma lógica da SharedShowsScreen
    if (mainTab === 'shared') {
      switch (sharedSubTab) {
        case 'myShared': {
          // Merge cloud + local, priorizando local para status/fee (mais frescos após edição)
          const localMap = new Map(shows.map(s => [s.id, s]));
          const merged: Show[] = [];
          const processedIds = new Set<string>();

          for (const cloudShow of mySharedShows) {
            const localVersion = localMap.get(cloudShow.id);
            if (localVersion) {
              // Preferir dados locais (fee, status) mas manter props de compartilhamento do cloud
              merged.push({
                ...localVersion,
                isShared: cloudShow.isShared || localVersion.isShared,
                ownerId: cloudShow.ownerId || localVersion.ownerId,
                ownerName: cloudShow.ownerName || localVersion.ownerName,
                participants: cloudShow.participants || localVersion.participants,
                participantFees: cloudShow.participantFees || localVersion.participantFees,
              });
            } else {
              merged.push(cloudShow);
            }
            processedIds.add(cloudShow.id);
          }

          // Adicionar shows locais compartilhados que não estão no cloud
          const localShared = shows.filter(s => s.isShared && !processedIds.has(s.id));
          merged.push(...localShared);

          result = merged.sort((a, b) => b.date.localeCompare(a.date));
          break;
        }
        case 'participating':
          result = sharedWithMe;
          break;
        case 'invites':
          result = [];
          break;
      }
      setFilteredShows(result);
      return;
    }

    // Combina sharedWithMe + mySharedShows (sem duplicatas) para ter todos os eventos cloud
    const allCloudShared = (() => {
      const ids = new Set(sharedWithMe.map(s => s.id));
      return [...sharedWithMe, ...mySharedShows.filter(s => !ids.has(s.id))];
    })();

    // IDs de todos os eventos compartilhados (cloud), para excluir da aba "Meus Eventos"
    const sharedIds = new Set(allCloudShared.map(s => s.id));

    // Verifica se evento é individual (não compartilhado)
    const isIndividual = (s: Show) => !s.isShared && !sharedIds.has(s.id);

    // Abas Todos e Meus Eventos
    // Nenhum filtro por status - eventos só somem ao serem excluídos manualmente
    const today = new Date().toISOString().split('T')[0];

    switch (subTab) {
      case 'upcoming': {
        // Filtra apenas por data futura, sem filtro de status
        const localUpcoming = shows
          .filter(s => s.date >= today)
          .sort(sortByDateTime);
        const cloudUpcoming = allCloudShared.filter(s => s.date >= today);

        if (mainTab === 'all') {
          result = mergeShows(localUpcoming, cloudUpcoming);
        } else {
          result = localUpcoming.filter(isIndividual);
        }
        break;
      }
      case 'thisMonth': {
        const now = new Date();
        const monthStr = (now.getMonth() + 1).toString().padStart(2, '0');
        const prefix = `${now.getFullYear()}-${monthStr}`;
        // Sem filtro de status
        const localMonth = shows
          .filter(s => s.date.startsWith(prefix))
          .sort(sortByDateTime);
        const cloudMonth = allCloudShared.filter(s => s.date.startsWith(prefix));

        if (mainTab === 'all') {
          result = mergeShows(localMonth, cloudMonth);
        } else {
          result = localMonth.filter(isIndividual);
        }
        break;
      }
      case 'completed': {
        const monthStr = selectedMonth.toString().padStart(2, '0');
        const prefix = `${selectedYear}-${monthStr}`;
        const localCompleted = shows
          .filter(s => s.date.startsWith(prefix) && s.status === 'completed')
          .sort(sortByDateTime);
        const cloudCompleted = allCloudShared.filter(
          s => s.date.startsWith(prefix) && s.status === 'completed'
        );

        if (mainTab === 'all') {
          result = mergeShows(localCompleted, cloudCompleted);
        } else {
          result = localCompleted.filter(isIndividual);
        }
        break;
      }
    }

    setFilteredShows(result);
  };

  const changeMonth = (delta: number) => {
    let newMonth = selectedMonth + delta;
    let newYear = selectedYear;

    if (newMonth > 12) {
      newMonth = 1;
      newYear += 1;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear -= 1;
    }

    setSelectedMonth(newMonth);
    setSelectedYear(newYear);
  };

  const handleCreateShow = () => {
    if (mainTab === 'shared') {
      navigation.navigate('CreateSharedShow', {});
    } else {
      navigation.navigate('CreateShow', {});
    }
  };

  const handleEditShow = (show: Show) => {
    if (show.isShared && !isShowOwner(show, currentUserId)) {
      navigation.navigate('ParticipantShow', { showId: show.id });
    } else if (show.isShared) {
      navigation.navigate('CreateSharedShow', { showId: show.id });
    } else {
      navigation.navigate('CreateShow', { showId: show.id });
    }
  };

  const handleDeleteShow = (show: Show) => {
    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente excluir o evento "${show.title}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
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
        {
          text: 'Cancelar',
          style: 'cancel',
        },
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
        {
          text: 'Cancelar',
          style: 'cancel',
        },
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
        {
          text: 'Voltar',
          style: 'cancel',
        },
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
    if (mainTab === 'shared') {
      switch (sharedSubTab) {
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
    }

    const tabLabel = mainTab === 'all' ? '' : ' individual';
    switch (subTab) {
      case 'upcoming':
        return {
          icon: 'calendar-blank',
          title: `Nenhum evento${tabLabel} próximo`,
          description: 'Adicione novos eventos para começar',
        };
      case 'thisMonth':
        return {
          icon: 'calendar-month',
          title: `Nenhum evento${tabLabel} este mês`,
          description: 'Você não tem eventos agendados para este mês',
        };
      case 'completed':
        return {
          icon: 'check-circle',
          title: `Nenhum evento${tabLabel} realizado`,
          description: 'Eventos marcados como realizados aparecerão aqui',
        };
      default:
        return {
          icon: 'music-note-off',
          title: 'Nenhum evento cadastrado',
          description: 'Comece adicionando seu primeiro evento',
        };
    }
  };

  const emptyMessage = getEmptyMessage();

  // Conteúdo da aba Compartilhados (mesma lógica da SharedShowsScreen)
  const renderSharedContent = () => (
    <>
      <SegmentedButtons
        value={sharedSubTab}
        onValueChange={(value) => setSharedSubTab(value as SharedSubTab)}
        buttons={[
          { value: 'myShared', label: 'Meus Eventos' },
          { value: 'participating', label: 'Participando' },
          { value: 'invites', label: `Convites${pendingInvites.length > 0 ? ` (${pendingInvites.length})` : ''}` },
        ]}
        style={[styles.subSegmentedButtons, { backgroundColor: theme.colors.surface }]}
        density="small"
      />

      {/* Aba Convites: lista de convites pendentes */}
      {sharedSubTab === 'invites' && pendingInvites.length > 0 && (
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

      {/* Aba Convites: estado vazio */}
      {sharedSubTab === 'invites' && pendingInvites.length === 0 && (
        <EmptyState
          icon={emptyMessage.icon}
          title={emptyMessage.title}
          description={emptyMessage.description}
        />
      )}

      {/* Abas Meus Eventos e Participando: lista de shows */}
      {sharedSubTab !== 'invites' && filteredShows.length === 0 && (
        <EmptyState
          icon={emptyMessage.icon}
          title={emptyMessage.title}
          description={emptyMessage.description}
        />
      )}

      {sharedSubTab !== 'invites' && filteredShows.length > 0 && (
        <FlatList
          data={filteredShows}
          extraData={shows}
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
    </>
  );

  // Conteúdo das abas Todos e Meus Eventos
  const renderDefaultContent = () => (
    <>
      <SegmentedButtons
        value={subTab}
        onValueChange={(value) => setSubTab(value as SubTab)}
        buttons={[
          { value: 'upcoming', label: 'Próximos' },
          { value: 'thisMonth', label: 'Este Mês' },
          { value: 'completed', label: 'Realizados' },
        ]}
        style={[styles.subSegmentedButtons, { backgroundColor: theme.colors.surface }]}
        density="small"
      />

      {subTab === 'completed' && (
        <View style={[styles.monthSelector, { backgroundColor: theme.colors.surface }]}>
          <IconButton
            icon="chevron-left"
            size={24}
            onPress={() => changeMonth(-1)}
            iconColor={theme.colors.primary}
          />
          <Text style={[styles.monthText, { color: theme.colors.onSurface }]}>
            {monthNames[selectedMonth - 1]} {selectedYear}
          </Text>
          <IconButton
            icon="chevron-right"
            size={24}
            onPress={() => changeMonth(1)}
            iconColor={theme.colors.primary}
          />
        </View>
      )}

      {filteredShows.length === 0 ? (
        <EmptyState
          icon={emptyMessage.icon}
          title={emptyMessage.title}
          description={emptyMessage.description}
        />
      ) : (
        <FlatList
          data={filteredShows}
          extraData={shows}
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
        />
      )}
    </>
  );

  return (
    <ScreenContainer scroll={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.onBackground }]}>
          Eventos
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Gerencie seus shows e apresentações
        </Text>
      </View>

      {/* Aba principal: Todos / Meus Eventos / Compartilhados */}
      <SegmentedButtons
        value={mainTab}
        onValueChange={(value) => setMainTab(value as MainTab)}
        buttons={[
          { value: 'all', label: 'Todos' },
          { value: 'mine', label: 'Meus Eventos' },
          { value: 'shared', label: 'Compartilhados' },
        ]}
        style={[styles.segmentedButtons, { backgroundColor: theme.colors.surface }]}
      />

      {mainTab === 'shared' ? renderSharedContent() : renderDefaultContent()}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateShow}
        label={mainTab === 'shared' ? 'Novo Compartilhado' : 'Novo Evento'}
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
    marginBottom: 8,
  },
  subSegmentedButtons: {
    marginBottom: 16,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderRadius: 8,
    paddingVertical: 4,
    elevation: 1,
  },
  monthText: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 16,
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
