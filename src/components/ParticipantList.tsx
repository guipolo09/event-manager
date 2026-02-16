import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, Avatar, Chip, IconButton, useTheme } from 'react-native-paper';
import type { ShowParticipant } from '../types';

interface ParticipantListProps {
  participants: ShowParticipant[];
  currentUserId?: string;
  isOwner: boolean;
  onRemove?: (userId: string) => void;
}

export const ParticipantList: React.FC<ParticipantListProps> = ({
  participants,
  currentUserId,
  isOwner,
  onRemove,
}) => {
  const theme = useTheme();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return theme.colors.primary;
      case 'pending': return '#FF9800';
      case 'declined': return theme.colors.error;
      default: return theme.colors.onSurfaceVariant;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'accepted': return 'Aceito';
      case 'pending': return 'Pendente';
      case 'declined': return 'Recusou';
      default: return status;
    }
  };

  return (
    <View style={styles.container}>
      {participants.map(participant => {
        const initials = participant.displayName
          .split(' ')
          .map(n => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        const isCurrentUser = participant.userId === currentUserId;
        const canRemove = isOwner && !isCurrentUser && participant.role !== 'owner';

        return (
          <View key={participant.id} style={styles.row}>
            {participant.avatarUrl ? (
              <Avatar.Image size={40} source={{ uri: participant.avatarUrl }} />
            ) : (
              <Avatar.Text
                size={40}
                label={initials}
                style={{ backgroundColor: theme.colors.primaryContainer }}
                labelStyle={{ color: theme.colors.onPrimaryContainer }}
              />
            )}
            <View style={styles.info}>
              <Text style={[styles.name, { color: theme.colors.onSurface }]}>
                {participant.displayName}
                {isCurrentUser ? ' (você)' : ''}
              </Text>
              <View style={styles.badges}>
                {participant.role === 'owner' && (
                  <Chip compact style={styles.roleBadge} textStyle={styles.roleBadgeText}>
                    Organizador
                  </Chip>
                )}
                <Text style={[styles.status, { color: getStatusColor(participant.status) }]}>
                  {getStatusLabel(participant.status)}
                </Text>
              </View>
            </View>
            {canRemove && onRemove && (
              <IconButton
                icon="close"
                size={20}
                onPress={() => onRemove(participant.userId)}
                iconColor={theme.colors.error}
              />
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  roleBadge: {
    height: 24,
  },
  roleBadgeText: {
    fontSize: 11,
  },
  status: {
    fontSize: 12,
  },
});
