import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { supabase } from '../services/supabase';
import { userRepository } from '../services/userRepository';
import type { AuthState, UserProfile, OperationResult } from '../types';

interface AuthContextType {
  state: AuthState;
  passwordRecovery: boolean;
  clearPasswordRecovery: () => void;
  signIn: (email: string, password: string) => Promise<OperationResult<void>>;
  signUp: (email: string, password: string, displayName: string) => Promise<OperationResult<void>>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<OperationResult<void>>;
  updatePassword: (newPassword: string) => Promise<OperationResult<void>>;
  updateProfile: (data: Partial<UserProfile>) => Promise<OperationResult<UserProfile>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const translateAuthError = (message: string): string => {
  if (message.includes('Invalid login credentials')) {
    return 'Email ou senha incorretos';
  }
  if (message.includes('Email not confirmed')) {
    return 'Email não confirmado. Verifique sua caixa de entrada';
  }
  if (message.includes('already registered')) {
    return 'EMAIL_JA_CADASTRADO';
  }
  if (message.includes('Password should be at least')) {
    return 'A senha deve ter no mínimo 6 caracteres';
  }
  if (message.includes('Unable to validate email')) {
    return 'Email inválido. Verifique o endereço informado';
  }
  if (message.includes('For security purposes')) {
    return 'Aguarde alguns segundos antes de tentar novamente';
  }
  if (message.includes('same_password')) {
    return 'A nova senha deve ser diferente da senha atual';
  }
  return message;
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
    initialized: false,
  });
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const loadUserProfile = useCallback(async (userId: string, email?: string): Promise<UserProfile> => {
    const result = await userRepository.getProfile(userId);
    if (result.success && result.data) {
      return result.data;
    }

    if (email) {
      try {
        const { data: newProfile } = await supabase
          .from('users')
          .upsert({
            id: userId,
            email,
            display_name: email.split('@')[0],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (newProfile) {
          return {
            id: newProfile.id,
            email: newProfile.email,
            displayName: newProfile.display_name,
            avatarUrl: newProfile.avatar_url,
            pushToken: newProfile.push_token,
            createdAt: newProfile.created_at,
            updatedAt: newProfile.updated_at,
          };
        }
      } catch {
        // ignora erro de criação no banco
      }
    }

    return {
      id: userId,
      email: email || '',
      displayName: email ? email.split('@')[0] : 'Usuário',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }, []);

  // Processar deep link do reset de senha
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      if (url.includes('access_token') && url.includes('type=recovery')) {
        // Extrair tokens do fragmento da URL
        const fragment = url.split('#')[1];
        if (!fragment) return;

        const params = new URLSearchParams(fragment);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error) {
            setPasswordRecovery(true);
          }
        }
      }
    };

    // Verificar URL que abriu o app
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    // Escutar deep links enquanto o app está aberto
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const profile = await loadUserProfile(session.user.id, session.user.email);
        setState({
          user: profile,
          session,
          loading: false,
          initialized: true,
        });
      } else {
        setState({
          user: null,
          session: null,
          loading: false,
          initialized: true,
        });
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecovery(true);
        }

        if (session?.user) {
          const profile = await loadUserProfile(session.user.id, session.user.email);
          setState({
            user: profile,
            session,
            loading: false,
            initialized: true,
          });
        } else {
          setState({
            user: null,
            session: null,
            loading: false,
            initialized: true,
          });
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<OperationResult<void>> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return { success: false, message: translateAuthError(error.message) };
      }
      return { success: true, message: 'Login realizado com sucesso' };
    } catch {
      return { success: false, message: 'Erro de conexão. Verifique sua internet.' };
    }
  }, []);

  const signUp = useCallback(async (
    email: string,
    password: string,
    displayName: string
  ): Promise<OperationResult<void>> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
        },
      });
      if (error) {
        return { success: false, message: translateAuthError(error.message) };
      }

      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return { success: false, message: 'EMAIL_JA_CADASTRADO' };
      }

      if (data.session && data.user) {
        await supabase.from('users').upsert({
          id: data.user.id,
          email,
          display_name: displayName,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }

      const needsConfirmation = !data.session;
      return {
        success: true,
        message: needsConfirmation
          ? 'Conta criada! Verifique seu email para confirmar.'
          : 'Conta criada com sucesso!',
      };
    } catch {
      return { success: false, message: 'Erro de conexão. Verifique sua internet.' };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({
      user: null,
      session: null,
      loading: false,
      initialized: true,
    });
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<OperationResult<void>> => {
    try {
      const redirectUrl = Linking.createURL('reset-password');
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });
      if (error) {
        return { success: false, message: translateAuthError(error.message) };
      }
      return { success: true, message: 'Email de recuperação enviado' };
    } catch {
      return { success: false, message: 'Erro de conexão. Verifique sua internet.' };
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<OperationResult<void>> => {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { success: false, message: translateAuthError(error.message) };
      }
      setPasswordRecovery(false);
      return { success: true, message: 'Senha atualizada com sucesso!' };
    } catch {
      return { success: false, message: 'Erro de conexão. Verifique sua internet.' };
    }
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecovery(false);
  }, []);

  const updateProfile = useCallback(async (
    data: Partial<UserProfile>
  ): Promise<OperationResult<UserProfile>> => {
    if (!state.user) {
      return { success: false, message: 'Usuário não autenticado' };
    }

    const result = await userRepository.updateProfile(state.user.id, data);
    if (result.success && result.data) {
      setState(prev => ({ ...prev, user: result.data! }));
    }
    return result;
  }, [state.user]);

  return (
    <AuthContext.Provider value={{
      state,
      passwordRecovery,
      clearPasswordRecovery,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
