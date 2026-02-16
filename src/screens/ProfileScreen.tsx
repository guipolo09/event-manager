import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import {
  Text,
  Avatar,
  TextInput,
  Button,
  Card,
  Divider,
  Snackbar,
  useTheme,
} from 'react-native-paper';
import { ScreenContainer, LoadingState } from '../components';
import { useAuth } from '../hooks/useAuth';
import { useShows } from '../hooks';
import { useContacts } from '../hooks/useContacts';
import { useSharedShows } from '../hooks/useSharedShows';

export const ProfileScreen: React.FC = () => {
  const theme = useTheme();
  const { state: authState, updateProfile, signOut } = useAuth();
  const { shows } = useShows();
  const { contacts } = useContacts();
  const { mySharedShows, sharedWithMe } = useSharedShows();

  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

  useEffect(() => {
    if (authState.user) {
      setDisplayName(authState.user.displayName || '');
    }
  }, [authState.user]);

  const handleSave = async () => {
    if (!displayName.trim()) {
      setSnackbar({ visible: true, message: 'Digite um nome válido' });
      return;
    }

    setSaving(true);
    const result = await updateProfile({ displayName: displayName.trim() });
    setSaving(false);

    if (result.success) {
      setSnackbar({ visible: true, message: 'Perfil atualizado com sucesso!' });
    } else {
      setSnackbar({ visible: true, message: result.message });
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sair da conta',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: signOut,
        },
      ]
    );
  };

  if (!authState.user) {
    return <LoadingState />;
  }

  const user = authState.user;
  const initials = (user.displayName || user.email || '?')
    .split(' ')
    .map(w => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const totalShows = shows.length;
  const totalContacts = contacts.length;
  const totalShared = mySharedShows.length + sharedWithMe.length;

  const hasChanges = displayName.trim() !== (user.displayName || '');

  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Avatar e Info */}
        <View style={styles.avatarSection}>
          <Avatar.Text
            size={80}
            label={initials}
            style={{ backgroundColor: theme.colors.primary }}
          />
          <Text style={[styles.emailText, { color: theme.colors.onSurfaceVariant }]}>
            {user.email}
          </Text>
        </View>

        {/* Formulário */}
        <View style={styles.formSection}>
          <TextInput
            label="Nome de exibição"
            value={displayName}
            onChangeText={setDisplayName}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Email"
            value={user.email}
            mode="outlined"
            disabled
            style={styles.input}
          />

          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={saving || !hasChanges}
            style={styles.saveButton}
          >
            Salvar Alterações
          </Button>
        </View>

        <Divider style={styles.divider} />

        {/* Estatísticas */}
        <Text style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
          Estatísticas
        </Text>

        <View style={styles.statsRow}>
          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {totalShows}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Eventos
              </Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {totalContacts}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Contatos
              </Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {totalShared}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Compartilhados
              </Text>
            </Card.Content>
          </Card>
        </View>

        <Divider style={styles.divider} />

        {/* Informações da conta */}
        <Text style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
          Conta
        </Text>

        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>
              Membro desde
            </Text>
            <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
              {new Date(user.createdAt).toLocaleDateString('pt-BR')}
            </Text>
          </View>
        </View>

        {/* Botão Sair */}
        <Button
          mode="outlined"
          onPress={handleLogout}
          textColor={theme.colors.error}
          style={[styles.logoutButton, { borderColor: theme.colors.error }]}
          icon="logout"
        >
          Sair da Conta
        </Button>

        <View style={styles.bottomPadding} />
      </ScrollView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ visible: false, message: '' })}
        duration={3000}
      >
        {snackbar.message}
      </Snackbar>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emailText: {
    fontSize: 14,
    marginTop: 8,
  },
  formSection: {
    paddingHorizontal: 4,
  },
  input: {
    marginBottom: 12,
  },
  saveButton: {
    marginTop: 8,
  },
  divider: {
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  statCard: {
    flex: 1,
    elevation: 2,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  infoSection: {
    paddingHorizontal: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  logoutButton: {
    marginTop: 24,
    marginHorizontal: 4,
  },
  bottomPadding: {
    height: 24,
  },
});
