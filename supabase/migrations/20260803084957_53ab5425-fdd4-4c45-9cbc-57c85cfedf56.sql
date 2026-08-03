DROP TRIGGER IF EXISTS trg_handle_new_user ON auth.users;
DELETE FROM auth.users WHERE email = 'verify1785746973@example.com';