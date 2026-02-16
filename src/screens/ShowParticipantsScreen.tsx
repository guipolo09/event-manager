import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert } from 'react-native';
import { Text, Button, useTheme, Divider } from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { ScreenContainer, LoadingState } from '../components';
import { ParticipantList } from '../components/ParticipantList';
import { ParticipantSelector } from '../components/ParticipantSelector';
import { useSharedShows } from '../hooks/useSharedShows';
import { useContacts } from '../hooks/useContacts';
import { useAuth } from '../hooks/useAuth';
import type { RootStackParamList, ShowParticipant } from '../types';

type ShowParticipantsRouteProp = RouteProp<RootStackParamList, 'ShowParticipants'>;

export const ShowParticipantsScreen: React.FC = () => {
  const theme = useTheme();
  const route = useRoute<ShowParticipantsRouteProp>();
  const navigation = useNavigation();
  const { showId } = route.params;

  const { state: authState } = useAuth();
  const { getParticipants, shareShow, removeParticipant, respondToInvite } = useSharedShows();
  const { contacts } = useContacts();

  const [participants, setParticipants] = useState<ShowParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSelector, setShowSelector] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const isOwner = participants.some(
    p => p.userId === authState.user?.id && p.role === 'owner'
  );
  const isParticipant = participants.some(
    p => p.userId === authState.user?.id && p.role === 'participant'
  );
  const isPending = participants.some(
    p => p.userId === authState.user?.id && p.status === 'pending'
  );

  const loadParticipants = async () => {
    setLoading(true);
    const data = await getParticipants(showId);
    setParticipants(data);
    setLoading(false);
  };

  useEffect(() => {
    loadParticipants();
  }, [showId]);

  const handleRemove = (userId: string) => {
    const participant = participants.find(p => p.userId === userId);
    Alert.alert(
      'Remover participante',
      `Remover ${participant?.displayName || 'participante'}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            const result = await removeParticipant(showId, userId);
            if (result.success) {
              await loadParticipants();
            } else {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]
    );
  };

  const handleAddParticipants = async () => {
    if (selectedIds.length === 0) {
      setShowSelector(false);
      return;
    }

    const result = await shareShow(showId, selectedIds);
    if (result.success) {
      setShowSelector(false);
      setSelectedIds([]);
      await loadParticipants();
      Alert.alert('Sucesso', 'Participantes adicionados!');
    } else {
      Alert.alert('Erro', result.message);
    }
  };

  const handleRespondInvite = (accept: boolean) => {
    Alert.alert(
      accept ? 'Aceitar convite' : 'Recusar convite',
      accept ? 'Aceitar o convite para este evento?' : 'Recusar o convite?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: accept ? 'Aceitar' : 'Recusar',
          style: accept ? 'default' : 'destructive',
          onPress: async () => {
            const result = await respondToInvite(showId, accept);
            if (result.success) {
              await loadParticipants();
            } else {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]
    );
  };

  const handleLeaveShow = () => {
    Alert.alert('Sair do evento', 'Deseja sair deste evento compartilhado?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          if (!authState.user) return;
          const result = await removeParticipant(showId, authState.user.id);
          if (result.success) {
            navigation.goBack();
          } else {
            Alert.alert('Erro', result.message);
          }
        },
      },
    ]);
  };

  if (loading) {
    return <LoadingState />;
  }

  if (showSelector) {
    // Filtrar contatos que já são participantes
    const existingUserIds = participants.map(p => p.userId);
    const availableContacts = contacts.filter(
      c => !existingUserIds.includes(c.contactUserId)
    );

    return (
      <ScreenContainer scroll={false}>
        <ParticipantSelector
          contacts={availableContacts}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onConfirm={handleAddParticipants}
          onSkip={() => setShowSelector(false)}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Text style={[styles.title, { color: theme.colors.onBackground }]}>
        Participantes ({participants.length})
      </Text>

      <ParticipantList
        participants={participants}
        currentUserId={authState.user?.id}
        isOwner={isOwner}
        onRemove={handleRemove}
      />

      <Divider style={styles.divider} />

      {isPending && (
        <View style={styles.inviteActions}>
          <Text style={[styles.inviteText, { color: theme.colors.onSurfaceVariant }]}>
            Você foi convidado para este evento
          </Text>
          <View style={styles.inviteButtons}>
            <Button
              mode="contained"
              onPress={() => handleRespondInvite(true)}
              style={styles.inviteButton}
            >
              Aceitar
            </Button>
            <Button
              mode="outlined"
              onPress={() => handleRespondInvite(false)}
              style={styles.inviteButton}
            >
              Recusar
            </Button>
          </View>
        </View>
      )}

      {isOwner && (
        <Button
          mode="contained"
          icon="account-plus"
          onPress={() => setShowSelector(true)}
          style={styles.addButton}
        >
          Adicionar Participante
        </Button>
      )}

      {isParticipant && !isPending && (
        <Button
          mode="outlined"
          icon="exit-to-app"
          onPress={handleLeaveShow}
          textColor={theme.colors.error}
          style={styles.leaveButton}
        >
          Sair do Evento
        </Button>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  divider: {
    marginVertical: 16,
  },
  inviteActions: {
    marginBottom: 16,
  },
  inviteText: {
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
  },
  inviteButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  inviteButton: {
    flex: 1,
  },
  addButton: {
    marginTop: 8,
  },
  leaveButton: {
    marginTop: 8,
  },
});
