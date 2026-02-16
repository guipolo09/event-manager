import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { Text, Card, SegmentedButtons, useTheme, Chip } from 'react-native-paper';
import { ScreenContainer, LoadingState } from '../components';
import { useShows, useVenues, useArtists, useSharedShows } from '../hooks';
import type { Show } from '../types';
import dayjs from 'dayjs';

export const ReportsScreen: React.FC = () => {
  const theme = useTheme();
  const { shows, loading, getShowsByMonth } = useShows();
  const { sharedWithMe } = useSharedShows();
  const { venues } = useVenues();
  const { artists } = useArtists();

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthShows, setMonthShows] = useState<Show[]>([]);

  useEffect(() => {
    loadMonthData();
  }, [selectedMonth, selectedYear, shows, sharedWithMe]);

  const loadMonthData = async () => {
    const local = await getShowsByMonth(selectedYear, selectedMonth);
    const monthStr = selectedMonth.toString().padStart(2, '0');
    const prefix = `${selectedYear}-${monthStr}`;
    const sharedMonth = sharedWithMe.filter(s => s.date.startsWith(prefix));
    const localIds = new Set(local.map(s => s.id));
    const merged = [...local, ...sharedMonth.filter(s => !localIds.has(s.id))];
    setMonthShows(merged);
  };

  const calculateStats = () => {
    const activeShows = monthShows.filter(s => s.status !== 'cancelled');
    const completedShows = monthShows.filter(s => s.status === 'completed');
    const paidShows = monthShows.filter(s => s.fee.paid && s.status !== 'cancelled');
    const unpaidShows = monthShows.filter(s => !s.fee.paid && s.status !== 'cancelled');
    const cancelledShows = monthShows.filter(s => s.status === 'cancelled');

    const totalRevenue = activeShows.reduce((sum, s) => sum + s.fee.amount, 0);
    const paidRevenue = paidShows.reduce((sum, s) => sum + s.fee.amount, 0);
    const unpaidRevenue = unpaidShows.reduce((sum, s) => sum + s.fee.amount, 0);
    const cancelledRevenue = cancelledShows.reduce((sum, s) => sum + s.fee.amount, 0);
    const totalHours = activeShows.reduce((sum, s) => sum + s.durationMinutes, 0) / 60;

    return {
      totalShows: activeShows.length,
      completedShows: completedShows.length,
      paidShows: paidShows.length,
      unpaidShows: unpaidShows.length,
      cancelledShows: cancelledShows.length,
      totalRevenue,
      paidRevenue,
      unpaidRevenue,
      cancelledRevenue,
      totalHours,
    };
  };

  const getTopVenues = () => {
    const venueCounts: Record<string, { name: string; count: number }> = {};

    monthShows
      .filter(s => s.status !== 'cancelled')
      .forEach(show => {
        if (!venueCounts[show.venueId]) {
          venueCounts[show.venueId] = { name: show.venueName, count: 0 };
        }
        venueCounts[show.venueId].count++;
      });

    return Object.values(venueCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const getTopArtists = () => {
    const artistCounts: Record<string, { name: string; count: number }> = {};

    monthShows
      .filter(s => s.status !== 'cancelled')
      .forEach(show => {
        if (!artistCounts[show.artistId]) {
          artistCounts[show.artistId] = { name: show.artistName, count: 0 };
        }
        artistCounts[show.artistId].count++;
      });

    return Object.values(artistCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const changeMonth = (delta: number) => {
    let newMonth = selectedMonth + delta;
    let newYear = selectedYear;

    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }

    setSelectedMonth(newMonth);
    setSelectedYear(newYear);
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  if (loading) {
    return <LoadingState />;
  }

  const stats = calculateStats();
  const topVenues = getTopVenues();
  const topArtists = getTopArtists();
  const unpaidShowsList = monthShows.filter(s => !s.fee.paid && s.status !== 'cancelled');
  const cancelledShowsList = monthShows.filter(s => s.status === 'cancelled');

  // Coletar todos os custos do mes com informacoes do evento
  // Prioriza showCosts (novo sistema) sobre costs (legado)
  const monthlyCosts: Array<{ name: string; amount: number; date: string; eventTitle: string; scope?: string; category?: string }> = [];
  monthShows
    .filter(s => s.status !== 'cancelled')
    .forEach(show => {
      if (show.showCosts && show.showCosts.length > 0) {
        // Novo sistema: apenas custos do owner (event_shared + owner_private)
        show.showCosts
          .filter(c => c.scope === 'event_shared' || c.scope === 'owner_private')
          .forEach(cost => {
            monthlyCosts.push({
              name: cost.name,
              amount: cost.amount,
              date: show.date,
              eventTitle: show.title,
              scope: cost.scope,
              category: cost.category,
            });
          });
      } else if (show.costs && show.costs.length > 0) {
        // Legado
        show.costs.forEach(cost => {
          monthlyCosts.push({
            name: cost.name,
            amount: cost.amount,
            date: show.date,
            eventTitle: show.title,
          });
        });
      }
    });

  const totalCosts = monthlyCosts.reduce((sum, cost) => sum + cost.amount, 0);

  // Agrupar custos por categoria (quando disponivel)
  const costsByCategory: Record<string, { label: string; total: number; count: number }> = {};
  monthlyCosts.forEach(cost => {
    const key = cost.category || cost.name;
    if (!costsByCategory[key]) {
      costsByCategory[key] = { label: key, total: 0, count: 0 };
    }
    costsByCategory[key].total += cost.amount;
    costsByCategory[key].count++;
  });
  const categoryList = Object.values(costsByCategory).sort((a, b) => b.total - a.total);

  // Custo medio por evento
  const avgCostPerEvent = stats.totalShows > 0 ? totalCosts / stats.totalShows : 0;
  // Margem de lucro media
  const avgProfitMargin = stats.totalShows > 0
    ? ((stats.totalRevenue - totalCosts) / stats.totalShows)
    : 0;

  return (
    <ScreenContainer scroll={false}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.onBackground }]}>
            Relatório Mensal
          </Text>
        </View>

        {/* Seletor de mês */}
        <View style={styles.monthSelector}>
          <Text
            style={[styles.monthArrow, { color: theme.colors.primary }]}
            onPress={() => changeMonth(-1)}
          >
            ◀
          </Text>
          <Text style={[styles.monthLabel, { color: theme.colors.onSurface }]}>
            {monthNames[selectedMonth - 1]} {selectedYear}
          </Text>
          <Text
            style={[styles.monthArrow, { color: theme.colors.primary }]}
            onPress={() => changeMonth(1)}
          >
            ▶
          </Text>
        </View>

        {/* Estatísticas gerais */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text style={[styles.cardTitle, { color: theme.colors.primary }]}>
              📊 Resumo Geral
            </Text>

            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                  {stats.totalShows}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Total de Eventos
                </Text>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                  {stats.completedShows}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Realizados
                </Text>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                  {stats.totalHours.toFixed(1)}h
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Horas Tocadas
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Receita */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text style={[styles.cardTitle, { color: theme.colors.primary }]}>
              💰 Receita
            </Text>

            <View style={styles.revenueRow}>
              <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                Total:
              </Text>
              <Text style={[styles.revenueValue, { color: theme.colors.primary }]}>
                R$ {stats.totalRevenue.toFixed(2)}
              </Text>
            </View>

            <View style={styles.revenueRow}>
              <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                Pago ({stats.paidShows} eventos):
              </Text>
              <Text style={[styles.revenueValue, { color: '#4CAF50' }]}>
                R$ {stats.paidRevenue.toFixed(2)}
              </Text>
            </View>

            <View style={styles.revenueRow}>
              <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                A receber ({stats.unpaidShows} eventos):
              </Text>
              <Text style={[styles.revenueValue, { color: '#FF9800' }]}>
                R$ {stats.unpaidRevenue.toFixed(2)}
              </Text>
            </View>

            <View style={styles.revenueDivider} />

            <View style={styles.revenueRow}>
              <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                Custos do mês:
              </Text>
              <Text style={[styles.revenueValue, { color: '#F44336' }]}>
                - R$ {totalCosts.toFixed(2)}
              </Text>
            </View>

            <View style={[styles.netProfitRow, { borderTopColor: theme.colors.outline }]}>
              <Text style={[styles.netProfitLabel, { color: theme.colors.onSurface }]}>
                Lucro Líquido:
              </Text>
              <Text style={[
                styles.netProfitValue,
                { color: (stats.totalRevenue - totalCosts) >= 0 ? '#4CAF50' : '#F44336' }
              ]}>
                R$ {(stats.totalRevenue - totalCosts).toFixed(2)}
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Top Locais */}
        {topVenues.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text style={[styles.cardTitle, { color: theme.colors.primary }]}>
                📍 Locais Mais Frequentes
              </Text>

              {topVenues.map((venue, index) => (
                <View key={index} style={styles.topItem}>
                  <Text style={[styles.topItemName, { color: theme.colors.onSurface }]}>
                    {index + 1}. {venue.name}
                  </Text>
                  <Chip compact style={styles.topItemChip}>
                    {venue.count} {venue.count === 1 ? 'evento' : 'eventos'}
                  </Chip>
                </View>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Top Artistas */}
        {topArtists.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text style={[styles.cardTitle, { color: theme.colors.primary }]}>
                🎤 Artistas Mais Frequentes
              </Text>

              {topArtists.map((artist, index) => (
                <View key={index} style={styles.topItem}>
                  <Text style={[styles.topItemName, { color: theme.colors.onSurface }]}>
                    {index + 1}. {artist.name}
                  </Text>
                  <Chip compact style={styles.topItemChip}>
                    {artist.count} {artist.count === 1 ? 'evento' : 'eventos'}
                  </Chip>
                </View>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* A receber */}
        {unpaidShowsList.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.errorContainer }]}>
            <Card.Content>
              <Text style={[styles.cardTitle, { color: theme.colors.onErrorContainer }]}>
                💸 A Receber
              </Text>

              {unpaidShowsList.map((show, index) => (
                <View key={index} style={styles.unpaidItem}>
                  <Text style={[styles.unpaidShowName, { color: theme.colors.onErrorContainer }]}>
                    {show.title}
                  </Text>
                  <Text style={[styles.unpaidShowValue, { color: theme.colors.onErrorContainer }]}>
                    R$ {show.fee.amount.toFixed(2)}
                  </Text>
                </View>
              ))}

              <View style={[styles.unpaidTotal, { borderTopColor: theme.colors.onErrorContainer }]}>
                <Text style={[styles.unpaidTotalLabel, { color: theme.colors.onErrorContainer }]}>
                  Total:
                </Text>
                <Text style={[styles.unpaidTotalValue, { color: theme.colors.onErrorContainer }]}>
                  R$ {stats.unpaidRevenue.toFixed(2)}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Eventos cancelados */}
        {cancelledShowsList.length > 0 && (
          <Card style={[styles.card, { backgroundColor: '#BDBDBD' }]}>
            <Card.Content>
              <Text style={[styles.cardTitle, { color: '#212121' }]}>
                ❌ Eventos Não Realizados
              </Text>

              {cancelledShowsList.map((show, index) => (
                <View key={index} style={styles.cancelledItem}>
                  <View style={styles.cancelledItemHeader}>
                    <Text style={[styles.cancelledShowTitle, { color: '#212121' }]}>
                      {show.title}
                    </Text>
                    <Text style={[styles.cancelledShowValue, { color: '#212121' }]}>
                      R$ {show.fee.amount.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={[styles.cancelledShowDetails, { color: '#424242' }]}>
                    🎤 {show.artistName} • 📍 {show.venueName}
                  </Text>
                </View>
              ))}

              <View style={[styles.cancelledTotal, { borderTopColor: '#212121' }]}>
                <Text style={[styles.cancelledTotalLabel, { color: '#212121' }]}>
                  Total não recebido:
                </Text>
                <Text style={[styles.cancelledTotalValue, { color: '#212121' }]}>
                  R$ {stats.cancelledRevenue.toFixed(2)}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Custos extras */}
        {monthlyCosts.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.tertiaryContainer }]}>
            <Card.Content>
              <Text style={[styles.cardTitle, { color: theme.colors.onTertiaryContainer }]}>
                💸 Custos Extras do Mês
              </Text>

              {monthlyCosts.map((cost, index) => (
                <View key={index} style={styles.costItem}>
                  <View style={styles.costItemHeader}>
                    <Text style={[styles.costItemName, { color: theme.colors.onTertiaryContainer }]}>
                      {cost.name}
                    </Text>
                    <Text style={[styles.costItemValue, { color: theme.colors.onTertiaryContainer }]}>
                      R$ {cost.amount.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={[styles.costItemDetails, { color: theme.colors.onTertiaryContainer }]}>
                    📅 {dayjs(cost.date).format('DD/MM/YYYY')} • {cost.eventTitle}
                  </Text>
                </View>
              ))}

              <View style={[styles.costsTotal, { borderTopColor: theme.colors.onTertiaryContainer }]}>
                <Text style={[styles.costsTotalLabel, { color: theme.colors.onTertiaryContainer }]}>
                  Total em custos:
                </Text>
                <Text style={[styles.costsTotalValue, { color: theme.colors.onTertiaryContainer }]}>
                  R$ {totalCosts.toFixed(2)}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Resumo por categoria de custo */}
        {categoryList.length > 0 && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text style={[styles.cardTitle, { color: theme.colors.primary }]}>
                Custos por Categoria
              </Text>

              {categoryList.map((cat, index) => (
                <View key={index} style={styles.revenueRow}>
                  <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                    {cat.label} ({cat.count}x):
                  </Text>
                  <Text style={[styles.revenueValue, { color: '#F44336' }]}>
                    R$ {cat.total.toFixed(2)}
                  </Text>
                </View>
              ))}

              <View style={styles.revenueDivider} />

              <View style={styles.revenueRow}>
                <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Custo medio por evento:
                </Text>
                <Text style={[styles.revenueValue, { color: theme.colors.onSurface }]}>
                  R$ {avgCostPerEvent.toFixed(2)}
                </Text>
              </View>

              <View style={styles.revenueRow}>
                <Text style={[styles.revenueLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Lucro medio por evento:
                </Text>
                <Text style={[
                  styles.revenueValue,
                  { color: avgProfitMargin >= 0 ? '#4CAF50' : '#F44336' }
                ]}>
                  R$ {avgProfitMargin.toFixed(2)}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}

        {stats.totalShows === 0 && (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              Nenhum evento neste mês
            </Text>
          </View>
        )}

        <View style={styles.footer} />
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  monthArrow: {
    fontSize: 24,
    fontWeight: '700',
    padding: 8,
  },
  monthLabel: {
    fontSize: 18,
    fontWeight: '600',
  },
  card: {
    marginBottom: 12,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  revenueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  revenueLabel: {
    fontSize: 14,
  },
  revenueValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  revenueDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 12,
  },
  netProfitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  netProfitLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  netProfitValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  topItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  topItemName: {
    fontSize: 14,
    flex: 1,
  },
  topItemChip: {
    marginLeft: 8,
  },
  unpaidItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  unpaidShowName: {
    fontSize: 14,
    flex: 1,
  },
  unpaidShowValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  unpaidTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  unpaidTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  unpaidTotalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  cancelledItem: {
    marginBottom: 12,
  },
  cancelledItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cancelledShowTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  cancelledShowValue: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  cancelledShowDetails: {
    fontSize: 12,
  },
  cancelledTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  cancelledTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  cancelledTotalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  costItem: {
    marginBottom: 12,
  },
  costItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  costItemName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  costItemValue: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  costItemDetails: {
    fontSize: 12,
  },
  costsTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  costsTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  costsTotalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
  },
  footer: {
    height: 20,
  },
});
