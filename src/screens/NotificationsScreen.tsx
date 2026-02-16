import React, { useCallback } from 'react';
import { StyleSheet, View, FlatList, TouchableOpacity } from 'react-native';
import { Text, IconButton, useTheme, Divider, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, EmptyState, LoadingState } from '../components';
import { useNotifications } from '../hooks/useNotifications';
import type { RootStackParamList, AppNotification, NotificationType } from '../types';

type Nav = StackNavigationProp<RootStackParamList, 'Notifications'>;

const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  show_invite: 'calendar-plus',
  invite_accepted: 'check-circle',
  invite_declined: 'close-circle',
  show_updated: 'calendar-edit',
  show_cancelled: 'calendar-remove',
  contact_invite: 'account-plus',
  contact_accepted: 'account-check',
};

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  show_invite: '#2196F3',
  invite_accepted: '#4CAF50',
  invite_declined: '#F44336',
  show_updated: '#FF9800',
  show_cancelled: '#F44336',
  contact_invite: '#9C27B0',
  contact_accepted: '#4CAF50',
};

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'Agora';
  if (diffMin < 60) return `${diffMin}min`;
  if (diffHour < 24) return `${diffHour}h`;
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {
    notifications,
    unreadCount,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const handlePress = useCallback(async (notification: AppNotification) => {
    if (!notification.read) {
      await markAsRead(notification.id);
    }

    if (notification.data?.showId) {
      if (notification.type === 'show_invite') {
        navigation.navigate('ShowParticipants', { showId: notification.data.showId });
      } else {
        navigation.navigate('Shows');
      }
    } else if (notification.data?.userId) {
      navigation.navigate('Contacts');
    }
  }, [markAsRead, navigation]);

  const renderNotification = useCallback(({ item }: { item: AppNotification }) => {
    const iconName = NOTIFICATION_ICONS[item.type];
    const iconColor = NOTIFICATION_COLORS[item.type];

    return (
      <TouchableOpacity
        onPress={() => handlePress(item)}
        activeOpacity={0.7}
        style={[
          styles.notificationItem,
          !item.read && { backgroundColor: theme.colors.primaryContainer + '30' },
        ]}
      >
        <View style={styles.notificationRow}>
          <View style={[styles.iconCircle, { backgroundColor: iconColor + '20' }]}>
            <IconButton icon={iconName} size={22} iconColor={iconColor} style={styles.icon} />
          </View>

          <View style={styles.notificationContent}>
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.notificationTitle,
                  { color: theme.colors.onSurface },
                  !item.read && styles.unreadText,
                ]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <Text style={[styles.timeText, { color: theme.colors.onSurfaceVariant }]}>
                {timeAgo(item.createdAt)}
              </Text>
            </View>
            <Text
              style={[styles.notificationBody, { color: theme.colors.onSurfaceVariant }]}
              numberOfLines={2}
            >
              {item.body}
            </Text>
          </View>

          <IconButton
            icon="delete-outline"
            size={18}
            iconColor={theme.colors.onSurfaceVariant}
            onPress={() => deleteNotification(item.id)}
            style={styles.deleteBtn}
          />
        </View>

        {!item.read && (
          <View style={[styles.unreadDot, { backgroundColor: theme.colors.primary }]} />
        )}
      </TouchableOpacity>
    );
  }, [handlePress, deleteNotification, theme]);

  if (loading) {
    return <LoadingState />;
  }

  return (
    <ScreenContainer scroll={false}>
      {notifications.length > 0 && unreadCount > 0 && (
        <View style={styles.headerActions}>
          <Text style={[styles.countText, { color: theme.colors.onSurfaceVariant }]}>
            {unreadCount} {unreadCount === 1 ? 'nova' : 'novas'}
          </Text>
          <Button
            mode="text"
            compact
            onPress={markAllAsRead}
            labelStyle={styles.markAllLabel}
          >
            Marcar todas como lidas
          </Button>
        </View>
      )}

      {notifications.length === 0 ? (
        <EmptyState
          icon="bell-off"
          title="Sem notificações"
          description="Suas notificações aparecerão aqui"
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          ItemSeparatorComponent={() => <Divider />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onRefresh={refresh}
          refreshing={false}
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
  },
  countText: {
    fontSize: 13,
    fontWeight: '500',
  },
  markAllLabel: {
    fontSize: 12,
  },
  list: {
    paddingBottom: 16,
  },
  notificationItem: {
    paddingVertical: 12,
    paddingHorizontal: 4,
    position: 'relative',
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  icon: {
    margin: 0,
  },
  notificationContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  unreadText: {
    fontWeight: '700',
  },
  timeText: {
    fontSize: 11,
  },
  notificationBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  deleteBtn: {
    margin: 0,
    marginLeft: 4,
  },
  unreadDot: {
    position: 'absolute',
    left: 0,
    top: '50%',
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: -2,
  },
});
