import { expect, test } from '@playwright/test'

test('operator access authorizes a sync and expires on reload', async ({ page }) => {
  await page.route('**/api/v1/meta', async route => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...await response.json(), mutation_authentication: 'operator_token' } })
  })
  await page.route('**/api/v1/repositories/sync', async route => {
    if (route.request().headers()['x-repopulse-token'] === 'fixture-operator') {
      await route.continue()
    } else {
      await route.fulfill({ status: 401, json: { detail: 'Operator authorization is required' } })
    }
  })
  await page.goto('/settings')
  const sync = page.getByRole('button', { name: 'Sync catalog now' })
  await sync.click()
  await expect(page.getByRole('alert')).toContainText('Operator access')
  await page.getByRole('button', { name: 'Operator access' }).click()
  const dialog = page.getByRole('dialog', { name: 'Operator access' })
  await dialog.getByLabel('Operator token').fill('fixture-operator')
  await dialog.getByRole('button', { name: 'Use token' }).click()
  await sync.click()
  await expect(page.getByRole('status')).toContainText('synchronized')
  await page.reload()
  await sync.click()
  await expect(page.getByRole('alert')).toContainText('Operator access')
})
