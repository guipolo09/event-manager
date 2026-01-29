import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text, IconButton, Chip, useTheme } from 'react-native-paper';
import type { Venue } from '../types';
import { VENUE_TYPE_LABELS, VENUE_TYPE_ICONS } from '../utils/constants';

interface VenueCardProps {
  venue: Venue;
  onEdit?: (venue: Venue) => void;
  onDelete?: (venue: Venue) => void;
  onSelect?: (venue: Venue) => void;
  selectable?: boolean;
  selected?: boolean;
}

export const VenueCard: React.FC<VenueCardProps> = ({
  venue,
  onEdit,
  onDelete,
  onSelect,
  selectable = false,
  selected = false,
}) => {
  const theme = useTheme();

  const handlePress = () => {
    if (selectable && onSelect) {
      onSelect(venue);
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
              {venue.name}
            </Text>
            <View style={styles.typeRow}>
              <Chip
                icon={VENUE_TYPE_ICONS[venue.type]}
                compact
                style={[styles.typeChip, { backgroundColor: theme.colors.primaryContainer }]}
                textStyle={{ color: theme.colors.onPrimaryContainer }}
              >
                {VENUE_TYPE_LABELS[venue.type]}
              </Chip>
            </View>
          </View>

          {!selectable && (onEdit || onDelete) && (
            <View style={styles.actions}>
              {onEdit && (
                <IconButton
                  icon="pencil"
                  size={20}
                  onPress={() => onEdit(venue)}
                  iconColor={theme.colors.primary}
                />
              )}
              {onDelete && (
                <IconButton
                  icon="delete"
                  size={20}
                  onPress={() => onDelete(venue)}
                  iconColor={theme.colors.error}
                />
              )}
            </View>
          )}
        </View>

        {venue.address && (
          <Text style={[styles.address, { color: theme.colors.onSurfaceVariant }]}>
            📍 {venue.address}
          </Text>
        )}

        {venue.eventCount !== undefined && venue.eventCount > 0 && (
          <Text style={[styles.eventCount, { color: theme.colors.onSurfaceVariant }]}>
            🎸 {venue.eventCount} {venue.eventCount === 1 ? 'evento' : 'eventos'}
          </Text>
        )}

        {venue.contact && (venue.contact.name || venue.contact.phone) && (
          <View style={styles.contact}>
            {venue.contact.name && (
              <Text style={[styles.contactText, { color: theme.colors.onSurfaceVariant }]}>
                👤 {venue.contact.name}
              </Text>
            )}
            {venue.contact.phone && (
              <Text style={[styles.contactText, { color: theme.colors.onSurfaceVariant }]}>
                📞 {venue.contact.phone}
              </Text>
            )}
          </View>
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
    marginBottom: 6,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeChip: {
    marginRight: 8,
  },
  address: {
    fontSize: 14,
    marginTop: 4,
  },
  eventCount: {
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  contact: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  contactText: {
    fontSize: 13,
    marginBottom: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
