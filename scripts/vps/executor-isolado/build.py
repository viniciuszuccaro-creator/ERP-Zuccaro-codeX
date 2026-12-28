from pathlib import Path
import hashlib

root = Path(__file__).parent
template = r'''#!/usr/bin/python3
import json
import os
import re
import subprocess
import sys

SERVICE = @SERVICE@
REVISION = @REVISION@
ALIASES = ["erp-api"] if SERVICE == "api" else []

def docker(*args):
    return subprocess.check_output(["docker", *args], text=True, timeout=25)

def inspect(name):
    return json.loads(docker("container", "inspect", name))[0]

def revision_for(container, baseline_id):
    labels = container["Config"].get("Labels") or {}
    revision = labels.get("org.opencontainers.image.revision")
    service = labels.get("erp.hml.service")
    if service == SERVICE and revision in (REVISION, @OTHER@):
        return revision
    if (container["Id"] == baseline_id and not revision and not service
            and labels.get("erp.hml.release") in (@BASE@, @BASE@[:8])):
        return @BASE@
    raise ValueError("container_identity_mismatch")

def verify(candidate, network, slots, baseline_id, expected):
    if revision_for(candidate, baseline_id) != expected:
        raise ValueError("revision_mismatch")
    endpoint = candidate["NetworkSettings"]["Networks"].get(network)
    if not endpoint:
        raise ValueError("network_mismatch")
    names = endpoint.get("Aliases") or []
    container_name = candidate["Name"].lstrip("/")
    if sorted(set(names) - {container_name, candidate["Id"][:12], *slots}) != ALIASES:
        raise ValueError("alias_mismatch")

def main():
    active_name, activation_slot, rollback_slot, network, baseline_id = sys.argv[1:]
    if not re.fullmatch(r"[0-9a-f]{64}", baseline_id):
        raise ValueError("invalid_baseline_id")
    names = (active_name, activation_slot, rollback_slot)
    if len(set(names)) != 3 or not all(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", n) for n in (*names, network)):
        raise ValueError("invalid_names")
    if os.environ.get("ERP_HML_EXPECTED_SHA") != REVISION or json.loads(os.environ["ERP_HML_ALIASES_JSON"]) != ALIASES:
        raise ValueError("request_mismatch")
    current = inspect(active_name)
    if current["Name"] != "/" + active_name:
        raise ValueError("active_name_mismatch")
    active_revision = revision_for(current, baseline_id)
    if active_revision == REVISION:
        verify(current, network, names, baseline_id, REVISION)
        if not current["State"]["Running"]:
            docker("start", current["Id"])
        return
    if active_revision != @OTHER@:
        raise ValueError("active_revision_mismatch")
    target_slot, parking_slot = @SLOTS@
    target = inspect(target_slot)
    if target["Name"] != "/" + target_slot or target["State"]["Running"]:
        raise ValueError("target_not_stopped")
    verify(target, network, names, baseline_id, REVISION)
    current_aliases = current["NetworkSettings"]["Networks"].get(network, {}).get("Aliases") or []
    if sorted(set(current_aliases) - {active_name, current["Id"][:12], *names}) != ALIASES:
        raise ValueError("active_service_mismatch")
    if current["HostConfig"]["PortBindings"] != target["HostConfig"]["PortBindings"]:
        raise ValueError("port_mismatch")
    running = current["State"]["Running"]
    parked = promoted = False
    try:
        if running:
            docker("stop", current["Id"])
        docker("rename", current["Id"], parking_slot)
        parked = True
        docker("rename", target["Id"], active_name)
        promoted = True
        docker("start", target["Id"])
        verified = inspect(active_name)
        verify(verified, network, names, baseline_id, REVISION)
        if verified["Id"] != target["Id"] or not verified["State"]["Running"]:
            raise ValueError("target_not_running")
    except Exception:
        if promoted:
            if inspect(target["Id"])["State"]["Running"]:
                docker("stop", target["Id"])
            docker("rename", target["Id"], target_slot)
        if parked:
            docker("rename", current["Id"], active_name)
        if running:
            docker("start", current["Id"])
        raise

if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, subprocess.SubprocessError, OSError) as error:
        print("HML_OPERATION_FAILED", type(error).__name__, file=sys.stderr)
        sys.exit(1)
'''
activate = 'aabbdf099c369b47f3e1ee7cc272c5c064fe03b9'
restore = '283178ab0b7eafb0609ebc630be11601546eaa0a'
entries = []
for service in ('api', 'web'):
    for operation, rev, other, slots in (
        ('activate', activate, restore, 'activation_slot, rollback_slot'),
        ('restore', restore, activate, 'rollback_slot, activation_slot'),
    ):
        name = f'{operation}-{service}'
        path = root / name
        path.write_text(template.replace('@SERVICE@', repr(service)).replace('@REVISION@', repr(rev)).replace('@OTHER@', repr(other)).replace('@SLOTS@', slots).replace('@BASE@', repr(restore)))
        path.chmod(0o755)
        entries.append(f'{hashlib.sha256(path.read_bytes()).hexdigest()}  {name}')
(root / 'SHA256SUMS').write_text('\n'.join(entries) + '\n')
