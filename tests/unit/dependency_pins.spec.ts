import { readFile } from 'node:fs/promises'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'

type PackageJson = {
  resolutions?: Record<string, string>
}

const PATCHED = [
  { name: 'axios', minimum: '1.23.0', resolution: '^1.23.0' },
  { name: 'domutils', minimum: '4.1.2', resolution: '^4.1.2' },
  { name: 'es-toolkit', minimum: '1.54.0', resolution: '^1.54.0' },
  { name: 'dom-serializer', minimum: '3.2.0' },
] as const

function parseVersion(version: string): [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version)
  if (!match) {
    throw new Error(`Unrecognised version: ${version}`)
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function isAtLeast(version: string, minimum: string): boolean {
  const left = parseVersion(version)
  const right = parseVersion(minimum)
  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) return left[i] > right[i]
  }
  return true
}

function lockedVersions(lockfile: string, name: string): string[] {
  const versions = new Set<string>()
  const pattern = new RegExp(`resolution: "${name}@npm:([^"]+)"`, 'g')
  for (const match of lockfile.matchAll(pattern)) {
    versions.add(match[1])
  }
  return [...versions]
}

async function installedVersion(name: string): Promise<string> {
  const raw = await readFile(app.makePath('node_modules', name, 'package.json'), 'utf8')
  return (JSON.parse(raw) as { version: string }).version
}

test.group('Patched dependency pins', () => {
  test('package.json resolutions keep the high-severity transitives patched', async ({
    assert,
  }) => {
    const pkg = JSON.parse(await readFile(app.makePath('package.json'), 'utf8')) as PackageJson

    for (const pin of PATCHED) {
      if (!('resolution' in pin)) continue
      assert.equal(pkg.resolutions?.[pin.name], pin.resolution)
    }
  })

  test('the lockfile and installed copies are at or above the patched versions', async ({
    assert,
  }) => {
    const lockfile = await readFile(app.makePath('yarn.lock'), 'utf8')

    for (const pin of PATCHED) {
      const locked = lockedVersions(lockfile, pin.name)
      assert.isAbove(locked.length, 0, `${pin.name} is missing from yarn.lock`)
      for (const version of locked) {
        assert.isTrue(
          isAtLeast(version, pin.minimum),
          `${pin.name}@${version} is below ${pin.minimum}`
        )
      }

      const installed = await installedVersion(pin.name)
      assert.isTrue(
        isAtLeast(installed, pin.minimum),
        `installed ${pin.name}@${installed} is below ${pin.minimum}`
      )
    }
  })
})
