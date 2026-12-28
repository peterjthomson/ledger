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


test('macOS Window menu recreates the closed main window and restores its IPC', async () => {
  test.skip(process.platform !== 'darwin', 'macOS native menu')
  const root = mkdtempSync(path.join(tmpdir(), 'ledger-reopen-'))
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined
  try {
    app = await electron.launch({
      args: [path.join(__dirname, '../out/main/main.js'), `--user-data-dir=${path.join(root, 'profile')}`],
      env: electronTestEnv({ LEDGER_SETTINGS_PATH: path.join(root, 'settings.json'), LEDGER_MOCK_OPENROUTER: '1' }),
    })
    const first = await app.firstWindow()
    await expect(first.getByText('Welcome to Ledger')).toBeVisible()
    expect(await first.evaluate(() => window.conveyor.window.windowInit())).toMatchObject({ platform: 'darwin' })
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
    await expect.poll(() => app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(0)
    const reopenedPromise = app.waitForEvent('window')
    await app.evaluate(({ Menu }) => {
      const item = Menu.getApplicationMenu()?.getMenuItemById('reopen-main-window')
      if (!item) throw new Error('Missing native Show Ledger Window menu item')
      item.click({}, null, null)
    })
    const reopened = await reopenedPromise
    await expect(reopened.getByText('Welcome to Ledger')).toBeVisible()
    expect(await reopened.evaluate(() => window.conveyor.window.windowInit())).toMatchObject({ platform: 'darwin' })
    await app.evaluate(({ BrowserWindow, Menu }) => {
      Menu.getApplicationMenu()?.getMenuItemById('reopen-main-window')?.click({}, null, null)
      if (BrowserWindow.getAllWindows().length !== 1) throw new Error('Show Ledger Window duplicated the main window')
    })
  } finally {
    await app?.close()
    rmSync(root, { recursive: true, force: true })
  }
})
