import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text, IconButton, useTheme } from 'react-native-paper';
import type { Artist } from '../types';

interface ArtistCardProps {
  artist: Artist;
  onEdit?: (artist: Artist) => void;
  onDelete?: (artist: Artist) => void;
  onSelect?: (artist: Artist) => void;
  selectable?: boolean;
  selected?: boolean;
}

export const ArtistCard: React.FC<ArtistCardProps> = ({
  artist,
  onEdit,
  onDelete,
  onSelect,
  selectable = false,
  selected = false,
}) => {
  const theme = useTheme();

  const handlePress = () => {
    if (selectable && onSelect) {
      onSelect(artist);
    }
  };

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: selected ? theme.colors.primary : theme.colors.outline,
        },
        selected && styles.selectedCard,
      ]}
      onPress={selectable ? handlePress : undefined}
    >
      <Card.Content style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.name, { color: theme.colors.onSurface }]}>
              {artist.name}
            </Text>
            {artist.role && (
              <Text style={[styles.role, { color: theme.colors.onSurfaceVariant }]}>
                {artist.role}
              </Text>
            )}
          </View>

          {!selectable && (onEdit || onDelete) && (
            <View style={styles.actions}>
              {onEdit && (
                <IconButton
                  icon="pencil"
                  size={20}
                  onPress={() => onEdit(artist)}
                  iconColor={theme.colors.primary}
                />
              )}
              {onDelete && (
                <IconButton
                  icon="delete"
                  size={20}
                  onPress={() => onDelete(artist)}
                  iconColor={theme.colors.error}
                />
              )}
            </View>
          )}
        </View>

        {(artist.contact?.phone || artist.contact?.email) && (
          <View style={[styles.contact, { borderTopColor: theme.colors.outlineVariant }]}>
            {artist.contact.phone && (
              <Text style={[styles.contactText, { color: theme.colors.onSurfaceVariant }]}>
                📞 {artist.contact.phone}
              </Text>
            )}
            {artist.contact.email && (
              <Text style={[styles.contactText, { color: theme.colors.onSurfaceVariant }]}>
                ✉️ {artist.contact.email}
              </Text>
            )}
          </View>
        )}

        {artist.eventCount !== undefined && artist.eventCount > 0 && (
          <Text style={[styles.eventCount, { color: theme.colors.onSurfaceVariant }]}>
            🎸 {artist.eventCount} {artist.eventCount === 1 ? 'evento' : 'eventos'}
          </Text>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderWidth: 2,
  },
  selectedCard: {
    borderWidth: 3,
  },
  content: {
    paddingVertical: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerLeft: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  role: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  contact: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  contactText: {
    fontSize: 13,
    marginBottom: 2,
  },
  eventCount: {
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
