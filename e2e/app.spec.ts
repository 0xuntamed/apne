import { expect, test, type Page } from '@playwright/test'

/** The demo visit is three days after this. */
const START = '2026-12-22T10:00:00'

async function openDemo(page: Page) {
  await page.clock.setFixedTime(new Date(START))
  await page.goto('/')
  await page.getByRole('button', { name: /made-up family/ }).click()
  await expect(page.getByRole('link', { name: 'Islamabad in 3 days' })).toBeVisible()
}

async function on(page: Page, day: string) {
  await page.clock.setFixedTime(new Date(`${day}T18:00:00`))
  await page.goto('/')
}

test('a new user starts with their own name and adds someone', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Your name').fill('Thara')
  await page.getByRole('button', { name: 'Begin' }).click()
  await page.getByRole('link', { name: 'Add someone' }).click()

  await page.getByLabel('First name').fill('Meher')
  await page.getByLabel('Relation').selectOption('sibling')
  await page.getByLabel('He, she or they').selectOption('She')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByRole('heading', { name: 'Meher' })).toBeVisible()
  await expect(page.getByText('Your sister.')).toBeVisible()
})

test('an ordinary day asks about one person, then stops', async ({ page }) => {
  await openDemo(page)
  await page.getByRole('button', { name: 'Show the name' }).click()
  await page.getByRole('button', { name: 'I knew it' }).click()
  await expect(page.getByText('That’s all for today.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('That’s all for today.')).toBeVisible()
})

test('a visit goes from the evening before to the way home', async ({ page }) => {
  await openDemo(page)

  await on(page, '2026-12-24')
  await expect(page.getByRole('heading', { name: 'Islamabad, tomorrow' })).toBeVisible()
  await expect(page.getByText('Shaheen', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Show the name' }).first().click()
  await expect(page.getByRole('button', { name: 'Shaheen' })).toBeVisible()

  await on(page, '2026-12-25')
  await page.getByRole('button', { name: 'Rayan' }).click()
  await expect(page.getByText(/haven’t met/)).toHaveCount(0)

  await on(page, '2026-12-26')
  await page.getByRole('button', { name: 'Sana' }).click()
  await page.getByRole('button', { name: 'Rayan' }).click()
  await page.getByRole('button', { name: 'Just two' }).click()

  await page.getByLabel('What’s new').fill('Omar married Hira')
  await page.getByRole('button', { name: 'Add this' }).click()
  await expect(page.getByText('Omar is married to Hira.')).toBeVisible()
  await page.getByRole('button', { name: 'Keep it' }).click()
  await page.getByRole('button', { name: 'That’s everything' }).click()
  await expect(page.getByText(/You saw Sana and Rayan\./)).toBeVisible()

  await page.getByRole('link', { name: 'Everyone' }).click()
  await page.getByRole('link', { name: /^Hira/ }).click()
  await expect(page.getByText('Omar’s spouse.')).toBeVisible()
  await expect(page.getByText('You haven’t met them yet.')).toBeVisible()
  await page.goto('/everyone')
  await page.getByRole('link', { name: /^Rayan/ }).click()
  await expect(page.getByText('You last saw him on 25 Dec 2026.')).toBeVisible()
})

test('a photo added to someone shows on the evening before', async ({ page }) => {
  await openDemo(page)
  await page.goto('/everyone')
  await page.getByRole('link', { name: /^Omar/ }).click()
  await page.getByLabel('Add a photo').setInputFiles({
    name: 'omar.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    ),
  })
  await expect(page.getByRole('img', { name: /Omar/ })).toBeVisible()
  await on(page, '2026-12-24')
  await expect(page.locator('main img')).toHaveCount(1)
})

test('news can be taken back', async ({ page }) => {
  await openDemo(page)
  await page.getByRole('link', { name: 'Heard some news?' }).click()
  await page.getByLabel('What’s new').fill('Sana had a girl, Inaya')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Keep it' }).click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0)
  await page.goto('/everyone')
  await page.getByLabel('Find someone').fill('Inaya')
  await expect(page.getByRole('link', { name: /^Inaya/ })).toHaveCount(0)
})

test('a visit can be planned', async ({ page }) => {
  await openDemo(page)
  await page.goto('/visit/new')
  await page.getByLabel('Place').fill('Lahore')
  await page.getByLabel('Day', { exact: true }).fill('2027-01-01')
  await page.getByRole('button', { name: /Mamu's house/ }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Lahore, in 10 days' })).toBeVisible()
  await expect(page.getByText(/You haven’t met/).first()).toBeVisible()
})

test('the app lock hides everything until the PIN is entered', async ({ page }) => {
  await openDemo(page)
  await page.goto('/settings')
  await page.getByLabel('PIN, at least 4 digits').fill('4826')
  await page.getByRole('button', { name: 'Turn on the PIN' }).click()
  await page.getByRole('button', { name: 'Lock now' }).click()
  await page.getByLabel('Your PIN').fill('1111')
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('Your PIN').fill('4826')
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
})
