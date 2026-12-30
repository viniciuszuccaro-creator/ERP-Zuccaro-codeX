import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationFilter, visibleNotifications } from '../src/components/notificationScope.js';

test('notification reads always select a group and require a company in company scope', () => {
  assert.equal(notificationFilter({ scopeType: 'grupo' }), null);
  assert.equal(notificationFilter({ scopeType: 'empresa', groupId: 'g1' }), null);
  assert.deepEqual(notificationFilter({ scopeType: 'grupo', groupId: 'g1' }), { group_id: 'g1' });
  assert.deepEqual(notificationFilter({ scopeType: 'empresa', groupId: 'g1', empresaId: 'e1' }), { group_id: 'g1', empresa_id: 'e1' });
});

test('notification display excludes other groups, companies, recipients and unscoped records', () => {
  const scope = { group_id: 'g1', empresa_id: 'e1' };
  const user = { id: 'user1', email: 'actor@example.invalid' };
  const { email } = user;
  const row = (id, fields = {}) => ({ id, ...scope, destinatario_email: email, ...fields });
  const rows = [
    row('mine'), row('general', { destinatario_email: null }), row('other', { destinatario_email: 'another@example.invalid' }),
    row('other-user', { usuario_id: 'user2' }), row('archived', { arquivada: true }), row('other-group', { group_id: 'g2' }),
    row('other-company', { empresa_id: 'e2' }), row('unscoped', { group_id: null }),
  ];
  assert.deepEqual(visibleNotifications(rows, scope, user).map(item => item.id), ['mine', 'general']);
  assert.deepEqual(visibleNotifications(rows, null, user), []);
  assert.deepEqual(visibleNotifications(rows, scope, { id: user.id }), []);
});
