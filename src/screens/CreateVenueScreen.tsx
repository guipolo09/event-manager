// ============================================
// TELA DE CADASTRO/EDIÇÃO DE LOCAL
// ============================================

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { TextInput, Text, Snackbar, useTheme, Menu, Button } from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, BigButton } from '../components';
import { useVenues } from '../hooks';
import { EVENT_MESSAGES, VENUE_TYPE_LABELS } from '../utils/constants';
import type { RootStackParamList, VenueType } from '../types';

type CreateVenueNavigationProp = StackNavigationProp<RootStackParamList, 'CreateVenue'>;
type CreateVenueRouteProp = RouteProp<RootStackParamList, 'CreateVenue'>;

export const CreateVenueScreen: React.FC = () => {
  const navigation = useNavigation<CreateVenueNavigationProp>();
  const route = useRoute<CreateVenueRouteProp>();
  const { venues, createVenue, updateVenue } = useVenues();
  const theme = useTheme();

  const editingVenueId = route.params?.venueId;
  const isEditing = !!editingVenueId;

  const [name, setName] = useState('');
  const [type, setType] = useState<VenueType>('bar');
  const [address, setAddress] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);

  useEffect(() => {
    if (editingVenueId) {
      const venue = venues.find(v => v.id === editingVenueId);
      if (venue) {
        setName(venue.name);
        setType(venue.type);
        setAddress(venue.address || '');
        setContactName(venue.contact?.name || '');
        setContactPhone(venue.contact?.phone || '');
        setContactEmail(venue.contact?.email || '');
      }
    }
  }, [editingVenueId, venues]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const validate = (): boolean => {
    if (!name.trim()) {
      showSnackbar(EVENT_MESSAGES.VENUE_NAME_REQUIRED);
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      let result;
      if (isEditing) {
        result = await updateVenue(editingVenueId, {
          name: name.trim(),
          type,
          address: address.trim() || undefined,
          contactName: contactName.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
        });
      } else {
        result = await createVenue({
          name: name.trim(),
          type,
          address: address.trim() || undefined,
          contactName: contactName.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
        });
      }

      if (result.success) {
        navigation.goBack();
      } else {
        showSnackbar(result.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const venueTypes: VenueType[] = ['bar', 'venue', 'private', 'festival', 'wedding', 'corporate', 'other'];

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.onBackground }]}>
              {isEditing ? 'Editar Local' : 'Novo Local'}
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              Preencha os dados do local
            </Text>
          </View>

          <View style={styles.form}>
            <TextInput
              label="Nome do local"
              value={name}
              onChangeText={setName}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: Bar do João"
              autoCapitalize="words"
              maxLength={100}
            />

            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setMenuVisible(true)}
                  style={styles.menuButton}
                  contentStyle={styles.menuButtonContent}
                >
                  {VENUE_TYPE_LABELS[type]}
                </Button>
              }
            >
              {venueTypes.map(venueType => (
                <Menu.Item
                  key={venueType}
                  onPress={() => {
                    setType(venueType);
                    setMenuVisible(false);
                  }}
                  title={VENUE_TYPE_LABELS[venueType]}
                />
              ))}
            </Menu>

            <TextInput
              label="Endereço (opcional)"
              value={address}
              onChangeText={setAddress}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: Rua ABC, 123"
              autoCapitalize="words"
              maxLength={200}
            />

            <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
              Contato (opcional)
            </Text>

            <TextInput
              label="Nome do contato"
              value={contactName}
              onChangeText={setContactName}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: João Silva"
              autoCapitalize="words"
              maxLength={100}
            />

            <TextInput
              label="Telefone"
              value={contactPhone}
              onChangeText={setContactPhone}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: (11) 99999-9999"
              keyboardType="phone-pad"
              maxLength={20}
            />

            <TextInput
              label="Email"
              value={contactEmail}
              onChangeText={setContactEmail}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: contato@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              maxLength={100}
            />
          </View>

          <View style={styles.actions}>
            <BigButton
              label="Cancelar"
              mode="outlined"
              onPress={() => navigation.goBack()}
            />
            <BigButton
              label={isEditing ? 'Salvar' : 'Cadastrar'}
              icon="check"
              onPress={handleSave}
              loading={loading}
              disabled={loading}
            />
          </View>
        </ScrollView>

        <Snackbar
          visible={snackbarVisible}
          onDismiss={() => setSnackbarVisible(false)}
          duration={3000}
        >
          {snackbarMessage}
        </Snackbar>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  form: {
    flex: 1,
  },
  input: {
    marginBottom: 16,
  },
  menuButton: {
    marginBottom: 16,
    justifyContent: 'center',
  },
  menuButtonContent: {
    height: 56,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 12,
  },
  actions: {
    marginTop: 20,
    marginBottom: 20,
  },
});
