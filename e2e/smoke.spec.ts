import { expect, test } from '@playwright/test';

test('smoke: home -> topic -> golden question -> diagram player -> search', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /See how Java works/i })
  ).toBeVisible();

  // Navigate to JVM-001 golden question
  await page.goto(
    '/q/JVM-001/what-is-the-jvm-is-java-compiled-or-interpreted-jdk-vs-jre-vs-jvm'
  );
  await expect(
    page.getByRole('heading', { name: /What is the JVM/i })
  ).toBeVisible();

  // Short answer visible by default, toggle to Deep dive
  await expect(page.getByText(/TL;DR One-Liner/i)).toBeVisible();
  await page.getByRole('tab', { name: /Deep dive/i }).click();
  await expect(
    page.getByRole('heading', { name: /Why the JVM Exists/i })
  ).toBeVisible();

  // Step diagram player forward
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByText(/Step 1\//i)).toBeVisible();

  // Search route
  await page.goto('/search');
  await page.getByPlaceholder(/Search questions/i).fill('DispatcherServlet');
  await expect(page.getByText('WEB-001')).toBeVisible();
});
