import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

test('multi-company candidate preserves profile ids, scoped uniqueness and global email ownership', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const actor = id(1);
  const identity = id(2);
  const group = id(3);
  const companyA = id(4);
  const companyB = id(5);
  const otherIdentity = id(6);
  await db.exec(`
    CREATE TABLE profiles (
      id uuid PRIMARY KEY, auth_user_id uuid UNIQUE, email text NOT NULL, group_id uuid, empresa_id uuid
    );
    CREATE UNIQUE INDEX idx_profiles_email_lower ON profiles ((lower(email)));
    CREATE TABLE profile_references (profile_id uuid NOT NULL REFERENCES profiles(id));
  `);
  const insert = (profileId: string, principal: string | null, email: string, company: string | null) =>
    db.query('INSERT INTO profiles VALUES ($1, $2, $3, $4, $5)', [profileId, principal, email, group, company]);
  await insert(actor, identity, 'Operator@Example.invalid', companyA);
  await insert(id(7), null, 'placeholder@example.invalid', companyA);
  await db.query('INSERT INTO profile_references VALUES ($1)', [actor]);

  await db.exec(await readFile(new URL('../schema-candidates/profile_identity_multiempresa.sql', import.meta.url), 'utf8'));

  assert.deepEqual((await db.query('SELECT profile_id FROM profile_references')).rows, [{ profile_id: actor }]);
  await insert(id(8), identity, 'operator@example.invalid', companyB);
  await insert(id(9), identity, 'operator@example.invalid', null);
  await assert.rejects(insert(id(10), identity, 'operator@example.invalid', companyB), /profiles_authenticated_scope_uidx/);
  await assert.rejects(insert(id(11), identity, 'operator@example.invalid', null), /profiles_authenticated_scope_uidx/);
  await assert.rejects(insert(id(12), identity, 'different@example.invalid', id(20)), /profiles_identity_email_fk/);
  await assert.rejects(db.query('INSERT INTO profile_identities VALUES ($1, $2)', [`auth:${otherIdentity}`, 'operator@example.invalid']), /email_normalized_key/);
  await assert.rejects(db.query('INSERT INTO profile_identities VALUES ($1, $2)', [`auth:${otherIdentity}`, 'placeholder@example.invalid']), /email_normalized_key/);
  await assert.rejects(insert(id(13), otherIdentity, 'operator@example.invalid', companyB), /profiles_identity_email_fk/);

  const memberships = await db.query('SELECT id FROM profiles WHERE auth_user_id = $1 ORDER BY id', [identity]);
  assert.deepEqual(memberships.rows, [{ id: actor }, { id: id(8) }, { id: id(9) }]);
});
