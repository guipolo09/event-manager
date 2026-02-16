// ============================================
// TELA PRINCIPAL (HOME) - Dashboard de Eventos
// ============================================

import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text, Card, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, BigButton, LoadingState, NotificationBadge } from '../components';
import { useShows, useSharedShows, useAuth } from '../hooks';
import { syncService } from '../services';
import { loadData, saveData } from '../storage/asyncStorage';
import { formatDate } from '../utils/helpers';
import type { RootStackParamList, Show } from '../types';

type HomeNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

const MIGRATION_KEY = '@nails/migration_done';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const theme = useTheme();
  const { shows, loading, getUpcomingShows, getShowsByMonth } = useShows();
  const { sharedWithMe } = useSharedShows();
  const { state: authState } = useAuth();
  const migrationChecked = useRef(false);

  const [nextShow, setNextShow] = useState<Show | null>(null);
  const [monthStats, setMonthStats] = useState({ count: 0, revenue: 0 });

  // Migration check on first login
  useEffect(() => {
    if (migrationChecked.current || !authState.user || loading) return;
    migrationChecked.current = true;

    (async () => {
      const done = await loadData<boolean>(MIGRATION_KEY);
      if (done) return;

      // Check if there are local shows that could be migrated
      if (shows.length > 0) {
        const unsynced = shows.filter(s => !s.syncStatus || s.syncStatus === 'pending');
        if (unsynced.length > 0) {
          Alert.alert(
            'Dados locais encontrados',
            `Encontramos ${unsynced.length} evento(s) local(is). Deseja sincronizar com a nuvem?`,
            [
              {
                text: 'Agora não',
                style: 'cancel',
                onPress: () => saveData(MIGRATION_KEY, true),
              },
              {
                text: 'Sincronizar',
                onPress: async () => {
                  const result = await syncService.migrateLocalData(authState.user!.id);
                  if (result.success) {
                    Alert.alert('Sucesso', result.message);
                  } else {
                    Alert.alert('Erro', result.message);
                  }
                  await saveData(MIGRATION_KEY, true);
                },
              },
            ]
          );
        } else {
          await saveData(MIGRATION_KEY, true);
        }
      }
    })();
  }, [authState.user, loading, shows]);

  useEffect(() => {
    loadDashboardData();
  }, [shows, sharedWithMe]);

  const loadDashboardData = async () => {
    const today = new Date().toISOString().split('T')[0];

    // Próximo evento (locais + compartilhados, apenas confirmados)
    const upcoming = await getUpcomingShows();
    const sharedUpcoming = sharedWithMe.filter(
      s => s.date >= today && s.status === 'confirmed'
    );
    const upcomingIds = new Set(upcoming.map(s => s.id));
    const allUpcoming = [...upcoming, ...sharedUpcoming.filter(s => !upcomingIds.has(s.id))]
      .filter(s => s.status === 'confirmed')
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
    setNextShow(allUpcoming[0] || null);

    // Estatísticas do mês (locais + compartilhados)
    const now = new Date();
    const monthShows = await getShowsByMonth(now.getFullYear(), now.getMonth() + 1);
    const monthStr = (now.getMonth() + 1).toString().padStart(2, '0');
    const prefix = `${now.getFullYear()}-${monthStr}`;
    const sharedMonth = sharedWithMe.filter(s => s.date.startsWith(prefix));
    const localIds = new Set(monthShows.map(s => s.id));
    const allMonth = [...monthShows, ...sharedMonth.filter(s => !localIds.has(s.id))];

    const count = allMonth.filter(s => s.status !== 'cancelled').length;
    const revenue = allMonth
      .filter(s => s.status !== 'cancelled')
      .reduce((sum, s) => sum + s.fee.amount, 0);

    setMonthStats({ count, revenue });
  };

  if (loading) {
    return <LoadingState />;
  }

  return (
    <ScreenContainer scroll={false}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={[styles.logo, { color: theme.colors.primary }]}>
              🎸 Event Manager
            </Text>
            <NotificationBadge onPress={() => navigation.navigate('Notifications')} />
          </View>
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            Gerencie seus shows e apresentações
          </Text>
        </View>

        {/* Card do Próximo Evento */}
        {nextShow && (
          <TouchableOpacity
            style={[styles.nextShowCard, { backgroundColor: theme.colors.primaryContainer }]}
            onPress={() => navigation.navigate('Shows')}
            activeOpacity={0.7}
          >
            <View style={styles.nextShowContent}>
              <Text style={[styles.nextShowLabel, { color: theme.colors.onPrimaryContainer }]}>
                📅 Próximo Evento
              </Text>
              <Text style={[styles.nextShowTitle, { color: theme.colors.onPrimaryContainer }]}>
                {nextShow.title}
              </Text>
              <Text style={[styles.nextShowInfo, { color: theme.colors.onPrimaryContainer }]}>
                {formatDate(nextShow.date)} · {nextShow.startTime}
              </Text>
              <Text style={[styles.nextShowVenue, { color: theme.colors.onPrimaryContainer }]}>
                📍 {nextShow.venueName}
              </Text>
              <Text style={[styles.nextShowFee, { color: theme.colors.onPrimaryContainer }]}>
                💰 R$ {nextShow.fee.amount.toFixed(2)}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Estatísticas do Mês */}
        <View style={styles.statsRow}>
          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={[styles.statContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {monthStats.count}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Eventos
              </Text>
              <Text style={[styles.statSublabel, { color: theme.colors.onSurfaceVariant }]}>
                Este mês
              </Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={[styles.statContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                R$ {monthStats.revenue.toFixed(0)}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Receita
              </Text>
              <Text style={[styles.statSublabel, { color: theme.colors.onSurfaceVariant }]}>
                Este mês
              </Text>
            </Card.Content>
          </Card>
        </View>

        {/* Ações Rápidas */}
        <View style={styles.content}>
          <View style={styles.row}>
            <BigButton
              label="Eventos"
              icon="music"
              onPress={() => navigation.navigate('Shows')}
              style={styles.halfButton}
            />
            <BigButton
              label="Compartilhados"
              icon="account-group"
              onPress={() => navigation.navigate('SharedShows')}
              style={styles.halfButton}
            />
          </View>

          <View style={styles.row}>
            <BigButton
              label="Locais"
              icon="map-marker"
              onPress={() => navigation.navigate('Venues')}
              mode="outlined"
              style={styles.halfButton}
            />
            <BigButton
              label="Artistas"
              icon="account-music"
              onPress={() => navigation.navigate('Artists')}
              mode="outlined"
              style={styles.halfButton}
            />
          </View>

          <View style={styles.row}>
            <BigButton
              label="Contatos"
              icon="account-group"
              onPress={() => navigation.navigate('Contacts')}
              mode="outlined"
              style={styles.halfButton}
            />
            <BigButton
              label="Relatórios"
              icon="chart-bar"
              onPress={() => navigation.navigate('Reports')}
              mode="outlined"
              style={styles.halfButton}
            />
          </View>

          <View style={styles.row}>
            <BigButton
              label="Config"
              icon="cog"
              onPress={() => navigation.navigate('Settings')}
              mode="outlined"
              style={styles.halfButton}
            />
            <BigButton
              label="Perfil"
              icon="account"
              onPress={() => navigation.navigate('Profile')}
              mode="outlined"
              style={styles.halfButton}
            />
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.onSurfaceVariant }]}>
            Toque em uma opção para começar
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  nextShowCard: {
    marginBottom: 16,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  nextShowContent: {
    padding: 16,
  },
  nextShowLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  nextShowTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  nextShowInfo: {
    fontSize: 16,
    marginBottom: 4,
  },
  nextShowVenue: {
    fontSize: 14,
    marginBottom: 4,
  },
  nextShowFee: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    elevation: 2,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  statSublabel: {
    fontSize: 11,
  },
  content: {
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfButton: {
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 12,
  },
});
