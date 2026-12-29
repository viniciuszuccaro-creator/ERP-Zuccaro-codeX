-- Retorno para ensaio isolado. Interrompe caso a estrutura anterior não
-- possa representar os dados atuais. Não apaga vínculos nem escolhe um perfil.
BEGIN;

SET LOCAL row_security = off;
LOCK TABLE profiles, profile_identities IN ACCESS EXCLUSIVE MODE;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM profiles WHERE auth_user_id IS NOT NULL
    GROUP BY auth_user_id HAVING count(*) > 1
  ) OR EXISTS (
    SELECT 1 FROM profiles GROUP BY lower(email) HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'PROFILE_IDENTITY_ROLLBACK_REQUIRES_RECONCILIATION';
  END IF;

  IF EXISTS (
    SELECT 1 FROM profile_identities i WHERE NOT EXISTS (
      SELECT 1 FROM profiles p WHERE p.identity_key = i.identity_key
    )
  ) THEN
    RAISE EXCEPTION 'PROFILE_IDENTITY_ROLLBACK_HAS_UNLINKED_IDENTITIES';
  END IF;
END $$;

ALTER TABLE profiles ADD CONSTRAINT profiles_auth_user_id_key UNIQUE (auth_user_id);
CREATE UNIQUE INDEX idx_profiles_email_lower ON profiles ((lower(email)));

ALTER TABLE profiles
  DROP CONSTRAINT profiles_identity_email_fk,
  DROP COLUMN identity_key,
  DROP COLUMN email_normalized;
DROP INDEX profiles_authenticated_scope_uidx;
DROP TABLE profile_identities;

COMMIT;
