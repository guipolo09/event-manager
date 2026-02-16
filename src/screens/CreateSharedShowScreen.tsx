// ============================================
// TELA DE CRIAÇÃO DE EVENTO COMPARTILHADO
// Fluxo (6 steps): Título e Local -> Data e Horário -> Artista e Cachê -> Custos -> Compartilhar -> Confirmação
// ============================================

import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, View, ScrollView, Platform, Alert } from 'react-native';
import { Text, Snackbar, Divider, TextInput, useTheme, Checkbox, Button, Portal, Dialog, List } from 'react-native-paper';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import {
  ScreenContainer,
  BigButton,
  LoadingState,
  EmptyState,
  ParticipantSelector,
} from '../components';
import { useShows, useVenues, useArtists, useContacts, useSharedShows } from '../hooks';
import { useAuth } from '../hooks/useAuth';
import { cloudShowRepository } from '../services/cloudShowRepository';
import { showCostRepository } from '../services/showCostRepository';
import { COLORS, EVENT_MESSAGES } from '../utils/constants';
import { formatDateLong, formatDuration } from '../utils/helpers';
import type { RootStackParamList, Venue, Artist, Show, CostScope } from '../types';

type CreateSharedShowNavigationProp = StackNavigationProp<RootStackParamList, 'CreateSharedShow'>;
type CreateSharedShowRouteProp = RouteProp<RootStackParamList, 'CreateSharedShow'>;

type Step = 'titleLocation' | 'dateTime' | 'artistFee' | 'costs' | 'share' | 'confirm';

interface TempCost {
  name: string;
  amount: string;
  scope: CostScope;
}

