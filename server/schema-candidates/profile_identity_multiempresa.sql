-- Proposta para ensaio isolado. O provisionamento precisa registrar a identidade
-- antes de criar um perfil. Os IDs de profiles e as referências são preservados.
BEGIN;
SET LOCAL row_security = off;

LOCK TABLE profiles IN ACCESS EXCLUSIVE MODE;

CREATE TABLE profile_identities (
  identity_key text PRIMARY KEY,
  email_normalized text NOT NULL UNIQUE,
  CONSTRAINT profile_identity_email_pair UNIQUE (identity_key, email_normalized)
);

REVOKE ALL ON profile_identities FROM PUBLIC;
ALTER TABLE profile_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_identities FORCE ROW LEVEL SECURITY;

ALTER TABLE profiles
  ADD COLUMN identity_key text GENERATED ALWAYS AS (
    CASE WHEN auth_user_id IS NULL THEN 'profile:' || id::text ELSE 'auth:' || auth_user_id::text END
  ) STORED,
  ADD COLUMN email_normalized text GENERATED ALWAYS AS (lower(email)) STORED;

INSERT INTO profile_identities (identity_key, email_normalized)
SELECT identity_key, email_normalized FROM profiles;

-- O e-mail pertence a uma única identidade. Vários perfis só podem compartilhar
-- o e-mail quando apontam para a mesma identidade autenticada.
ALTER TABLE profiles
  ADD CONSTRAINT profiles_identity_email_fk
    FOREIGN KEY (identity_key, email_normalized)
    REFERENCES profile_identities (identity_key, email_normalized);

CREATE UNIQUE INDEX profiles_authenticated_scope_uidx
  ON profiles (auth_user_id, group_id, empresa_id) NULLS NOT DISTINCT
  WHERE auth_user_id IS NOT NULL;

ALTER TABLE profiles DROP CONSTRAINT profiles_auth_user_id_key;
DROP INDEX idx_profiles_email_lower;

COMMIT;
