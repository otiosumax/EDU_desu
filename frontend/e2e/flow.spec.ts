import { expect, test } from '@playwright/test'

test('сквозной сценарий: вход, расписание, замечание, версии, экспорт', async ({ page }) => {
  // 1. Без сессии данные не показываются: глубокий линк уводит на вход
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()

  // 2. Вход
  await page.getByLabel('Логин').fill('admin')
  await page.getByLabel('Пароль').fill('cobalt-demo-2026')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByRole('heading', { name: 'Программы' })).toBeVisible()

  // 3. Программа и её утверждённая структура
  await page.getByRole('link', { name: 'Прикладная информатика' }).click()
  await expect(page.getByRole('heading', { name: 'Прикладная информатика' })).toBeVisible()

  // 4. Расписание уже построено: сетка и статус solver'а
  await page.getByRole('link', { name: 'Расписание' }).click()
  await expect(page.getByRole('grid', { name: 'Сетка занятий' })).toBeVisible()
  await expect(page.getByText('Оптимальное решение')).toBeVisible()

  // 5. Замечание превращается в правило и перестраивает расписание
  await page.getByLabel('Замечание к расписанию').fill('Иванов недоступен в понедельник, пара 1')
  await page.getByRole('button', { name: 'Разобрать' }).click()
  await expect(page.getByText('Распознано')).toBeVisible()
  await page.getByRole('button', { name: 'Подтвердить' }).click()

  // Пока задача идёт, показан прогресс; после — снова форма замечания
  await expect(page.getByText('Перестраиваем расписание')).toBeVisible()
  await expect(page.getByText('Перестраиваем расписание')).toBeHidden({ timeout: 25_000 })
  await expect(page.getByLabel('Замечание к расписанию')).toBeVisible()

  // 6. Версии: их две, различия показывают перемещения
  await page.getByRole('link', { name: 'Версии' }).click()
  await expect(page.getByRole('heading', { name: 'Версии', exact: true })).toBeVisible()

  const checks = page.locator('.versions__check input')
  await expect(checks).toHaveCount(2)
  await checks.nth(0).check()
  await checks.nth(1).check()
  await expect(page.locator('.diff--moved').first()).toBeVisible()

  // 7. Экспорт отдаёт файл
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'XLSX' }).first().click()
  const file = await download
  expect(file.suggestedFilename()).toBe('schedule.xlsx')
})
