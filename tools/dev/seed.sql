-- Users for local development only. pnpm dev runs this inside its own Postgres.
-- Their password is local-only-password.
INSERT INTO platform_users (id, name, email, status, role, password_hash)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'Local Admin', 'admin@example.com', 'active', 'platform-admin',
   '$argon2id$v=19$m=19456,t=2,p=1$EBmmof8VfehviZ1OOBHb6A$I62uPIVJ/WON9lfDEZWtvZsawksS+3D7lIZyKtp99I4'),
  ('00000000-0000-4000-8000-000000000002', 'Local Staff', 'staff@example.com', 'active', 'platform-staff',
   '$argon2id$v=19$m=19456,t=2,p=1$EBmmof8VfehviZ1OOBHb6A$I62uPIVJ/WON9lfDEZWtvZsawksS+3D7lIZyKtp99I4')
-- Keeps what a developer changed.
ON CONFLICT DO NOTHING;
