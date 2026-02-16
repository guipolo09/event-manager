import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text, IconButton, Chip, useTheme } from 'react-native-paper';
import type { Show } from '../types';
import { SHOW_STATUS_LABELS, SHOW_STATUS_COLORS } from '../utils/constants';
import { formatDate, formatDuration } from '../utils/helpers';
import { isShowOwner, isShowParticipant } from '../utils/permissions';

interface ShowCardProps {
  show: Show;
  currentUserId?: string;
  onEdit?: (show: Show) => void;
  onDelete?: (show: Show) => void;
  onCancel?: (show: Show) => void;
  onMarkPaid?: (show: Show) => void;
  onMarkCompleted?: (show: Show) => void;
  onViewParticipants?: (show: Show) => void;
  showDate?: boolean;
}

export const ShowCard: React.FC<ShowCardProps> = ({
  show,
  currentUserId,
  onEdit,
  onDelete,
  onCancel,
  onMarkPaid,
  onMarkCompleted,
  onViewParticipants,
  showDate = true,
}) => {
  const theme = useTheme();

  const statusColor = SHOW_STATUS_COLORS[show.status];
  const isCompleted = show.status === 'completed';
  const isCancelled = show.status === 'cancelled';

  const isOwner = isShowOwner(show, currentUserId);
  const isParticipant = isShowParticipant(show, currentUserId);

  // Determinar o cache a exibir dependendo do papel
  const getDisplayFee = (): number => {
    if (isParticipant && currentUserId) {
      const pFee = show.participantFees?.find(pf => pf.participantId === currentUserId);
      if (pFee) return pFee.fee;
      const participant = show.participants?.find(p => p.userId === currentUserId);
      if (participant?.feeAmount !== undefined) return participant.feeAmount;
      return 0;
    }
    return show.fee.amount;
  };

  const getDisplayFeePaid = (): boolean => {
    if (isParticipant && currentUserId) {
      const pFee = show.participantFees?.find(pf => pf.participantId === currentUserId);
      if (pFee) return pFee.paid;
      const participant = show.participants?.find(p => p.userId === currentUserId);
      if (participant?.feePaid !== undefined) return participant.feePaid;
      return false;
    }
    return show.fee.paid;
  };

  const displayFee = getDisplayFee();
  const isPaid = getDisplayFeePaid();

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
        {/* Header com titulo e acoes */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text
              style={[
                styles.title,
                { color: theme.colors.onSurface },
                isCancelled && styles.strikethrough
              ]}
            >
              {show.title}
            </Text>
            <Chip
              compact
              style={[styles.statusChip, { backgroundColor: statusColor }]}
              textStyle={styles.chipText}
            >
              {SHOW_STATUS_LABELS[show.status]}
            </Chip>
          </View>

          {((!isCancelled && (onEdit || onCancel)) || onDelete) && (
            <View style={styles.actions}>
              {!isCancelled && onEdit && (
                <IconButton
                  icon="pencil"
                  size={20}
                  onPress={() => onEdit(show)}
                  iconColor={theme.colors.primary}
                />
              )}
              {!isCancelled && onCancel && (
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

        {/* Informacoes do evento */}
        <View style={styles.info}>
          <Text style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
            {show.venueName}
          </Text>

          {showDate && (
            <Text style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
              {formatDate(show.date)} - {show.startTime} - {show.endTime}
            </Text>
          )}

          <Text style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
            {show.artistName}
          </Text>
        </View>

        {/* Informacoes financeiras */}
        <View style={styles.footer}>
          <View style={styles.feeContainer}>
            {show.isShared && isOwner && (
              <Text style={[styles.feeTotalLabel, { color: theme.colors.onSurfaceVariant }]}>
                R$ {show.fee.amount.toFixed(2)} (total){'\n'}
              </Text>
            )}
            <Text style={[styles.feeAmount, { color: theme.colors.primary }]}>
              {isParticipant ? 'Meu cache: ' : ''}R$ {displayFee.toFixed(2)}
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

          {/* Acoes rapidas */}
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

        {/* Badge de compartilhamento com diferenciacao owner/participante */}
        {show.isShared && (
          <View style={styles.sharedBadge}>
            {isOwner ? (
              <>
                <Chip
                  compact
                  icon="crown"
                  onPress={onViewParticipants ? () => onViewParticipants(show) : undefined}
                  style={[styles.sharedChip, { backgroundColor: theme.colors.primaryContainer }]}
                  textStyle={{ color: theme.colors.onPrimaryContainer, fontSize: 11 }}
                >
                  Meu Evento
                </Chip>
                {show.participants && show.participants.length > 0 && (
                  <Chip
                    compact
                    icon="account-multiple"
                    style={[styles.participantCountChip, { backgroundColor: theme.colors.surfaceVariant }]}
                    textStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 11 }}
                  >
                    {show.participants.length} part.
                  </Chip>
                )}
              </>
            ) : (
              <Chip
                compact
                icon="account-group"
                onPress={onViewParticipants ? () => onViewParticipants(show) : undefined}
                style={[styles.sharedChip, { backgroundColor: theme.colors.secondaryContainer }]}
                textStyle={{ color: theme.colors.onSecondaryContainer, fontSize: 11 }}
              >
                Compartilhado{show.ownerName ? ` - Org: ${show.ownerName}` : ''}
              </Chip>
            )}
          </View>
        )}

        {show.notes && (
          <Text style={[styles.notes, { color: theme.colors.onSurfaceVariant }]}>
            {show.notes}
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
    flexWrap: 'wrap',
    flex: 1,
  },
  feeTotalLabel: {
    fontSize: 12,
    width: '100%',
    marginBottom: 2,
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
  sharedBadge: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  sharedChip: {
    height: 28,
  },
  participantCountChip: {
    height: 28,
  },
  notes: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
});
