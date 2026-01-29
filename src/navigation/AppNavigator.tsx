// ============================================
// NAVEGAÇÃO DO APLICATIVO
// ============================================

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useTheme as usePaperTheme } from 'react-native-paper';
import {
  HomeScreen,
  ServicesScreen,
  CreateServiceScreen,
  ScheduleScreen,
  CreateScheduleScreen,
  SettingsScreen,
  VenuesScreen,
  CreateVenueScreen,
  ArtistsScreen,
  CreateArtistScreen,
  ShowsScreen,
  CreateShowScreen,
  ReportsScreen,
} from '../screens';
import type { RootStackParamList } from '../types';

const Stack = createStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const theme = usePaperTheme();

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

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="Services"
        component={ServicesScreen}
        options={{
          title: 'Serviços',
        }}
      />

      <Stack.Screen
        name="CreateService"
        component={CreateServiceScreen}
        options={({ route }) => ({
          title: route.params?.serviceId ? 'Editar Serviço' : 'Novo Serviço',
        })}
      />

      <Stack.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{
          title: 'Agendamentos',
        }}
      />

      <Stack.Screen
        name="CreateSchedule"
        component={CreateScheduleScreen}
        options={{
          title: 'Novo Agendamento',
        }}
      />

      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Configurações',
        }}
      />

      {/* Novas telas para eventos */}
      <Stack.Screen
        name="Venues"
        component={VenuesScreen}
        options={{
          title: 'Locais',
        }}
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
        options={{
          title: 'Artistas',
        }}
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
        options={{
          title: 'Eventos',
        }}
      />

      <Stack.Screen
        name="CreateShow"
        component={CreateShowScreen}
        options={({ route }) => ({
          title: route.params?.showId ? 'Editar Evento' : 'Novo Evento',
        })}
      />

      <Stack.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          title: 'Relatórios',
        }}
      />
    </Stack.Navigator>
  );
};
