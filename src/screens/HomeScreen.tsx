// ============================================
// TELA PRINCIPAL (HOME) - Dashboard de Eventos
// ============================================

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Card, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, BigButton, LoadingState } from '../components';
import { useShows } from '../hooks';
import { formatDate } from '../utils/helpers';
import type { RootStackParamList, Show } from '../types';

type HomeNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const theme = useTheme();
  const { shows, loading, getUpcomingShows, getShowsByMonth } = useShows();

  const [nextShow, setNextShow] = useState<Show | null>(null);
  const [monthStats, setMonthStats] = useState({ count: 0, revenue: 0 });

  useEffect(() => {
    loadDashboardData();
  }, [shows]);

  const loadDashboardData = async () => {
    // Próximo evento (apenas confirmados)
    const upcoming = await getUpcomingShows();
    const confirmedUpcoming = upcoming.filter(s => s.status === 'confirmed');
    setNextShow(confirmedUpcoming[0] || null);

    // Estatísticas do mês
    const now = new Date();
    const monthShows = await getShowsByMonth(now.getFullYear(), now.getMonth() + 1);
    const count = monthShows.filter(s => s.status !== 'cancelled').length;
    const revenue = monthShows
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
          <Text style={[styles.logo, { color: theme.colors.primary }]}>
            🎸 Event Manager
          </Text>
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
          <BigButton
            label="Eventos"
            icon="music"
            onPress={() => navigation.navigate('Shows')}
          />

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
              label="Relatórios"
              icon="chart-bar"
              onPress={() => navigation.navigate('Reports')}
              mode="outlined"
              style={styles.halfButton}
            />
            <BigButton
              label="Config"
              icon="cog"
              onPress={() => navigation.navigate('Settings')}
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
