// ============================================
// TELA DE CONFIGURAÇÕES
// Permite configurar tema e datas indisponíveis
// ============================================

import React, { useState } from 'react';
import { StyleSheet, View, ScrollView, Alert, Platform } from 'react-native';
import {
  Text,
  List,
  Switch,
  Divider,
  Button,
  Portal,
  Dialog,
  Chip,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ScreenContainer, LoadingState } from '../components';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColor, RootStackParamList } from '../types';
import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import { THEME_COLORS } from '../utils/constants';

type SettingsNav = StackNavigationProp<RootStackParamList, 'Settings'>;

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<SettingsNav>();
  const { settings, loading, addUnavailableDate, removeUnavailableDate } = useSettings();
  const { themeMode, themeColor, toggleTheme, setThemeColor } = useTheme();
  const { signOut } = useAuth();

  // Estados locais para diálogos
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  if (loading || !settings) {
    return <LoadingState />;
  }

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (date && event.type !== 'dismissed') {
      setSelectedDate(date);

      // No Android, adiciona a data automaticamente
      if (Platform.OS === 'android') {
        addDate(date);
      }
    }
  };

  const addDate = async (date: Date) => {
    const dateString = dayjs(date).format('YYYY-MM-DD');
    const result = await addUnavailableDate(dateString);
    if (result.success) {
      Alert.alert('Sucesso', 'Data indisponível adicionada!');
    } else {
      Alert.alert('Erro', 'Erro ao adicionar data indisponível');
    }
  };

  const handleConfirmDate = () => {
    setShowDatePicker(false);
    addDate(selectedDate);
  };

  const handleRemoveDate = (date: string) => {
    Alert.alert(
      'Confirmar',
      'Deseja remover esta data indisponível?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            const result = await removeUnavailableDate(date);
            if (result.success) {
              Alert.alert('Sucesso', 'Data indisponível removida!');
            }
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text variant="headlineSmall" style={styles.sectionTitle}>
          Configurações do Sistema
        </Text>

        {/* Tema */}
        <List.Section>
          <List.Subheader>Aparência</List.Subheader>
          <List.Item
            title="Modo Escuro"
            description={themeMode === 'dark' ? 'Ativado' : 'Desativado'}
            left={props => <List.Icon {...props} icon="theme-light-dark" />}
            right={() => (
              <Switch
                value={themeMode === 'dark'}
                onValueChange={toggleTheme}
              />
            )}
          />

          <List.Item
            title="Cor do Tema"
            description={THEME_COLORS[themeColor].name}
            left={props => <List.Icon {...props} icon="palette" />}
          />

          <View style={styles.colorPicker}>
            {(Object.keys(THEME_COLORS) as ThemeColor[]).map((color) => (
              <Button
                key={color}
                mode={themeColor === color ? 'contained' : 'outlined'}
                onPress={() => setThemeColor(color)}
                style={[
                  styles.colorButton,
                  {
                    backgroundColor: themeColor === color ? THEME_COLORS[color].primary : 'transparent',
                    borderColor: THEME_COLORS[color].primary,
                  }
                ]}
                labelStyle={{ color: themeColor === color ? '#FFFFFF' : THEME_COLORS[color].primary }}
              >
                {THEME_COLORS[color].name}
              </Button>
            ))}
          </View>
        </List.Section>

        <Divider />

        {/* Datas Indisponíveis */}
        <List.Section>
          <List.Subheader>Feriados e Dias de Folga</List.Subheader>
          <View style={styles.datesContainer}>
            {settings.unavailableDates.length === 0 ? (
              <Text style={styles.emptyText}>Nenhum feriado cadastrado</Text>
            ) : (
              <View style={styles.chipsContainer}>
                {settings.unavailableDates.map((date) => (
                  <Chip
                    key={date}
                    mode="outlined"
                    onClose={() => handleRemoveDate(date)}
                    style={styles.chip}
                  >
                    {dayjs(date).format('DD/MM/YYYY')}
                  </Chip>
                ))}
              </View>
            )}
            <Button
              mode="contained"
              icon="calendar-plus"
              onPress={() => setShowDatePicker(true)}
              style={styles.addButton}
            >
              Adicionar Feriado
            </Button>
          </View>
        </List.Section>

        <Divider />

        {/* Conta */}
        <List.Section>
          <List.Subheader>Conta</List.Subheader>
          <List.Item
            title="Meu Perfil"
            description="Editar nome e ver estatísticas"
            left={props => <List.Icon {...props} icon="account" />}
            onPress={() => navigation.navigate('Profile')}
            right={props => <List.Icon {...props} icon="chevron-right" />}
          />
          <List.Item
            title="Notificações"
            description="Ver notificações do app"
            left={props => <List.Icon {...props} icon="bell" />}
            onPress={() => navigation.navigate('Notifications')}
            right={props => <List.Icon {...props} icon="chevron-right" />}
          />
        </List.Section>

        <Divider />

        <View style={styles.logoutContainer}>
          <Button
            mode="outlined"
            icon="logout"
            textColor="#F44336"
            style={styles.logoutButton}
            onPress={() => {
              Alert.alert(
                'Sair da conta',
                'Tem certeza que deseja sair?',
                [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Sair', style: 'destructive', onPress: signOut },
                ]
              );
            }}
          >
            Sair da Conta
          </Button>
        </View>
      </ScrollView>

      {/* Date Picker: Adicionar Data Indisponível */}
      {showDatePicker && (
        <>
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date()}
          />

          {/* Dialog para iOS */}
          {Platform.OS === 'ios' && (
            <Portal>
              <Dialog visible={showDatePicker} onDismiss={() => setShowDatePicker(false)}>
                <Dialog.Title>Adicionar Feriado</Dialog.Title>
                <Dialog.Content>
                  <Text style={styles.dialogText}>
                    Data selecionada: {dayjs(selectedDate).format('DD/MM/YYYY')}
                  </Text>
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setShowDatePicker(false)}>Cancelar</Button>
                  <Button onPress={handleConfirmDate}>Adicionar</Button>
                </Dialog.Actions>
              </Dialog>
            </Portal>
          )}
        </>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    fontWeight: '600',
  },
  datesContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: '#757575',
    marginBottom: 16,
  },
  addButton: {
    marginTop: 8,
  },
  dialogText: {
    marginBottom: 16,
    fontSize: 16,
  },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  colorButton: {
    marginBottom: 8,
    borderWidth: 2,
  },
  logoutContainer: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  logoutButton: {
    borderColor: '#F44336',
  },
});
