// ============================================
// TELA DE CADASTRO/EDIÇÃO DE ARTISTA
// ============================================

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { TextInput, Text, Snackbar, useTheme } from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, BigButton } from '../components';
import { useArtists } from '../hooks';
import { EVENT_MESSAGES } from '../utils/constants';
import type { RootStackParamList } from '../types';

type CreateArtistNavigationProp = StackNavigationProp<RootStackParamList, 'CreateArtist'>;
type CreateArtistRouteProp = RouteProp<RootStackParamList, 'CreateArtist'>;

export const CreateArtistScreen: React.FC = () => {
  const navigation = useNavigation<CreateArtistNavigationProp>();
  const route = useRoute<CreateArtistRouteProp>();
  const { artists, createArtist, updateArtist } = useArtists();
  const theme = useTheme();

  const editingArtistId = route.params?.artistId;
  const isEditing = !!editingArtistId;

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  useEffect(() => {
    if (editingArtistId) {
      const artist = artists.find(a => a.id === editingArtistId);
      if (artist) {
        setName(artist.name);
        setRole(artist.role || '');
        setContactPhone(artist.contact?.phone || '');
        setContactEmail(artist.contact?.email || '');
      }
    }
  }, [editingArtistId, artists]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const validate = (): boolean => {
    if (!name.trim()) {
      showSnackbar(EVENT_MESSAGES.ARTIST_NAME_REQUIRED);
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
        result = await updateArtist(editingArtistId, {
          name: name.trim(),
          role: role.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
        });
      } else {
        result = await createArtist({
          name: name.trim(),
          role: role.trim() || undefined,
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

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.onBackground }]}>
              {isEditing ? 'Editar Artista' : 'Novo Artista'}
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              Preencha os dados do artista ou banda
            </Text>
          </View>

          <View style={styles.form}>
            <TextInput
              label="Nome do artista/banda"
              value={name}
              onChangeText={setName}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: Banda XYZ ou João Silva"
              autoCapitalize="words"
              maxLength={100}
            />

            <TextInput
              label="Função/Role (opcional)"
              value={role}
              onChangeText={setRole}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              placeholder="Ex: Baterista, Vocalista, Guitarrista"
              autoCapitalize="words"
              maxLength={50}
            />

            <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
              Contato (opcional)
            </Text>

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
