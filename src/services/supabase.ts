import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://vztwvygivqhwuuactpwo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6dHd2eWdpdnFod3V1YWN0cHdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAwNTUyNDAsImV4cCI6MjA4NTYzMTI0MH0.Gda3vAqiyYYsVxA1dFf9rR6TPK2TZKZBuVjZilP4FTs';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
