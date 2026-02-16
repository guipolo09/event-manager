-- ============================================
-- MIGRATION: Tabela show_notifications
-- Notificações de alterações em eventos compartilhados
-- ============================================

-- Tabela para transportar notificações de mudanças do owner para os participantes
CREATE TABLE show_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  show_id TEXT NOT NULL,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'show_updated',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index para filtro realtime por user_id
CREATE INDEX idx_show_notifications_user_id ON show_notifications(user_id);

-- Habilitar realtime nesta tabela
ALTER PUBLICATION supabase_realtime ADD TABLE show_notifications;

-- RLS: usuários só leem suas próprias notificações
ALTER TABLE show_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own notifications"
  ON show_notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert"
  ON show_notifications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- (Opcional) Limpeza periódica de notificações antigas (rodar manualmente ou via cron)
-- DELETE FROM show_notifications WHERE created_at < now() - interval '30 days';
