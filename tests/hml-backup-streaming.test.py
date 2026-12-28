"""Synthetic transport and checksum tests; no database or credentials required."""
import hashlib
import importlib.util
import io
import os
import pathlib
import threading
import tracemalloc
import types
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('backup', pathlib.Path('scripts/vps/hml-backup.py'))
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)


class StreamingProof(unittest.TestCase):
    def test_backup_space_reports_deficit_without_reducing_reserve(self):
        for recovery_bytes, minimum in (
            (0, 20 * 1024**3 + 256 * 1024**2 + 1),
            (3 * 1024**3, 23 * 1024**3 + 1),
        ):
            with self.subTest(recovery_bytes=recovery_bytes):
                usage = types.SimpleNamespace(free=minimum - 1)
                with patch.object(backup.shutil, 'disk_usage', return_value=usage):
                    with self.assertRaisesRegex(
                        RuntimeError,
                        f'^RECOVERY_SPACE_RESERVE free_bytes={minimum - 1} '
                        f'minimum_bytes={minimum} deficit_bytes=1$',
                    ):
                        backup.require_backup_space('.', 'RECOVERY_SPACE_RESERVE', recovery_bytes)
                    usage.free = minimum
                    backup.require_backup_space('.', 'RECOVERY_SPACE_RESERVE', recovery_bytes)

    def test_capacity_reads_logical_size_from_the_configured_database(self):
        config = {'database': 'erp_test'}
        with patch.object(backup, 'Database') as database, patch.object(
            backup.shutil, 'disk_usage', return_value=types.SimpleNamespace(free=22 * 1024**3)
        ):
            database.return_value.sql.return_value = str(1024**3)
            result = backup.inspect_capacity(config, pathlib.Path('.'))
        database.assert_called_once_with(config)
        database.return_value.sql.assert_called_once_with(
            'erp_test', 'SELECT pg_database_size(current_database())'
        )
        self.assertEqual(result, {
            'database_bytes': 1024**3,
            'free_bytes': 22 * 1024**3,
            'minimum_bytes': 23 * 1024**3 + 1,
            'deficit_bytes': 1024**3 + 1,
        })

    def test_snapshot_wait_covers_the_server_deadline(self):
        self.assertGreater(backup.SNAPSHOT_STATEMENT_SECONDS, 30)
        self.assertGreater(backup.SNAPSHOT_READ_SECONDS, backup.SNAPSHOT_STATEMENT_SECONDS)
        self.assertLess(backup.SNAPSHOT_READ_SECONDS, 120)
        stream = types.SimpleNamespace(stdin=io.BytesIO(), stdout=io.BytesIO())
        db = types.SimpleNamespace(args=lambda *_: [], password='synthetic', c={'database': 'erp_test'})
        with patch.object(backup.subprocess, 'Popen', return_value=stream):
            with patch.object(backup.Snapshot, 'line', return_value=b'A-B-1'):
                snapshot = backup.Snapshot(db)
        self.assertEqual(snapshot.token, 'A-B-1')
        self.assertIn(f"statement_timeout='{backup.SNAPSHOT_STATEMENT_SECONDS}s'".encode(), stream.stdin.getvalue())

    def test_snapshot_reports_settings_used_for_historical_proofs(self):
        snap = backup.Snapshot.__new__(backup.Snapshot)
        with patch.object(snap, 'query', return_value='{"timeZone":"UTC","collation":"C"}') as query:
            self.assertEqual(snap.proof_session(), {'timeZone': 'UTC', 'collation': 'C'})
        sql = query.call_args.args[0]
        self.assertIn("current_setting('TimeZone')", sql)
        self.assertIn('d.datcollate', sql)
        self.assertIn('d.datname = current_database()', sql)

    def test_historical_array_and_empty_checksums(self):
        rows = [b'{"a": null}', '{"a": "á, 001"}'.encode(), b'{"a": [true, 1.20]}']
        expected = hashlib.md5(b'[' + b', '.join(rows) + b']', usedforsecurity=False).hexdigest()
        self.assertEqual(backup.row_proof(iter(rows)), {'count': 3, 'content': expected})
        self.assertEqual(backup.row_proof(iter([])), {'count': 0, 'content': hashlib.md5(b'null', usedforsecurity=False).hexdigest()})
        with self.assertRaisesRegex(RuntimeError, 'ROW_INVALID'):
            backup.row_proof(iter([b'ERROR: incomplete response']))
        with self.assertRaisesRegex(RuntimeError, 'TABLE_IDENTIFIER'):
            backup.table_rows_query('hml_test', 'x;drop table y')

    def test_large_iterator_does_not_materialize(self):
        row = b'{"value":"' + b'x' * 4096 + b'"}'
        tracemalloc.start()
        result = backup.row_proof(row for _ in range(10000))
        _, peak = tracemalloc.get_traced_memory()
        tracemalloc.stop()
        self.assertEqual(result['count'], 10000)
        self.assertLess(peak, 1024 * 1024)

    def transport(self, payload):
        reader, writer = os.pipe()
        snapshot = backup.Snapshot.__new__(backup.Snapshot)
        snapshot.buffer = bytearray()
        snapshot.process = types.SimpleNamespace(stdin=io.BytesIO(), stdout=os.fdopen(reader, 'rb', buffering=0))
        def send():
            try:
                # Arbitrary chunks may split UTF-8 and line boundaries.
                for start in range(0, len(payload), 3):
                    os.write(writer, payload[start:start + 3])
            finally:
                os.close(writer)
        thread = threading.Thread(target=send)
        thread.start()
        return snapshot, thread

    def test_marker_and_buffered_following_line(self):
        row = '{"value": "á"}'.encode()
        snapshot, thread = self.transport(row + b'\nERP_PROOF_fixed\nTAIL\n')
        try:
            with patch.object(backup.uuid, 'uuid4', return_value=types.SimpleNamespace(hex='fixed')):
                self.assertEqual(list(snapshot.rows('SELECT synthetic')), [row])
            self.assertEqual(snapshot.line(), b'TAIL')
        finally:
            snapshot.process.stdout.close()
            thread.join(timeout=2)
        self.assertFalse(thread.is_alive())

    def test_eof_without_marker_is_not_empty_success(self):
        snapshot, thread = self.transport(b'{"value": 1}\n')
        try:
            with self.assertRaisesRegex(RuntimeError, 'SNAPSHOT_READ_FAILED'):
                list(snapshot.rows('SELECT synthetic'))
        finally:
            snapshot.process.stdout.close()
            thread.join(timeout=2)
        self.assertFalse(thread.is_alive())


if __name__ == '__main__':
    unittest.main()
