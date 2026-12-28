import contextlib
import copy
import io
import json
import os
import runpy
import sys
import unittest

BASE = '283178ab0b7eafb0609ebc630be11601546eaa0a'
NEXT = 'aabbdf099c369b47f3e1ee7cc272c5c064fe03b9'

class IsolatedTest(unittest.TestCase):
    def setUp(self):
        self.state = {}
        self.fail_start = None
        for service in ('api', 'web'):
            for revision, name, running in ((BASE, service, True), (NEXT, service+'-candidate', False)):
                aliases = ['erp-api'] if service == 'api' else []
                key = ('a' if service == 'api' else 'b') * 24 + revision
                self.state[key] = dict(Id=key, Name='/'+name, State={'Running':running},
                    Config={'Labels':{'org.opencontainers.image.revision':revision, 'erp.hml.service':service}},
                    HostConfig={'PortBindings':{service:[]}}, NetworkSettings={'Networks':{'teste':{'Aliases':aliases}}})

    def docker(self, *args):
        operation, *rest = args
        if operation == 'container':
            key = rest[1]
            result = next(v for v in self.state.values() if v['Id']==key or v['Name']=='/'+key)
            return json.dumps([result])
        target = self.state[rest[0]]
        if operation == 'rename':
            if any(v['Name']=='/'+rest[1] for v in self.state.values()):
                raise ValueError('slot_in_use')
            target['Name'] = '/'+rest[1]
        elif operation == 'start':
            if self.fail_start == target['Id']:
                raise ValueError('simulated_failure')
            target['State']['Running'] = True
        elif operation == 'stop':
            target['State']['Running'] = False
        else:
            raise AssertionError(args)

    def invoke(self, command, service, revision, aliases=None):
        function = runpy.run_path(command)['main']
        function.__globals__['docker'] = self.docker
        original = sys.argv
        old = os.environ.copy()
        try:
            sys.argv = [command, service, service+'-candidate', service+'-baseline', 'teste', ('a' if service == 'api' else 'b') * 24 + BASE]
            os.environ['ERP_HML_EXPECTED_SHA'] = revision
            os.environ['ERP_HML_ALIASES_JSON'] = json.dumps(aliases if aliases is not None else ['erp-api'] if service=='api' else [])
            function()
        finally:
            sys.argv = original
            os.environ.clear()
            os.environ.update(old)

    def test_pair_returns_to_baseline(self):
        for service in ('api', 'web'):
            baseline = self.state[('a' if service == 'api' else 'b') * 24 + BASE]
            baseline['Config']['Labels'] = {'erp.hml.release':BASE[:8]}
            other = 'web' if service == 'api' else 'api'
            untouched = copy.deepcopy({k:v for k,v in self.state.items() if v['Name'].startswith('/'+other)})
            self.invoke('activate-'+service, service, NEXT)
            self.assertEqual(self.state[('a' if service == 'api' else 'b') * 24 + NEXT]['Name'], '/'+service)
            self.invoke('restore-'+service, service, BASE)
            self.assertTrue(self.state[('a' if service == 'api' else 'b') * 24 + BASE]['State']['Running'])
            self.assertEqual(self.state[('a' if service == 'api' else 'b') * 24 + BASE]['Name'], '/'+service)
            self.assertEqual({k:v for k,v in self.state.items() if v['Name'].startswith('/'+other)}, untouched)

    def test_reject_sha_or_alias_before_changes(self):
        original = copy.deepcopy(self.state)
        for revision, aliases in ((BASE, ['erp-api']), (NEXT, [])):
            with self.assertRaises(ValueError):
                self.invoke('activate-api', 'api', revision, aliases)
            self.assertEqual(self.state, original)

    def test_reject_legacy_release_on_unpinned_id(self):
        active = self.state['a'*24+BASE]
        active['Id'] = 'c'*64
        active['Config']['Labels'] = {'erp.hml.release':BASE[:8]}
        original = copy.deepcopy(self.state)
        with self.assertRaises(ValueError):
            self.invoke('activate-api', 'api', NEXT)
        self.assertEqual(self.state, original)

    def test_failed_start_restores_original(self):
        original = copy.deepcopy(self.state)
        self.fail_start = 'a'*24+NEXT
        with self.assertRaises(ValueError):
            self.invoke('activate-api', 'api', NEXT)
        self.assertEqual(self.state, original)

if __name__ == '__main__':
    unittest.main()
