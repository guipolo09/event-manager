import React, { useState, useCallback } from 'react';
import { StyleSheet, View, FlatList, Alert } from 'react-native';
import {
  SegmentedButtons,
  Searchbar,
  Text,
  Button,
  Avatar,
  Card,
  useTheme,
} from 'react-native-paper';
import { ScreenContainer, EmptyState, LoadingState } from '../components';
import { ContactCard } from '../components/ContactCard';
import { useContacts } from '../hooks/useContacts';
import type { UserProfile } from '../types';

type TabType = 'contacts' | 'pending' | 'search';

export const ContactsScreen: React.FC = () => {
  const theme = useTheme();
  const {
    contacts,
    pendingReceived,
    pendingSent,
    loading,
    refresh,
    searchUsers,
    sendInvite,
    acceptInvite,
    declineInvite,
    removeContact,
  } = useContacts();

  const [tab, setTab] = useState<TabType>('contacts');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = useCallback(async () => {
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    const results = await searchUsers(searchQuery.trim());
    setSearchResults(results);
    setSearching(false);
  }, [searchQuery, searchUsers]);

  const handleSendInvite = async (user: UserProfile) => {
    const result = await sendInvite(user.id);
    if (result.success) {
      Alert.alert('Sucesso', `Convite enviado para ${user.displayName}`);
      setSearchResults(prev => prev.filter(u => u.id !== user.id));
    } else {
      Alert.alert('Erro', result.message);
    }
  };

  const handleAccept = async (contactId: string) => {
    const result = await acceptInvite(contactId);
    if (!result.success) {
      Alert.alert('Erro', result.message);
    }
  };

  const handleDecline = async (contactId: string) => {
    Alert.alert('Recusar convite', 'Deseja recusar este convite?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Recusar',
        style: 'destructive',
        onPress: async () => {
          const result = await declineInvite(contactId);
          if (!result.success) Alert.alert('Erro', result.message);
        },
      },
    ]);
  };

  const handleRemove = async (contactId: string, name: string) => {
    Alert.alert('Remover contato', `Deseja remover ${name} dos seus contatos?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          const result = await removeContact(contactId);
          if (!result.success) Alert.alert('Erro', result.message);
        },
      },
    ]);
  };

  if (loading) {
    return <LoadingState />;
  }

  const renderSearchResult = ({ item }: { item: UserProfile }) => {
    const initials = item.displayName
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return (
      <Card style={[styles.searchCard, { backgroundColor: theme.colors.surface }]}>
        <Card.Content style={styles.searchContent}>
          <View style={styles.searchRow}>
            {item.avatarUrl ? (
              <Avatar.Image size={40} source={{ uri: item.avatarUrl }} />
            ) : (
              <Avatar.Text
                size={40}
                label={initials}
                style={{ backgroundColor: theme.colors.primaryContainer }}
                labelStyle={{ color: theme.colors.onPrimaryContainer }}
              />
            )}
            <View style={styles.searchInfo}>
              <Text style={[styles.searchName, { color: theme.colors.onSurface }]}>
                {item.displayName}
              </Text>
              <Text style={[styles.searchEmail, { color: theme.colors.onSurfaceVariant }]}>
                {item.email}
              </Text>
            </View>
            <Button
              mode="contained"
              compact
              onPress={() => handleSendInvite(item)}
            >
              Convidar
            </Button>
          </View>
        </Card.Content>
      </Card>
    );
  };

  return (
    <ScreenContainer scroll={false}>
      <SegmentedButtons
        value={tab}
        onValueChange={(value) => setTab(value as TabType)}
        buttons={[
          { value: 'contacts', label: `Contatos (${contacts.length})` },
          { value: 'pending', label: `Pendentes (${pendingReceived.length})` },
          { value: 'search', label: 'Buscar' },
        ]}
        style={styles.segmented}
      />

      {tab === 'contacts' && (
        contacts.length === 0 ? (
          <EmptyState
            icon="account-group"
            title="Nenhum contato"
            description="Busque pessoas para adicionar aos seus contatos"
          />
        ) : (
          <FlatList
            data={contacts}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <ContactCard
                contact={item}
                mode="accepted"
                onRemove={() => handleRemove(item.id, item.contactProfile.displayName)}
              />
            )}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            onRefresh={refresh}
            refreshing={loading}
          />
        )
      )}

      {tab === 'pending' && (
        <FlatList
          data={[...pendingReceived, ...pendingSent]}
          keyExtractor={item => item.id}
          ListHeaderComponent={
            pendingReceived.length > 0 ? (
              <Text style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
                Convites Recebidos
              </Text>
            ) : null
          }
          renderItem={({ item }) => {
            const isReceived = pendingReceived.some(c => c.id === item.id);
            return (
              <ContactCard
                contact={item}
                mode={isReceived ? 'received' : 'sent'}
                onAccept={() => handleAccept(item.id)}
                onDecline={() => handleDecline(item.id)}
              />
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="email-open"
              title="Nenhum convite pendente"
              description="Convites recebidos e enviados aparecerão aqui"
            />
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onRefresh={refresh}
          refreshing={loading}
        />
      )}

      {tab === 'search' && (
        <View style={styles.searchContainer}>
          <Searchbar
            placeholder="Buscar por email ou nome..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            style={styles.searchbar}
          />
          <Button
            mode="contained"
            onPress={handleSearch}
            loading={searching}
            disabled={searching || searchQuery.trim().length < 2}
            style={styles.searchButton}
          >
            Buscar
          </Button>

          <FlatList
            data={searchResults}
            keyExtractor={item => item.id}
            renderItem={renderSearchResult}
            ListEmptyComponent={
              searchQuery.length > 0 && !searching ? (
                <EmptyState
                  icon="account-search"
                  title="Nenhum resultado"
                  description="Tente buscar por email ou nome"
                />
              ) : null
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  segmented: {
    marginBottom: 16,
  },
  list: {
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  searchContainer: {
    flex: 1,
  },
  searchbar: {
    marginBottom: 8,
  },
  searchButton: {
    marginBottom: 16,
  },
  searchCard: {
    marginBottom: 8,
  },
  searchContent: {
    paddingVertical: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInfo: {
    flex: 1,
    marginLeft: 12,
  },
  searchName: {
    fontSize: 15,
    fontWeight: '600',
  },
  searchEmail: {
    fontSize: 12,
    marginTop: 2,
  },
});
