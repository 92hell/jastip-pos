import { expect, test } from "@playwright/test";
import { expectAccessible, signInAsDemo } from "./support";

test("a missing page says so in her language, inside the app, with a way back", async ({ page }) => {
  await signInAsDemo(page);

  await page.goto("/id/orders/999999");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Halaman tidak ditemukan");
  await expect(page.getByRole("link", { name: "Ke beranda" })).toHaveAttribute("href", "/id/dashboard");
  await expect(page.getByRole("link", { name: "Langsung ke isi" })).toBeAttached();
  await expectAccessible(page, "not found (id)");

  const response = await page.goto("/en/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await page.getByRole("link", { name: "Go to the dashboard" }).click();
  await expect(page).toHaveURL(/\/en\/dashboard$/);
});

test("a page that fails to load says so in her language and can be tried again", async ({ page }) => {
  await signInAsDemo(page);

  // An order number too large for the database makes the page fail: the simplest real server error to reach.
  await page.goto("/id/orders/99999999999");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ada yang tidak beres");
  await expect(page.getByRole("button", { name: "Coba lagi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ke beranda" })).toBeVisible();
  await expectAccessible(page, "error (id)");

  await page.goto("/en/orders/99999999999");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Something went wrong");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Something went wrong");
  await page.getByRole("link", { name: "Go to the dashboard" }).click();
  await expect(page).toHaveURL(/\/en\/dashboard$/);
});
