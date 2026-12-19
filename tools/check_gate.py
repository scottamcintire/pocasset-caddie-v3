#!/usr/bin/env python3
"""Refuse to publish a multi-course build that has not passed the personalization release gate.

    python3 -I tools/check_gate.py <build folder>      # exit 0 only if GATE.json is present, passed, and matches every file

The gate itself lives in the private platform repo (ai-caddie-platform tests/personalization/release_gate.sh, docs/RELEASE_GATE.md):
it runs the golden recommendation tests against Pocasset v5.16.0, the player-profile integrity tests and this repo's
multi-course suites, then writes GATE.json with a digest of the build. Any change to the build after the gate (even one
byte) invalidates the stamp. Publishing step (docs/RELEASE_GATE.md): run this immediately before `git push HEAD:gh-pages`.
"""
import hashlib, json, os, sys


def digest(d):
    h = hashlib.sha256()
    for dp, dn, fn in os.walk(d):
        dn.sort()
        for f in sorted(fn):
            rel = os.path.relpath(os.path.join(dp, f), d).replace(os.sep, '/')
            if rel == 'GATE.json':
                continue
            h.update(rel.encode()); h.update(hashlib.sha256(open(os.path.join(dp, f), 'rb').read()).digest())
    return h.hexdigest()


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    d = sys.argv[1]
    p = os.path.join(d, 'GATE.json')
    if not os.path.exists(p):
        sys.exit('NOT PUBLISHABLE: no GATE.json (run the release gate first)')
    g = json.load(open(p))
    if not g.get('passed'):
        sys.exit('NOT PUBLISHABLE: gate did not pass')
    if g.get('digest') != digest(d):
        sys.exit('NOT PUBLISHABLE: the build changed after the gate ran (re-run the gate)')
    print('gate OK: %s (%s, platform %s)' % (d, g.get('at'), (g.get('platform_commit') or '')[:7]))


if __name__ == '__main__':
    main()
