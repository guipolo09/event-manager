import React, { useState, useEffect } from 'react';
import { StyleSheet, View, FlatList, Alert } from 'react-native';
import { FAB, SegmentedButtons, useTheme, Text, IconButton } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, ShowCard, EmptyState, LoadingState } from '../components';
import { useShows } from '../hooks';
import type { RootStackParamList, Show } from '../types';

type ShowsNavigationProp = StackNavigationProp<RootStackParamList, 'Shows'>;

type FilterType = 'upcoming' | 'thisMonth' | 'all' | 'completed';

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
    getUpcomingShows,
    getPastShows,
    getShowsByMonth,
  } = useShows();

  const [filter, setFilter] = useState<FilterType>('upcoming');
  const [filteredShows, setFilteredShows] = useState<Show[]>([]);

  // Seletor de mês para as abas "all" e "completed"
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  useEffect(() => {
    filterShows();
  }, [filter, shows, selectedYear, selectedMonth]);

  const filterShows = async () => {
    let result: Show[] = [];

    switch (filter) {
      case 'upcoming':
        result = await getUpcomingShows();
        break;
      case 'thisMonth':
        const now = new Date();
        result = await getShowsByMonth(now.getFullYear(), now.getMonth() + 1);
        result = result.filter(show => show.status !== 'cancelled');
        break;
      case 'completed':
        // Filtrar por mês selecionado
        const monthShows = await getShowsByMonth(selectedYear, selectedMonth);
        result = monthShows.filter(show => show.status === 'completed');
        break;
      case 'all':
      default:
        // Filtrar por mês selecionado
        result = await getShowsByMonth(selectedYear, selectedMonth);
        break;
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
    navigation.navigate('CreateShow', {});
  };

  const handleEditShow = (show: Show) => {
    navigation.navigate('CreateShow', { showId: show.id });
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

  if (loading) {
    return <LoadingState />;
  }

  const getEmptyMessage = () => {
    switch (filter) {
      case 'upcoming':
        return {
          icon: 'calendar-blank',
          title: 'Nenhum evento próximo',
          description: 'Adicione novos eventos para começar',
        };
      case 'thisMonth':
        return {
          icon: 'calendar-month',
          title: 'Nenhum evento este mês',
          description: 'Você não tem eventos agendados para este mês',
        };
      case 'completed':
        return {
          icon: 'check-circle',
          title: 'Nenhum evento realizado',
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

      <SegmentedButtons
        value={filter}
        onValueChange={(value) => setFilter(value as FilterType)}
        buttons={[
          { value: 'upcoming', label: 'Próximos' },
          { value: 'thisMonth', label: 'Este Mês' },
          { value: 'all', label: 'Todos' },
          { value: 'completed', label: 'Realizados' },
        ]}
        style={[styles.segmentedButtons, { backgroundColor: theme.colors.surface }]}
      />

      {/* Seletor de mês para abas "all" e "completed" */}
      {(filter === 'all' || filter === 'completed') && (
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
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <ShowCard
              show={item}
              onEdit={handleEditShow}
              onDelete={handleDeleteShow}
              onCancel={handleCancelShow}
              onMarkPaid={handleMarkPaid}
              onMarkCompleted={handleMarkCompleted}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateShow}
        label="Novo Evento"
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
