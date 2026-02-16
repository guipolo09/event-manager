import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text, Avatar, Button, useTheme } from 'react-native-paper';
import type { Contact } from '../types';

interface ContactCardProps {
  contact: Contact;
  mode: 'accepted' | 'received' | 'sent';
  onAccept?: () => void;
  onDecline?: () => void;
  onRemove?: () => void;
}

export const ContactCard: React.FC<ContactCardProps> = ({
  contact,
  mode,
  onAccept,
  onDecline,
  onRemove,
}) => {
  const theme = useTheme();
  const profile = contact.contactProfile;
  const initials = profile.displayName
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Card.Content style={styles.content}>
        <View style={styles.row}>
          {profile.avatarUrl ? (
            <Avatar.Image size={48} source={{ uri: profile.avatarUrl }} />
          ) : (
            <Avatar.Text
              size={48}
              label={initials}
              style={{ backgroundColor: theme.colors.primaryContainer }}
              labelStyle={{ color: theme.colors.onPrimaryContainer }}
            />
          )}
          <View style={styles.info}>
            <Text style={[styles.name, { color: theme.colors.onSurface }]}>
              {profile.displayName}
            </Text>
            <Text style={[styles.email, { color: theme.colors.onSurfaceVariant }]}>
              {profile.email}
            </Text>
            {mode === 'sent' && (
              <Text style={[styles.status, { color: theme.colors.primary }]}>
                Aguardando resposta
              </Text>
            )}
          </View>
        </View>

        {mode === 'received' && (
          <View style={styles.actions}>
            <Button
              mode="contained"
              onPress={onAccept}
              compact
              style={styles.acceptButton}
            >
              Aceitar
            </Button>
            <Button
              mode="outlined"
              onPress={onDecline}
              compact
              style={styles.declineButton}
            >
              Recusar
            </Button>
          </View>
        )}

        {mode === 'accepted' && (
          <View style={styles.actions}>
            <Button
              mode="text"
              onPress={onRemove}
              compact
              textColor={theme.colors.error}
            >
              Remover
            </Button>
          </View>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 8,
  },
  content: {
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  email: {
    fontSize: 13,
    marginTop: 2,
  },
  status: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 8,
  },
  acceptButton: {
    marginRight: 4,
  },
  declineButton: {},
});
