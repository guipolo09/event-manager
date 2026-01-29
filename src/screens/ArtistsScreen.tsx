import React, { useState } from 'react';
import { StyleSheet, View, FlatList, Alert } from 'react-native';
import { FAB, Searchbar, useTheme, Text } from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, ArtistCard, EmptyState, LoadingState } from '../components';
import { useArtists } from '../hooks';
import type { RootStackParamList, Artist } from '../types';

type ArtistsNavigationProp = StackNavigationProp<RootStackParamList, 'Artists'>;

export const ArtistsScreen: React.FC = () => {
  const navigation = useNavigation<ArtistsNavigationProp>();
  const theme = useTheme();
  const { artists, loading, deleteArtist, refresh } = useArtists();
  const [searchQuery, setSearchQuery] = useState('');

  // Atualiza lista quando a tela recebe foco
  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const filteredArtists = artists.filter(artist =>
    artist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    artist.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateArtist = () => {
    navigation.navigate('CreateArtist', {});
  };

  const handleEditArtist = (artist: Artist) => {
    navigation.navigate('CreateArtist', { artistId: artist.id });
  };

  const handleDeleteArtist = (artist: Artist) => {
    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente excluir o artista "${artist.name}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteArtist(artist.id);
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
          Artistas
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Gerencie os artistas e bandas para quem você toca
        </Text>
      </View>

      <Searchbar
        placeholder="Buscar artistas..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={[styles.searchbar, { backgroundColor: theme.colors.surface }]}
      />

      {filteredArtists.length === 0 ? (
        <EmptyState
          icon="account-music"
          title="Nenhum artista cadastrado"
          description="Adicione os artistas e bandas para quem você toca"
        />
      ) : (
        <FlatList
          data={filteredArtists}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <ArtistCard
              artist={item}
              onEdit={handleEditArtist}
              onDelete={handleDeleteArtist}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateArtist}
        label="Novo Artista"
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
