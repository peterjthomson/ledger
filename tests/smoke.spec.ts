import { test, expect, _electron as electron } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { electronTestEnv } from './electron-test-env'

test('opens a disposable Git repository and displays its branch in Focus mode', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'ledger-smoke-'))
  const repo = path.join(root, 'repo')
  const profile = path.join(root, 'profile')
  mkdirSync(repo)
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' })
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined
  try {
    git('init', '-b', 'main')
    git('-c', 'user.name=Ledger Smoke', '-c', 'user.email=smoke@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-m', 'Initial commit')
    git('branch', 'smoke-feature')
    app = await electron.launch({
      args: [path.join(__dirname, '../out/main/main.js'), `--user-data-dir=${profile}`, `--repo=${repo}`],
      env: electronTestEnv({ LEDGER_SETTINGS_PATH: path.join(root, 'settings.json'), LEDGER_MOCK_OPENROUTER: '1' }),
    })
    const page = await app.firstWindow()
    await expect(page.getByTestId('main-content')).toBeVisible({ timeout: 20000 })
    await page.getByTestId('view-toggle-focus').click()
    await expect(page.getByTestId('canvas-layout-focus')).toBeVisible()
    await expect(page.getByTestId('sidebar-section-branches').getByText('smoke-feature')).toBeVisible({ timeout: 10000 })
  } finally {
    await app?.close()
    rmSync(root, { recursive: true, force: true })
  }
})
