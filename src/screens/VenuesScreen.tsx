import React, { useState } from 'react';
import { StyleSheet, View, FlatList, Alert } from 'react-native';
import { FAB, Searchbar, useTheme, Text } from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, VenueCard, EmptyState, LoadingState } from '../components';
import { useVenues } from '../hooks';
import type { RootStackParamList, Venue } from '../types';

type VenuesNavigationProp = StackNavigationProp<RootStackParamList, 'Venues'>;

export const VenuesScreen: React.FC = () => {
  const navigation = useNavigation<VenuesNavigationProp>();
  const theme = useTheme();
  const { venues, loading, deleteVenue, refresh } = useVenues();
  const [searchQuery, setSearchQuery] = useState('');

  // Atualiza lista quando a tela recebe foco
  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const filteredVenues = venues.filter(venue =>
    venue.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    venue.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateVenue = () => {
    navigation.navigate('CreateVenue', {});
  };

  const handleEditVenue = (venue: Venue) => {
    navigation.navigate('CreateVenue', { venueId: venue.id });
  };

  const handleDeleteVenue = (venue: Venue) => {
    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente excluir o local "${venue.name}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteVenue(venue.id);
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

  return (
    <ScreenContainer scroll={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.onBackground }]}>
          Locais
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Gerencie os locais onde você toca
        </Text>
      </View>

      <Searchbar
        placeholder="Buscar locais..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={[styles.searchbar, { backgroundColor: theme.colors.surface }]}
      />

      {filteredVenues.length === 0 ? (
        <EmptyState
          icon="map-marker-off"
          title="Nenhum local cadastrado"
          description="Adicione os locais onde você costuma tocar"
        />
      ) : (
        <FlatList
          data={filteredVenues}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <VenueCard
              venue={item}
              onEdit={handleEditVenue}
              onDelete={handleDeleteVenue}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateVenue}
        label="Novo Local"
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
  searchbar: {
    marginBottom: 16,
    elevation: 2,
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
