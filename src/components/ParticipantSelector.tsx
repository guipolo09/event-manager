import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Searchbar, Checkbox, Text, Button, Avatar, Chip, useTheme } from 'react-native-paper';
import type { Contact } from '../types';

interface ParticipantSelectorProps {
  contacts: Contact[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onConfirm: () => void;
  onSkip: () => void;
}

export const ParticipantSelector: React.FC<ParticipantSelectorProps> = ({
  contacts,
  selectedIds,
  onSelectionChange,
  onConfirm,
  onSkip,
}) => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = contacts.filter(c =>
    c.contactProfile.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.contactProfile.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleSelection = (userId: string) => {
    if (selectedIds.includes(userId)) {
      onSelectionChange(selectedIds.filter(id => id !== userId));
    } else {
      onSelectionChange([...selectedIds, userId]);
    }
  };

  const selectedContacts = contacts.filter(c =>
    selectedIds.includes(c.contactUserId)
  );

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.colors.onBackground }]}>
        Compartilhar com participantes?
      </Text>

      <Searchbar
        placeholder="Filtrar contatos..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        style={styles.searchbar}
      />

      {selectedContacts.length > 0 && (
        <View style={styles.chips}>
          {selectedContacts.map(c => (
            <Chip
              key={c.contactUserId}
              mode="outlined"
              onClose={() => toggleSelection(c.contactUserId)}
              style={styles.chip}
            >
              {c.contactProfile.displayName}
            </Chip>
          ))}
        </View>
      )}

      <View style={styles.list}>
        {filtered.map(item => {
          const profile = item.contactProfile;
          const isSelected = selectedIds.includes(item.contactUserId);
          const initials = profile.displayName
            .split(' ')
            .map(n => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();

          return (
            <View
              key={item.id}
              style={[
                styles.row,
                isSelected && { backgroundColor: theme.colors.primaryContainer + '30' },
              ]}
            >
              <Checkbox
                status={isSelected ? 'checked' : 'unchecked'}
                onPress={() => toggleSelection(item.contactUserId)}
              />
              {profile.avatarUrl ? (
                <Avatar.Image size={36} source={{ uri: profile.avatarUrl }} />
              ) : (
                <Avatar.Text
                  size={36}
                  label={initials}
                  style={{ backgroundColor: theme.colors.primaryContainer }}
                  labelStyle={{ color: theme.colors.onPrimaryContainer, fontSize: 14 }}
                />
              )}
              <View style={styles.info}>
                <Text style={{ color: theme.colors.onSurface }}>{profile.displayName}</Text>
                <Text style={[styles.email, { color: theme.colors.onSurfaceVariant }]}>
                  {profile.email}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Button mode="outlined" onPress={onSkip} style={styles.actionButton}>
          Pular
        </Button>
        <Button
          mode="contained"
          onPress={onConfirm}
          disabled={selectedIds.length === 0}
          style={styles.actionButton}
        >
          Confirmar ({selectedIds.length})
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  searchbar: {
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 8,
  },
  chip: {
    marginBottom: 4,
  },
  list: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    marginBottom: 2,
  },
  info: {
    flex: 1,
    marginLeft: 8,
  },
  email: {
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  actionButton: {
    flex: 1,
  },
});
