import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text, IconButton, Chip, useTheme } from 'react-native-paper';
import type { Show } from '../types';
import { SHOW_STATUS_LABELS, SHOW_STATUS_COLORS } from '../utils/constants';
import { formatDate, formatDuration } from '../utils/helpers';

interface ShowCardProps {
  show: Show;
  onEdit?: (show: Show) => void;
  onDelete?: (show: Show) => void;
  onCancel?: (show: Show) => void;
  onMarkPaid?: (show: Show) => void;
  onMarkCompleted?: (show: Show) => void;
  showDate?: boolean;
}

export const ShowCard: React.FC<ShowCardProps> = ({
  show,
  onEdit,
  onDelete,
  onCancel,
  onMarkPaid,
  onMarkCompleted,
  showDate = true,
}) => {
  const theme = useTheme();

  const statusColor = SHOW_STATUS_COLORS[show.status];
  const isPaid = show.fee.paid;
  const isCompleted = show.status === 'completed';
  const isCancelled = show.status === 'cancelled';

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderLeftColor: statusColor,
          opacity: isCancelled ? 0.6 : 1,
        },
      ]}
    >
      <Card.Content style={styles.content}>
        {/* Header com título e ações */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text
              style={[
                styles.title,
                { color: theme.colors.onSurface },
                isCancelled && styles.strikethrough
              ]}
            >
              🎸 {show.title}
            </Text>
            <Chip
              compact
              style={[styles.statusChip, { backgroundColor: statusColor }]}
              textStyle={styles.chipText}
            >
              {SHOW_STATUS_LABELS[show.status]}
            </Chip>
          </View>

          {!isCancelled && (onEdit || onDelete || onCancel) && (
            <View style={styles.actions}>
              {onEdit && (
                <IconButton
                  icon="pencil"
                  size={20}
                  onPress={() => onEdit(show)}
                  iconColor={theme.colors.primary}
                />
              )}
              {onCancel && (
                <IconButton
                  icon="cancel"
                  size={20}
                  onPress={() => onCancel(show)}
                  iconColor={theme.colors.error}
                />
              )}
              {onDelete && (
                <IconButton
                  icon="delete"
                  size={20}
                  onPress={() => onDelete(show)}
                  iconColor={theme.colors.error}
                />
              )}
            </View>
          )}
        </View>

        {/* Informações do evento */}
        <View style={styles.info}>
          <Text style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
            📍 {show.venueName}
          </Text>

          {showDate && (
            <Text style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
              📅 {formatDate(show.date)} · {show.startTime} - {show.endTime}
            </Text>
          )}

          <Text style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
            🎤 {show.artistName}
          </Text>
        </View>

        {/* Informações financeiras */}
        <View style={styles.footer}>
          <View style={styles.feeContainer}>
            <Text style={[styles.feeAmount, { color: theme.colors.primary }]}>
              R$ {show.fee.amount.toFixed(2)}
            </Text>
            {isPaid ? (
              <Chip
                compact
                icon="check-circle"
                style={[styles.paidChip, { backgroundColor: theme.colors.secondaryContainer }]}
                textStyle={[styles.chipText, { color: theme.colors.onSecondaryContainer }]}
              >
                Pago
              </Chip>
            ) : (
              <Chip
                compact
                icon="alert-circle"
                style={[styles.unpaidChip, { backgroundColor: theme.colors.errorContainer }]}
                textStyle={[styles.chipText, { color: theme.colors.onErrorContainer }]}
              >
                A receber
              </Chip>
            )}
          </View>

          {/* Ações rápidas */}
          {!isCancelled && (
            <View style={styles.quickActions}>
              {!isPaid && onMarkPaid && (
                <IconButton
                  icon="cash"
                  size={20}
                  mode="contained"
                  onPress={() => onMarkPaid(show)}
                  iconColor={theme.colors.primary}
                  style={styles.quickActionButton}
                />
              )}
              {!isCompleted && onMarkCompleted && (
                <IconButton
                  icon="check"
                  size={20}
                  mode="contained"
                  onPress={() => onMarkCompleted(show)}
                  iconColor={theme.colors.primary}
                  style={styles.quickActionButton}
                />
              )}
            </View>
          )}
        </View>

        {show.notes && (
          <Text style={[styles.notes, { color: theme.colors.onSurfaceVariant }]}>
            💬 {show.notes}
          </Text>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderLeftWidth: 4,
    elevation: 2,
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
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  statusChip: {
    height: 24,
  },
  chipText: {
    fontSize: 12,
    color: '#FFFFFF',
    lineHeight: 10,
    textAlignVertical: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    marginBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  feeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feeAmount: {
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  paidChip: {
    height: 30,
  },
  unpaidChip: {
    height: 30,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 4,
  },
  quickActionButton: {
    margin: 0,
  },
  notes: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
});
