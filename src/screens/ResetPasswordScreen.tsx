import React, { useState } from 'react';
import { StyleSheet, View, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { Text, TextInput, Button, Snackbar, useTheme } from 'react-native-paper';
import { ScreenContainer } from '../components';
import { useAuth } from '../hooks/useAuth';

const getPasswordStrength = (pwd: string) => {
  if (!pwd || pwd.length < 6) {
    return { level: 'muito_fraca', color: '#F44336', label: 'Muito fraca', percent: 20 };
  }
  const hasLetters = /[a-zA-Z]/.test(pwd);
  const hasNumbers = /[0-9]/.test(pwd);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd);

  if (hasLetters && hasNumbers && hasSpecial && pwd.length >= 8) {
    return { level: 'forte', color: '#4CAF50', label: 'Forte', percent: 100 };
  }
  if (hasLetters && hasNumbers && pwd.length >= 8) {
    return { level: 'media', color: '#FF9800', label: 'Média', percent: 66 };
  }
  return { level: 'fraca', color: '#F44336', label: 'Fraca', percent: 33 };
};

export const ResetPasswordScreen: React.FC = () => {
  const theme = useTheme();
  const { updatePassword, clearPasswordRecovery } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

  const passwordStrength = getPasswordStrength(password);

  const showMessage = (message: string) => {
    Keyboard.dismiss();
    setSnackbar({ visible: true, message });
  };

  const handleUpdatePassword = async () => {
    if (password.length < 8) {
      showMessage('Senha deve ter no mínimo 8 caracteres');
      return;
    }
    if (passwordStrength.level === 'fraca' || passwordStrength.level === 'muito_fraca') {
      showMessage('Senha fraca. Use letras e números (mín. 8 caracteres)');
      return;
    }
    if (password !== confirmPassword) {
      showMessage('As senhas não conferem');
      return;
    }

    Keyboard.dismiss();
    setLoading(true);
    const result = await updatePassword(password);
    setLoading(false);

    if (result.success) {
      setSuccess(true);
      showMessage(result.message);
    } else {
      showMessage(result.message);
    }
  };

  if (success) {
    return (
      <ScreenContainer>
        <View style={styles.successContainer}>
          <Text style={[styles.successIcon, { color: theme.colors.primary }]}>
            {'✓'}
          </Text>
          <Text style={[styles.title, { color: theme.colors.primary }]}>
            Senha Atualizada!
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            Sua senha foi alterada com sucesso. Você já está logado.
          </Text>
          <Button
            mode="contained"
            onPress={clearPasswordRecovery}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Continuar para o app
          </Button>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.primary }]}>
            Nova Senha
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            Digite sua nova senha
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Nova Senha"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={secureText}
            style={styles.inputNoMargin}
            left={<TextInput.Icon icon="lock" />}
            right={
              <TextInput.Icon
                icon={secureText ? 'eye-off' : 'eye'}
                onPress={() => setSecureText(!secureText)}
              />
            }
          />

          {password.length > 0 && (
            <View style={styles.strengthContainer}>
              <View style={styles.strengthBarBg}>
                <View
                  style={[
                    styles.strengthBarFill,
                    {
                      backgroundColor: passwordStrength.color,
                      width: `${passwordStrength.percent}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.strengthLabel, { color: passwordStrength.color }]}>
                {passwordStrength.label}
              </Text>
            </View>
          )}

          <TextInput
            label="Confirmar Nova Senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            mode="outlined"
            secureTextEntry={secureText}
            style={styles.input}
            left={<TextInput.Icon icon="lock-check" />}
          />

          <Button
            mode="contained"
            onPress={handleUpdatePassword}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Salvar Nova Senha
          </Button>
        </View>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ visible: false, message: '' })}
        duration={3000}
      >
        {snackbar.message}
      </Snackbar>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  form: {
    paddingHorizontal: 4,
  },
  input: {
    marginBottom: 16,
  },
  inputNoMargin: {
    marginBottom: 4,
  },
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
    paddingHorizontal: 4,
  },
  strengthBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 70,
    textAlign: 'right',
  },
  button: {
    marginTop: 8,
    marginBottom: 16,
  },
  buttonContent: {
    paddingVertical: 6,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  successIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
});