export const CreateSharedShowScreen: React.FC = () => {
  const navigation = useNavigation<CreateSharedShowNavigationProp>();
  const route = useRoute<CreateSharedShowRouteProp>();
  const theme = useTheme();

  const { showId } = route.params || {};
  const isEditMode = !!showId;

  const { createShow, updateShow, getShowById, getShowsByDate } = useShows();
  const { venues, loading: loadingVenues, refresh: refreshVenues } = useVenues();
  const { artists, loading: loadingArtists, refresh: refreshArtists } = useArtists();
  const { state: authState } = useAuth();
  const { contacts, loading: loadingContacts } = useContacts();
  const { shareShow } = useSharedShows();

  const acceptedContacts = useMemo(() =>
    contacts.filter(c => c.status === 'accepted'),
    [contacts]
  );

  useFocusEffect(
    React.useCallback(() => {
      refreshVenues();
      refreshArtists();
    }, [refreshVenues, refreshArtists])
  );

  // Estados do fluxo
  const [currentStep, setCurrentStep] = useState<Step>('titleLocation');

  // Step 1: Título e Local
  const [title, setTitle] = useState('');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);

  // Step 2: Data e Horário
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  // Step 3: Artista e Cachê
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [feeAmount, setFeeAmount] = useState('0');
  const [feePaid, setFeePaid] = useState(false);
  const [feeNotes, setFeeNotes] = useState('');

  // Step 4: Custos extras (com scope)
  const [costs, setCosts] = useState<TempCost[]>([]);
  const [currentCostName, setCurrentCostName] = useState('');
  const [currentCostAmount, setCurrentCostAmount] = useState('');
  const [currentCostScope, setCurrentCostScope] = useState<CostScope>('owner_private');

  // Step 5: Compartilhar
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>([]);

  // Estados de UI
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // Time pickers
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [tempStartTime, setTempStartTime] = useState(new Date());
  const [tempEndTime, setTempEndTime] = useState(new Date());

  // Date picker
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempDate, setTempDate] = useState(new Date());

  // Carregar dados se for modo edição
  useEffect(() => {
    if (isEditMode && showId) {
      const show = getShowById(showId);
      if (show) {
        setTitle(show.title);
        setSelectedDate(show.date);
        setStartTime(show.startTime);
        setEndTime(show.endTime);
        setFeeAmount(show.fee.amount.toString());
        setFeePaid(show.fee.paid);
        setFeeNotes(show.fee.notes || '');
        setCosts((show.costs || []).map(c => ({ name: c.name, amount: c.amount.toString(), scope: 'owner_private' as CostScope })));

        const venue = venues.find(v => v.id === show.venueId);
        const artist = artists.find(a => a.id === show.artistId);
        if (venue) setSelectedVenue(venue);
        if (artist) setSelectedArtist(artist);
      }
    }
  }, [isEditMode, showId, getShowById, venues, artists]);

  // Preencher horários automaticamente quando data é selecionada
  useEffect(() => {
    const fillTimes = async () => {
      if (selectedDate && !isEditMode) {
        const eventsOnDay = await getShowsByDate(selectedDate);

        if (eventsOnDay.length === 0) {
          setStartTime('19:00');
          setEndTime('22:00');
        } else {
          const lastEvent = eventsOnDay.reduce((latest: Show, event: Show) => {
            const latestTime = dayjs(`${latest.date} ${latest.endTime}`);
            const currentTime = dayjs(`${event.date} ${event.endTime}`);
            return currentTime.isAfter(latestTime) ? event : latest;
          });

          const lastEndTime = dayjs(`${lastEvent.date} ${lastEvent.endTime}`);
          const newStartTime = lastEndTime.add(1, 'minute');
          const newEndTime = newStartTime.add(3, 'hour');

          setStartTime(newStartTime.format('HH:mm'));
          setEndTime(newEndTime.format('HH:mm'));
        }
      }
    };

    fillTimes();
  }, [selectedDate, isEditMode, getShowsByDate]);

  const availableDates = useMemo(() => {
    const dates = [];
    for (let i = 0; i < 30; i++) {
      const date = dayjs().add(i, 'day');
      const dateString = date.format('YYYY-MM-DD');
      dates.push({
        value: dateString,
        label: i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : formatDateLong(dateString),
        weekday: date.format('ddd'),
      });
    }
    return dates;
  }, []);

  const durationMinutes = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    const start = startHour * 60 + startMin;
    let end = endHour * 60 + endMin;

    if (end <= start) {
      end += 24 * 60;
    }

    return end - start;
  }, [startTime, endTime]);

  const totalCosts = useMemo(() => {
    return costs.reduce((sum, cost) => sum + (parseFloat(cost.amount) || 0), 0);
  }, [costs]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // ============================================
  // HANDLERS DE NAVEGAÇÃO DO FLUXO
  // ============================================

  const handleTitleLocationNext = () => {
    if (!title.trim()) {
      showSnackbar(EVENT_MESSAGES.SHOW_TITLE_REQUIRED);
      return;
    }
    if (!selectedVenue) {
      showSnackbar(EVENT_MESSAGES.SELECT_VENUE);
      return;
    }
    setCurrentStep('dateTime');
  };

  const handleDateTimeNext = () => {
    if (!selectedDate) {
      showSnackbar('Selecione uma data');
      return;
    }
    if (!startTime || !endTime) {
      showSnackbar('Preencha o horário de início e fim');
      return;
    }
    if (startTime === endTime) {
      showSnackbar('O horário de início e fim não podem ser iguais');
      return;
    }
    setCurrentStep('artistFee');
  };

  const handleArtistFeeNext = () => {
    if (!selectedArtist) {
      showSnackbar(EVENT_MESSAGES.SELECT_ARTIST);
      return;
    }
    if (feeAmount === '') {
      showSnackbar('Informe o valor do cachê (pode ser 0)');
      return;
    }
    setCurrentStep('costs');
  };

  const handleCostsNext = () => {
    setCurrentStep('share');
  };

  const handleSkipCosts = () => {
    setCosts([]);
    setCurrentStep('share');
  };

  const handleShareNext = () => {
    if (selectedParticipantIds.length === 0) {
      showSnackbar('Selecione pelo menos um participante para compartilhar');
      return;
    }
    setCurrentStep('confirm');
  };

  const handleAddCost = () => {
    if (!currentCostName.trim()) {
      showSnackbar('Informe o nome do custo');
      return;
    }
    if (!currentCostAmount || parseFloat(currentCostAmount) <= 0) {
      showSnackbar('Informe um valor válido');
      return;
    }

    setCosts(prev => [...prev, { name: currentCostName.trim(), amount: currentCostAmount, scope: currentCostScope }]);
    setCurrentCostName('');
    setCurrentCostAmount('');
    setCurrentCostScope('owner_private');
  };

  const handleRemoveCost = (index: number) => {
    setCosts(prev => prev.filter((_, i) => i !== index));
  };

  const handleBack = () => {
    switch (currentStep) {
      case 'dateTime':
        setCurrentStep('titleLocation');
        break;
      case 'artistFee':
        setCurrentStep('dateTime');
        break;
      case 'costs':
        setCurrentStep('artistFee');
        break;
      case 'share':
        setCurrentStep('costs');
        break;
      case 'confirm':
        setCurrentStep('share');
        break;
    }
  };

  const handleConfirm = async () => {
    if (!title.trim() || !selectedVenue || !selectedDate || !startTime || !endTime || !selectedArtist) {
      showSnackbar('Preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);
    try {
      // Em modo edição, preservar o status atual ao invés de resetar para 'confirmed'
      const existingShow = isEditMode && showId ? getShowById(showId) : null;

      const showData = {
        title: title.trim(),
        venueId: selectedVenue.id,
        artistId: selectedArtist.id,
        date: selectedDate,
        startTime,
        endTime,
        feeAmount: parseFloat(feeAmount) || 0,
        feePaid,
        feeNotes: feeNotes.trim() || undefined,
        costs: costs.length > 0 ? costs.map(c => ({ name: c.name, amount: parseFloat(c.amount) })) : undefined,
        status: isEditMode && existingShow ? existingShow.status : 'confirmed' as const,
        isShared: true,
      };

      let result;
      if (isEditMode && showId) {
        result = await updateShow(showId, showData);
      } else {
        result = await createShow(showData);
      }

      if (result.success) {
        // Salvar custos categorizados na tabela show_costs
        if (costs.length > 0 && result.data?.id && authState.user) {
          for (const cost of costs) {
            await showCostRepository.create({
              showId: result.data.id,
              name: cost.name,
              amount: parseFloat(cost.amount) || 0,
              scope: cost.scope,
              createdBy: authState.user.id,
              isEditable: true,
            });
          }
        }

        if (isEditMode && result.data && authState.user) {
          // Em edição, sincronizar explicitamente com a nuvem para que
          // participantes vejam as alterações (preservando is_shared: true)
          try {
            await cloudShowRepository.create(result.data, authState.user.id);
          } catch (err) {
            console.error('Cloud sync error on edit:', err);
          }
          showSnackbar('Evento atualizado!');
        } else if (!isEditMode && selectedParticipantIds.length > 0 && result.data?.id && authState.user) {
          // Compartilhar com participantes selecionados (apenas na criação)
          const cloudResult = await cloudShowRepository.create(result.data, authState.user.id);
          if (cloudResult.success) {
            const shareResult = await shareShow(result.data.id, selectedParticipantIds);
            if (shareResult.success) {
              showSnackbar('Evento criado e compartilhado!');
            } else {
              console.error('Share error:', shareResult.message);
              showSnackbar('Evento criado, mas houve erro ao compartilhar');
            }
          } else {
            console.error('Cloud sync error:', cloudResult.message);
            showSnackbar(`Erro ao sincronizar: ${cloudResult.message}`);
          }
        } else {
          showSnackbar(result.message);
        }

        setTimeout(() => {
          navigation.reset({
            index: 1,
            routes: [
              { name: 'Home' },
              { name: 'SharedShows' },
            ],
          });
        }, 1500);
      } else {
        showSnackbar(result.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // HANDLERS DE NAVEGAÇÃO PARA CADASTROS
  // ============================================

  const handleCreateVenue = () => {
    navigation.navigate('CreateVenue', {});
  };

  const handleCreateArtist = () => {
    navigation.navigate('CreateArtist', {});
  };

  // ============================================
  // HANDLERS DE TIME PICKERS
  // ============================================

  const openStartTimePicker = () => {
    const [hours, minutes] = (startTime || '19:00').split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    setTempStartTime(date);
    setShowStartTimePicker(true);
  };

  const openEndTimePicker = () => {
    const [hours, minutes] = (endTime || '22:00').split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    setTempEndTime(date);
    setShowEndTimePicker(true);
  };

  const handleStartTimeChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowStartTimePicker(false);
      if (date && event.type !== 'dismissed') {
        const timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        setStartTime(timeString);
      }
    } else if (date) {
      setTempStartTime(date);
    }
  };

  const handleEndTimeChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndTimePicker(false);
      if (date && event.type !== 'dismissed') {
        const timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        setEndTime(timeString);
      }
    } else if (date) {
      setTempEndTime(date);
    }
  };

  const confirmStartTime = () => {
    const timeString = `${tempStartTime.getHours().toString().padStart(2, '0')}:${tempStartTime.getMinutes().toString().padStart(2, '0')}`;
    setStartTime(timeString);
    setShowStartTimePicker(false);
  };

  const confirmEndTime = () => {
    const timeString = `${tempEndTime.getHours().toString().padStart(2, '0')}:${tempEndTime.getMinutes().toString().padStart(2, '0')}`;
    setEndTime(timeString);
    setShowEndTimePicker(false);
  };

  // ============================================
  // HANDLERS DE DATE PICKER
  // ============================================

  const openDatePicker = () => {
    const dateToUse = selectedDate ? new Date(selectedDate) : new Date();
    setTempDate(dateToUse);
    setShowDatePicker(true);
  };

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (date && event.type !== 'dismissed') {
        const dateString = dayjs(date).format('YYYY-MM-DD');
        setSelectedDate(dateString);
      }
    } else if (date) {
      setTempDate(date);
    }
  };

  const confirmDate = () => {
    const dateString = dayjs(tempDate).format('YYYY-MM-DD');
    setSelectedDate(dateString);
    setShowDatePicker(false);
  };

  // ============================================
  // RENDERIZAÇÃO DOS STEPS
  // ============================================

  const renderStepIndicator = () => {
    const steps: { key: Step; number: number }[] = [
      { key: 'titleLocation', number: 1 },
      { key: 'dateTime', number: 2 },
      { key: 'artistFee', number: 3 },
      { key: 'costs', number: 4 },
      { key: 'share', number: 5 },
      { key: 'confirm', number: 6 },
    ];

    const currentIndex = steps.findIndex(s => s.key === currentStep);

    return (
      <View style={styles.stepIndicator}>
        {steps.map((step, index) => (
          <React.Fragment key={step.key}>
            <View style={[
              styles.step,
              index === currentIndex && styles.stepActive,
              index < currentIndex && styles.stepCompleted,
            ]}>
              <Text style={styles.stepText}>{step.number}</Text>
            </View>
            {index < steps.length - 1 && <View style={styles.stepLine} />}
          </React.Fragment>
        ))}
      </View>
    );
  };

  const renderTitleLocationStep = () => (
    <>
      <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
        Título e Local do Evento
      </Text>

      <TextInput
        label="Título do evento"
        value={title}
        onChangeText={setTitle}
        mode="outlined"
        style={[styles.input, { backgroundColor: theme.colors.surface }]}
        placeholder="Ex: Show no Bar do João"
        autoCapitalize="words"
        maxLength={100}
        autoFocus={!isEditMode}
      />

      <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
        Selecione o local
      </Text>

      {venues.length === 0 ? (
        <EmptyState
          icon="map-marker"
          title="Nenhum local cadastrado"
          description="Cadastre um local primeiro"
        />
      ) : (
        <ScrollView style={styles.scrollList}>
          {venues.map(venue => (
            <BigButton
              key={venue.id}
              label={venue.name}
              mode={selectedVenue?.id === venue.id ? 'contained' : 'outlined'}
              onPress={() => setSelectedVenue(venue)}
              icon="map-marker"
            />
          ))}
        </ScrollView>
      )}

      <BigButton
        label="Cadastrar novo local"
        mode="text"
        icon="plus"
        onPress={handleCreateVenue}
      />

      <BigButton
        label="Continuar"
        icon="arrow-right"
        onPress={handleTitleLocationNext}
      />
    </>
  );

  const renderDateTimeStep = () => (
    <>
      <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
        Data e Horário
      </Text>

      <Text style={[styles.selectedInfo, { color: theme.colors.primary }]}>
        {title} - {selectedVenue?.name}
      </Text>

      <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
        Selecione a data
      </Text>

      <List.Item
        title="Data do evento"
        description={selectedDate ? formatDateLong(selectedDate) : 'Toque para selecionar'}
        left={props => <List.Icon {...props} icon="calendar" />}
        onPress={openDatePicker}
        style={[styles.dateButton, { backgroundColor: theme.colors.surface }]}
      />

      {selectedDate && (
        <>
          <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
            Horário
          </Text>

          <View style={styles.timeRow}>
            <List.Item
              title="Início"
              description={startTime || 'Toque para definir'}
              left={props => <List.Icon {...props} icon="clock-start" />}
              onPress={openStartTimePicker}
              style={[styles.timeButton, { backgroundColor: theme.colors.surface }]}
            />
            <List.Item
              title="Fim"
              description={endTime || 'Toque para definir'}
              left={props => <List.Icon {...props} icon="clock-end" />}
              onPress={openEndTimePicker}
              style={[styles.timeButton, { backgroundColor: theme.colors.surface }]}
            />
          </View>

          {durationMinutes > 0 && (
            <Text style={[styles.durationText, { color: theme.colors.primary }]}>
              Duração: {formatDuration(durationMinutes)}
            </Text>
          )}
        </>
      )}

      <BigButton
        label="Continuar"
        icon="arrow-right"
        onPress={handleDateTimeNext}
      />
    </>
  );

  const renderArtistFeeStep = () => (
    <>
      <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
        Artista e Cachê
      </Text>

      <Text style={[styles.selectedInfo, { color: theme.colors.primary }]}>
        {title} - {formatDateLong(selectedDate!)}
      </Text>

      <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
        Selecione o artista/banda
      </Text>

      {artists.length === 0 ? (
        <EmptyState
          icon="account-music"
          title="Nenhum artista cadastrado"
          description="Cadastre um artista primeiro"
        />
      ) : (
        <ScrollView style={styles.scrollList}>
          {artists.map(artist => (
            <BigButton
              key={artist.id}
              label={artist.name}
              mode={selectedArtist?.id === artist.id ? 'contained' : 'outlined'}
              onPress={() => setSelectedArtist(artist)}
              icon="account-music"
            />
          ))}
        </ScrollView>
      )}

      <BigButton
        label="Cadastrar novo artista"
        mode="text"
        icon="plus"
        onPress={handleCreateArtist}
      />

      {selectedArtist && (
        <>
          <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
            Valor do cachê
          </Text>

          <TextInput
            label="Cachê (R$)"
            value={feeAmount}
            onChangeText={setFeeAmount}
            mode="outlined"
            style={[styles.input, { backgroundColor: theme.colors.surface }]}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <View style={styles.checkboxRow}>
            <Checkbox
              status={feePaid ? 'checked' : 'unchecked'}
              onPress={() => setFeePaid(!feePaid)}
            />
            <Text
              style={[styles.checkboxLabel, { color: theme.colors.onSurface }]}
              onPress={() => setFeePaid(!feePaid)}
            >
              Cachê já foi pago
            </Text>
          </View>

          <TextInput
            label="Observações sobre pagamento (opcional)"
            value={feeNotes}
            onChangeText={setFeeNotes}
            mode="outlined"
            style={[styles.input, { backgroundColor: theme.colors.surface }]}
            placeholder="Ex: Pago via PIX"
            multiline
            numberOfLines={2}
          />
        </>
      )}

      <BigButton
        label="Continuar"
        icon="arrow-right"
        onPress={handleArtistFeeNext}
      />
    </>
  );

  const eventSharedCosts = costs.filter(c => c.scope === 'event_shared');
  const ownerPrivateCosts = costs.filter(c => c.scope === 'owner_private');
  const totalEventSharedCosts = eventSharedCosts.reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
  const totalOwnerPrivateCosts = ownerPrivateCosts.reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);

  const renderCostsStep = () => {
    return (
      <>
        <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
          Custos do Evento (Opcional)
        </Text>

        <Text style={[styles.selectedInfo, { color: theme.colors.primary }]}>
          {title} - {selectedArtist?.name}
        </Text>

        <BigButton
          label="Pular este passo"
          mode="outlined"
          icon="arrow-right"
          onPress={handleSkipCosts}
        />

        <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
          Tipo do custo
        </Text>

        <View style={styles.scopeSelector}>
          <Button
            mode={currentCostScope === 'event_shared' ? 'contained' : 'outlined'}
            onPress={() => setCurrentCostScope('event_shared')}
            compact
            style={styles.scopeButton}
          >
            Geral do Evento
          </Button>
          <Button
            mode={currentCostScope === 'owner_private' ? 'contained' : 'outlined'}
            onPress={() => setCurrentCostScope('owner_private')}
            compact
            style={styles.scopeButton}
          >
            Meu Custo (privado)
          </Button>
        </View>

        <TextInput
          label="Nome do custo"
          value={currentCostName}
          onChangeText={setCurrentCostName}
          mode="outlined"
          style={[styles.input, { backgroundColor: theme.colors.surface }]}
          placeholder="Ex: Viagem, Hospedagem, Pedagio"
        />

        <TextInput
          label="Valor (R$)"
          value={currentCostAmount}
          onChangeText={setCurrentCostAmount}
          mode="outlined"
          style={[styles.input, { backgroundColor: theme.colors.surface }]}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />

        <BigButton
          label="Adicionar custo"
          mode="outlined"
          icon="plus"
          onPress={handleAddCost}
        />

        {eventSharedCosts.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
              Custos Gerais do Evento (todos veem)
            </Text>

            {eventSharedCosts.map((cost, index) => {
              const realIndex = costs.indexOf(cost);
              return (
                <View key={`shared-${index}`} style={styles.costItem}>
                  <View style={styles.costInfo}>
                    <Text style={[styles.costName, { color: theme.colors.onSurface }]}>
                      {cost.name}
                    </Text>
                    <Text style={[styles.costAmount, { color: theme.colors.primary }]}>
                      R$ {parseFloat(cost.amount).toFixed(2)}
                    </Text>
                  </View>
                  <Button
                    mode="text"
                    onPress={() => handleRemoveCost(realIndex)}
                    textColor={theme.colors.error}
                  >
                    Remover
                  </Button>
                </View>
              );
            })}
            <Text style={[styles.subtotalText, { color: theme.colors.onSurfaceVariant }]}>
              Subtotal: R$ {totalEventSharedCosts.toFixed(2)}
            </Text>
          </>
        )}

        {ownerPrivateCosts.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>
              Meus Custos (privado)
            </Text>

            {ownerPrivateCosts.map((cost, index) => {
              const realIndex = costs.indexOf(cost);
              return (
                <View key={`private-${index}`} style={styles.costItem}>
                  <View style={styles.costInfo}>
                    <Text style={[styles.costName, { color: theme.colors.onSurface }]}>
                      {cost.name}
                    </Text>
                    <Text style={[styles.costAmount, { color: theme.colors.primary }]}>
                      R$ {parseFloat(cost.amount).toFixed(2)}
                    </Text>
                  </View>
                  <Button
                    mode="text"
                    onPress={() => handleRemoveCost(realIndex)}
                    textColor={theme.colors.error}
                  >
                    Remover
                  </Button>
                </View>
              );
            })}
            <Text style={[styles.subtotalText, { color: theme.colors.onSurfaceVariant }]}>
              Subtotal: R$ {totalOwnerPrivateCosts.toFixed(2)}
            </Text>
          </>
        )}

        {costs.length > 0 && (
          <Text style={[styles.totalCosts, { color: theme.colors.primary }]}>
            Total em custos: R$ {totalCosts.toFixed(2)}
          </Text>
        )}

        <BigButton
          label="Continuar"
          icon="arrow-right"
          onPress={handleCostsNext}
        />
      </>
    );
  };

  const renderShareStep = () => {
    if (acceptedContacts.length === 0) {
      return (
        <>
          <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
            Compartilhar Evento
          </Text>
          <EmptyState
            icon="account-group"
            title="Nenhum contato disponível"
            description="Adicione contatos primeiro para poder compartilhar eventos"
          />
        </>
      );
    }

    return (
      <>
        <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
          Compartilhar Evento
        </Text>

        <Text style={[styles.selectedInfo, { color: theme.colors.primary }]}>
          {title} - {formatDateLong(selectedDate!)}
        </Text>

        <ParticipantSelector
          contacts={acceptedContacts}
          selectedIds={selectedParticipantIds}
          onSelectionChange={setSelectedParticipantIds}
          onConfirm={handleShareNext}
        />
      </>
    );
  };

  const renderConfirmStep = () => {
    return (
      <>
        <Text style={[styles.stepTitle, { color: theme.colors.onBackground }]}>
          Confirmar Evento
        </Text>

        <View style={[styles.confirmCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Título
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              {title}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Local
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              {selectedVenue?.name}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Data
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              {formatDateLong(selectedDate!)}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Horário
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              {startTime} às {endTime}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Duração
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              {formatDuration(durationMinutes)}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Artista
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              {selectedArtist?.name}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

          <View style={styles.confirmRow}>
            <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
              Cachê
            </Text>
            <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
              R$ {parseFloat(feeAmount || '0').toFixed(2)}
              {feePaid && ' (pago)'}
            </Text>
          </View>

          {costs.length > 0 && (
            <>
              <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
              <View style={styles.confirmRow}>
                <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Custos Extras
                </Text>
                <View style={styles.confirmCosts}>
                  {costs.map((cost, index) => (
                    <Text key={index} style={[styles.confirmValue, { color: theme.colors.onSurface, textAlign: 'right' }]}>
                      {cost.name}: R$ {parseFloat(cost.amount).toFixed(2)}
                    </Text>
                  ))}
                  <Text style={[styles.confirmValue, { color: theme.colors.primary, fontWeight: '700', textAlign: 'right' }]}>
                    Total: R$ {totalCosts.toFixed(2)}
                  </Text>
                </View>
              </View>
            </>
          )}

          {selectedParticipantIds.length > 0 && (
            <>
              <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
              <View style={styles.confirmRow}>
                <Text style={[styles.confirmLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Compartilhar com
                </Text>
                <Text style={[styles.confirmValue, { color: theme.colors.onSurface }]}>
                  {selectedParticipantIds.length} participante{selectedParticipantIds.length > 1 ? 's' : ''}
                </Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.checkboxRow}>
          <Checkbox status="checked" disabled />
          <Text style={[styles.checkboxLabel, { color: theme.colors.onSurfaceVariant }]}>
            Sincronizar com Google Calendar
          </Text>
        </View>

        <BigButton
          label={isEditMode ? "Salvar Alterações" : "Criar Evento Compartilhado"}
          icon="check"
          onPress={handleConfirm}
          loading={loading}
          disabled={loading}
        />
      </>
    );
  };

  // ============================================
  // RENDER PRINCIPAL
  // ============================================

  if (loadingVenues || loadingArtists) {
    return (
      <ScreenContainer>
        <LoadingState />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {renderStepIndicator()}

      <View style={styles.content}>
        {currentStep === 'titleLocation' && renderTitleLocationStep()}
        {currentStep === 'dateTime' && renderDateTimeStep()}
        {currentStep === 'artistFee' && renderArtistFeeStep()}
        {currentStep === 'costs' && renderCostsStep()}
        {currentStep === 'share' && renderShareStep()}
        {currentStep === 'confirm' && renderConfirmStep()}
      </View>

      {currentStep === 'titleLocation' ? (
        <BigButton
          label="Cancelar"
          mode="text"
          onPress={() => navigation.goBack()}
        />
      ) : (
        <BigButton
          label="Voltar"
          mode="text"
          icon="arrow-left"
          onPress={handleBack}
        />
      )}

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
      >
        {snackbarMessage}
      </Snackbar>

      {showStartTimePicker && (
        <>
          <DateTimePicker
            value={tempStartTime}
            mode="time"
            is24Hour={true}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleStartTimeChange}
          />

          {Platform.OS === 'ios' && (
            <Portal>
              <Dialog visible={showStartTimePicker} onDismiss={() => setShowStartTimePicker(false)}>
                <Dialog.Title>Horário de Início</Dialog.Title>
                <Dialog.Content>
                  <Text>
                    Horário selecionado: {tempStartTime.getHours().toString().padStart(2, '0')}:{tempStartTime.getMinutes().toString().padStart(2, '0')}
                  </Text>
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setShowStartTimePicker(false)}>Cancelar</Button>
                  <Button onPress={confirmStartTime}>Confirmar</Button>
                </Dialog.Actions>
              </Dialog>
            </Portal>
          )}
        </>
      )}

      {showEndTimePicker && (
        <>
          <DateTimePicker
            value={tempEndTime}
            mode="time"
            is24Hour={true}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleEndTimeChange}
          />

          {Platform.OS === 'ios' && (
            <Portal>
              <Dialog visible={showEndTimePicker} onDismiss={() => setShowEndTimePicker(false)}>
                <Dialog.Title>Horário de Fim</Dialog.Title>
                <Dialog.Content>
                  <Text>
                    Horário selecionado: {tempEndTime.getHours().toString().padStart(2, '0')}:{tempEndTime.getMinutes().toString().padStart(2, '0')}
                  </Text>
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setShowEndTimePicker(false)}>Cancelar</Button>
                  <Button onPress={confirmEndTime}>Confirmar</Button>
                </Dialog.Actions>
              </Dialog>
            </Portal>
          )}
        </>
      )}

      {showDatePicker && (
        <>
          <DateTimePicker
            value={tempDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date()}
          />

          {Platform.OS === 'ios' && (
            <Portal>
              <Dialog visible={showDatePicker} onDismiss={() => setShowDatePicker(false)}>
                <Dialog.Title>Selecionar Data</Dialog.Title>
                <Dialog.Content>
                  <Text>
                    Data selecionada: {dayjs(tempDate).format('DD/MM/YYYY')}
                  </Text>
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setShowDatePicker(false)}>Cancelar</Button>
                  <Button onPress={confirmDate}>Confirmar</Button>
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
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  step: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepActive: {
    backgroundColor: COLORS.primary,
  },
  stepCompleted: {
    backgroundColor: COLORS.success,
  },
  stepText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  stepLine: {
    width: 24,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: 2,
  },
  content: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
  },
  selectedInfo: {
    fontSize: 14,
    marginBottom: 16,
    fontWeight: '500',
  },
  scrollList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  timeButton: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  dateButton: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 16,
  },
  durationText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  checkboxLabel: {
    fontSize: 16,
    marginLeft: 8,
    flex: 1,
  },
  confirmCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  confirmLabel: {
    fontSize: 14,
  },
  confirmValue: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  confirmCosts: {
    flex: 1,
    marginLeft: 16,
  },
  divider: {},
  costItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    marginBottom: 8,
  },
  costInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costName: {
    fontSize: 14,
    fontWeight: '500',
  },
  costAmount: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 16,
  },
  totalCosts: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginVertical: 16,
  },
  scopeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  scopeButton: {
    flex: 1,
  },
  subtotalText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 8,
  },
});
