import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useTheme as usePaperTheme, ActivityIndicator } from 'react-native-paper';
import { View, StyleSheet } from 'react-native';
import {
  HomeScreen,
  SettingsScreen,
  VenuesScreen,
  CreateVenueScreen,
  ArtistsScreen,
  CreateArtistScreen,
  ShowsScreen,
  CreateShowScreen,
  SharedShowsScreen,
  CreateSharedShowScreen,
  ReportsScreen,
  LoginScreen,
  RegisterScreen,
  ForgotPasswordScreen,
  ResetPasswordScreen,
  ContactsScreen,
  ShowParticipantsScreen,
  NotificationsScreen,
  ProfileScreen,
  ParticipantShowScreen,
} from '../screens';
import { useAuth } from '../hooks/useAuth';
import type { RootStackParamList } from '../types';

const Stack = createStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const theme = usePaperTheme();
  const { state, passwordRecovery } = useAuth();

  const screenOptions = {
    headerStyle: {
      backgroundColor: theme.colors.primary,
      elevation: 0,
      shadowOpacity: 0,
    },
    headerTintColor: '#FFFFFF',
    headerTitleStyle: {
      fontWeight: '600' as const,
      fontSize: 18,
    },
    headerBackTitleVisible: false,
  };

  if (state.loading || !state.initialized) {
    return (
      <View style={[styles.splash, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  // Tela de redefinição de senha (após clicar no link do email)
  if (state.user && passwordRecovery) {
    return (
      <Stack.Navigator screenOptions={screenOptions}>
        <Stack.Screen
          name="ResetPassword"
          component={ResetPasswordScreen}
          options={{ title: 'Redefinir Senha', headerLeft: () => null }}
        />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {state.user ? (
        <>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Configurações' }}
          />
          <Stack.Screen
            name="Venues"
            component={VenuesScreen}
            options={{ title: 'Locais' }}
          />
          <Stack.Screen
            name="CreateVenue"
            component={CreateVenueScreen}
            options={({ route }) => ({
              title: route.params?.venueId ? 'Editar Local' : 'Novo Local',
            })}
          />
          <Stack.Screen
            name="Artists"
            component={ArtistsScreen}
            options={{ title: 'Artistas' }}
          />
          <Stack.Screen
            name="CreateArtist"
            component={CreateArtistScreen}
            options={({ route }) => ({
              title: route.params?.artistId ? 'Editar Artista' : 'Novo Artista',
            })}
          />
          <Stack.Screen
            name="Shows"
            component={ShowsScreen}
            options={{ title: 'Meus Eventos' }}
          />
          <Stack.Screen
            name="CreateShow"
            component={CreateShowScreen}
            options={({ route }) => ({
              title: route.params?.showId ? 'Editar Evento' : 'Novo Evento',
            })}
          />
          <Stack.Screen
            name="SharedShows"
            component={SharedShowsScreen}
            options={{ title: 'Eventos Compartilhados' }}
          />
          <Stack.Screen
            name="CreateSharedShow"
            component={CreateSharedShowScreen}
            options={({ route }) => ({
              title: route.params?.showId ? 'Editar Evento Compartilhado' : 'Novo Evento Compartilhado',
            })}
          />
          <Stack.Screen
            name="ParticipantShow"
            component={ParticipantShowScreen}
            options={{ title: 'Detalhes do Evento' }}
          />
          <Stack.Screen
            name="Reports"
            component={ReportsScreen}
            options={{ title: 'Relatórios' }}
          />
          <Stack.Screen
            name="Contacts"
            component={ContactsScreen}
            options={{ title: 'Contatos' }}
          />
          <Stack.Screen
            name="ShowParticipants"
            component={ShowParticipantsScreen}
            options={{ title: 'Participantes' }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ title: 'Notificações' }}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: 'Meu Perfil' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Criar Conta' }}
          />
          <Stack.Screen
            name="ForgotPassword"
            component={ForgotPasswordScreen}
            options={{ title: 'Recuperar Senha' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
