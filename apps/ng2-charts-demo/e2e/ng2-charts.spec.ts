import { test, expect } from '@playwright/test';

test(`navigate to main Demo page and check info`, async ({ page }) => {
  const topBarSelector = 'mat-toolbar';
  const mainContentSelector = 'main';
  await page.goto('/');

  // wait for animations to finish
  await expect(page.locator(topBarSelector)).toBeVisible();

  await expect(page.locator(topBarSelector)).toHaveScreenshot();

  return expect(page.locator(mainContentSelector)).toBeVisible();
});

test('bar legend clicks update the status without another pointer event', async ({
  page,
}) => {
  await page.goto('/bar');
  const canvas = page.locator('app-bar-chart canvas');
  const status = page.locator('app-bar-chart output');
  await expect(canvas).toBeVisible();
  // The two legend entries are centered above the plot.
  const center = await canvas.evaluate((element) => element.clientWidth / 2);
  const position = { x: center - 45, y: 16 };
  await canvas.click({ position });
  await expect(status).toHaveText('Series A is hidden.');
  await canvas.click({ position });
  await expect(status).toHaveText('Series A is visible.');
});

test('pie controls keep the chart working with a top or left legend', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // Angular reports exceptions from click handlers through ErrorHandler.
    if (message.type() === 'error' && message.text().startsWith('ERROR')) {
      errors.push(message.text());
    }
  });
  await page.goto('/pie');
  const canvas = page.locator('app-pie-chart canvas');
  const expectDrawing = () =>
    expect
      .poll(() =>
        canvas.evaluate((element: HTMLCanvasElement) => {
          const pixels = element
            .getContext('2d')
            ?.getImageData(0, 0, element.width, element.height);
          return pixels?.data.some((value) => value !== 0);
        }),
      )
      .toBe(true);
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click();

  await expectDrawing();
  for (const position of ['top', 'left']) {
    if (position === 'left') await click('Change Legend Position');
    await click('Toggle Legend');
    await click('Toggle Legend');
    await click('Change Labels');
    await click('Change Labels');
    await click('Add Slice');
    await click('Remove Slice');
    await expectDrawing();
    expect(errors).toEqual([]);
  }
});

test('app-bubble-chart', async ({ page }) => {
  await page.goto('/bubble');
  const canvas = page.locator('app-bubble-chart canvas');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveScreenshot();

  const image = () =>
    canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  const initial = await image();
  await page.getByRole('button', { name: 'Update' }).click();
  await expect.poll(async () => (await image()) !== initial).toBe(true);
});

const componentsArray = [
  { url: '/line', selector: 'app-line-chart' },
  { url: '/bar', selector: 'app-bar-chart' },
  { url: '/doughnut', selector: 'app-doughnut-chart' },
  { url: '/radar', selector: 'app-radar-chart' },
  { url: '/pie', selector: 'app-pie-chart' },
  { url: '/polar-area', selector: 'app-polar-area-chart' },
  { url: '/scatter', selector: 'app-scatter-chart' },
  { url: '/dynamic', selector: 'app-dynamic-chart' },
  { url: '/financial', selector: 'app-financial-chart' },
];

componentsArray.forEach((component) => {
  test(`${component.selector}`, async ({ page }) => {
    await page.goto(component.url);
    // wait for animations to finish
    await expect(page.locator(component.selector + ' canvas')).toBeVisible();

    return expect(
      page.locator(component.selector + ' canvas'),
    ).toHaveScreenshot();
  });
});
