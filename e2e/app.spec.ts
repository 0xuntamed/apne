import { expect, test } from '@playwright/test'

test('home loads with the seeded demo family', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Everyone, remembered.' }),
  ).toBeVisible()
  // A seeded life update proves the database is populated.
  await expect(page.getByText('Sana had a baby boy, Rayan.')).toBeVisible()
})

test('opening a person shows their computed relation', async ({ page }) => {
  await page.goto('/people')
  await page.getByPlaceholder(/Search by name/).fill('Zoya')
  await page.getByText('Zoya Khan').click()
  await expect(page).toHaveURL(/\/p\//)
  await expect(page.getByText("Your cousin's daughter")).toBeVisible()
})

test('a visit prep sheet can be created and flags never-met people', async ({
  page,
}) => {
  await page.goto('/visit/new')
  await page.getByPlaceholder('Family trip to Lahore').fill('Test trip')
  await page.locator('input[type="date"]').fill('2027-01-01')
  await page.getByRole('button', { name: "Mamu's house", exact: true }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Never met').first()).toBeVisible()
})

test('practice shows a card and reveals the answer', async ({ page }) => {
  await page.goto('/practice')
  await page.getByRole('button', { name: 'Show answer' }).click()
  await expect(page.getByRole('button', { name: 'Good' })).toBeVisible()
})
