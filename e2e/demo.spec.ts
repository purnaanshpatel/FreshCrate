/**
 * End-to-end tests: the two-minute demo path and the spec's acceptance list,
 * run in a real browser against the real app.
 */
import { expect, test, type Page } from "@playwright/test";

const URGENCY: Record<string, number> = { "can-wait": 0, "sell-soon": 1, "sell-now": 2, "check-crate": 3 };
const DEMO_LABEL = "Demo data. Patch accuracy not yet tested.";

/** Crates in on-screen order, with their status. */
async function board(page: Page) {
  await expect(page.getByTestId("crate-card").first()).toBeVisible();
  return page.getByTestId("crate-card").evaluateAll((els) =>
    els.map((e) => ({ id: e.getAttribute("data-crate")!, status: e.getAttribute("data-status")! })),
  );
}

const offset = (page: Page) => page.getByTestId("time-offset");
const temp = (page: Page) => page.getByTestId("temp-value");

async function openMandi(page: Page) {
  await page.goto("/mandi");
  await expect(page.getByTestId("crate-card")).toHaveCount(8);
}

function expectNoLessUrgent(before: { id: string; status: string }[], after: { id: string; status: string }[]) {
  for (const b of before) {
    const a = after.find((x) => x.id === b.id)!;
    expect(URGENCY[a.status], `${b.id}: ${b.status} → ${a.status}`).toBeGreaterThanOrEqual(URGENCY[b.status]);
  }
}

test.describe("Home and the A-versus-B guess", () => {
  test("picking A reveals that B sells first, with the reason", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(DEMO_LABEL).first()).toBeVisible();
    await page.getByRole("button", { name: /^A\b/ }).click();
    const reveal = page.getByText(/Sell crate B first/);
    await expect(reveal).toBeVisible();
    await expect(page.getByText(/First in, first out gets this wrong/)).toBeVisible();
    await page.getByRole("link", { name: /See the full mandi/ }).click();
    await expect(page).toHaveURL(/\/mandi$/);
    await expect(page.getByTestId("crate-card")).toHaveCount(8);
  });
});

test.describe("Crate board", () => {
  test("ranks the eight demo crates as the worked cases say", async ({ page }) => {
    await openMandi(page);
    const order = await board(page);
    expect(order.map((c) => c.id)).toEqual(["F", "D", "C", "B", "G", "E", "A", "H"]);
    expect(order.find((c) => c.id === "F")!.status).toBe("check-crate");
    expect(order.find((c) => c.id === "D")!.status).toBe("sell-now");
    expect(order.find((c) => c.id === "B")!.status).toBe("sell-soon");
    expect(order.find((c) => c.id === "A")!.status).toBe("can-wait");
    // B ranks above A even though A arrived first
    const ids = order.map((c) => c.id);
    expect(ids.indexOf("B")).toBeLessThan(ids.indexOf("A"));
    await expect(page.getByText(DEMO_LABEL).first()).toBeVisible();
  });

  test("moving time forward 12 hours reorders crates and never lowers urgency", async ({ page }) => {
    await openMandi(page);
    const before = await board(page);
    await page.getByRole("button", { name: "+12 hours" }).click();
    await expect(offset(page)).toHaveText("+12 h");
    const after = await board(page);
    expectNoLessUrgent(before, after);
    expect(after.find((c) => c.id === "B")!.status).toBe("sell-now");
    expect(after.map((c) => c.status)).not.toEqual(before.map((c) => c.status));
  });

  test("every step of the time slider keeps urgency the same or higher", async ({ page }) => {
    await openMandi(page);
    let prev = await board(page);
    for (const h of [6, 18, 30, 48]) {
      await page.getByLabel("Time").fill(String(h));
      await expect(offset(page)).toHaveText(`+${h} h`);
      await expect(page.getByTestId("crate-card")).toHaveCount(8);
      const next = await board(page);
      expectNoLessUrgent(prev, next);
      prev = next;
    }
  });

  test("making the mandi hotter never makes a crate less urgent", async ({ page }) => {
    await openMandi(page);
    await page.getByRole("button", { name: "+12 hours" }).click();
    const recorded = await board(page);
    await page.getByLabel("Mandi temperature").fill("45");
    await expect(temp(page)).toHaveText("45 °C");
    const hot = await board(page);
    expectNoLessUrgent(recorded, hot);
    await page.getByRole("button", { name: /Use recorded temperatures/ }).click();
    await expect(temp(page)).toHaveText("As recorded");
  });

  test("crop filter, empty states and reset", async ({ page }) => {
    await openMandi(page);
    await page.getByRole("button", { name: /Banana/ }).click();
    await expect(page.getByTestId("crate-card")).toHaveCount(2);
    expect((await board(page)).map((c) => c.id).sort()).toEqual(["F", "G"]);

    await page.getByRole("button", { name: "Remove all" }).click();
    await expect(page.getByText("No crates in the mandi")).toBeVisible();
    await page.getByRole("button", { name: "Load demo mandi" }).click();
    await expect(page.getByTestId("crate-card")).toHaveCount(8);
  });

  test("a filter with no matches offers to clear it", async ({ page }) => {
    for (const id of ["F", "G"]) {
      await page.goto(`/mandi/${id}`);
      await page.getByRole("button", { name: "Mark sold" }).click();
      await expect(page.getByText(/is marked sold/)).toBeVisible();
    }
    await page.goto("/mandi");
    await page.getByRole("button", { name: /Banana/ }).click();
    await expect(page.getByText("No bananas in this list")).toBeVisible();
    await page.getByRole("button", { name: "Clear filter" }).click();
    await expect(page.getByTestId("crate-card")).toHaveCount(6);
  });

  test("“Why?” opens the reasons in plain words", async ({ page }) => {
    await openMandi(page);
    const d = page.locator('[data-crate="D"]');
    await d.getByRole("button", { name: /Why\?/ }).click();
    await expect(d.getByText("30 hours in crate")).toBeVisible();
    await expect(d.getByText(/Cabbage disc purple/)).toBeVisible();
  });
});

test.describe("Patch reader", () => {
  test("a strong reading makes crate A more urgent, and it is saved", async ({ page }) => {
    await page.goto("/mandi/A");
    await expect(page.getByRole("heading", { name: /Crate A/ })).toBeVisible();
    await page.getByRole("button", { name: "Read this patch" }).click();

    const save = page.getByRole("button", { name: "Save reading" });
    await expect(save).toBeDisabled();

    await page.getByRole("group", { name: /Red cabbage disc/ }).getByRole("button", { name: "Purple" }).click();
    await page.getByRole("group", { name: /Purple beads/ }).getByRole("button", { name: "Brown" }).click();
    await page.getByRole("group", { name: /heat strip/ }).getByRole("button", { name: "Spread", exact: true }).click();
    await page.getByRole("group", { name: /control disc/ }).getByRole("button", { name: "Same" }).click();

    // 27% from time and heat + 40% patch cap = 67% → Sell soon
    await expect(page.getByText("67% ·", { exact: false })).toBeVisible();
    await save.click();
    await expect(page.getByRole("status")).toContainText("Status changed from Can wait to Sell soon");

    await page.reload();
    await page.goto("/mandi");
    expect((await board(page)).find((c) => c.id === "A")!.status).toBe("sell-soon");
  });

  test("“Not sure” on any dot sends the crate to Check crate", async ({ page }) => {
    await page.goto("/mandi/H");
    await page.getByRole("button", { name: "Read this patch" }).click();
    await page.getByRole("group", { name: /Red cabbage disc/ }).getByRole("button", { name: "Not sure" }).click();
    await page.getByRole("group", { name: /Purple beads/ }).getByRole("button", { name: "Purple" }).click();
    await page.getByRole("group", { name: /heat strip/ }).getByRole("button", { name: "Not spread" }).click();
    await page.getByRole("group", { name: /control disc/ }).getByRole("button", { name: "Same" }).click();
    await page.getByRole("button", { name: "Save reading" }).click();
    await page.goto("/mandi");
    const order = await board(page);
    expect(order.find((c) => c.id === "H")!.status).toBe("check-crate");
  });
});

test.describe("One language setting, in the header", () => {
  test("there is exactly one language control, and it changes cards and read-aloud", async ({ page }) => {
    await openMandi(page);
    await expect(page.getByRole("combobox")).toHaveCount(1);

    await page.getByLabel(/Language for crate cards/).selectOption("hi");
    await expect(page.locator('[data-crate="D"]')).toContainText("अभी बेचें");
    await expect(page.locator('[data-crate="D"]')).toContainText("टमाटर");

    await page.getByRole("button", { name: /Read top 3 aloud/ }).click();
    await expect(page.locator("ol[lang=hi] li").first()).toContainText("बेचने से पहले Crate F");

    // remembered after reload and on other pages
    await page.reload();
    await expect(page.locator('[data-crate="D"]')).toContainText("अभी बेचें");
    await page.goto("/mandi/D");
    await expect(page.getByText("अभी बेचें").first()).toBeVisible();
  });
});

test.describe("Screen, voice and assistant give the same order", () => {
  test("read-aloud and assistant name the board's top three, in order", async ({ page }) => {
    await openMandi(page);
    await page.getByRole("button", { name: "+12 hours" }).click();
    await expect(offset(page)).toHaveText("+12 h");
    await expect(page.getByTestId("crate-card")).toHaveCount(8);
    const top3 = (await board(page)).slice(0, 3).map((c) => `Crate ${c.id}`);

    await page.getByRole("button", { name: /Read top 3 aloud/ }).click();
    const spoken = await page.locator("ol[lang=en] li").allTextContents();
    expect(spoken.map((l) => l.match(/Crate [A-H]/)![0])).toEqual(top3);

    await page.getByRole("button", { name: "Ask FreshCrate" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Which crate should I sell first?" }).click();
    const answer = await page.getByRole("dialog").getByText(/Here is the current order/).textContent();
    const named = [...answer!.matchAll(/Crate [A-H]/g)].map((m) => m[0]);
    expect(named).toEqual(top3);
  });
});

test.describe("Assistant switched off or unavailable", () => {
  test("suggested questions still answer, and free text falls back politely", async ({ page }) => {
    await page.route("**/api/assistant", (route) => route.fulfill({ status: 503, json: { fallback: true } }));
    await page.goto("/");
    await page.getByRole("button", { name: "Ask FreshCrate" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Does it really work?" }).click();
    await expect(dialog.getByText(/Not proven yet/)).toBeVisible();

    await dialog.getByLabel("Your question").fill("Is mango safe to eat?");
    await dialog.getByRole("button", { name: "Send" }).click();
    await expect(dialog.getByText(/can’t answer free questions right now/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("“What if it gets hotter?” turns the mandi up 5 °C", async ({ page }) => {
    await openMandi(page);
    await page.getByRole("button", { name: "Ask FreshCrate" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "What if it gets hotter?" }).click();
    await dialog.getByRole("button", { name: "Make it 5 °C hotter" }).click();
    await expect(page.getByText(/\d+ °C/, { exact: false }).first()).toBeVisible();
    await expect(dialog.getByText(/the mandi is now \d+ °C/)).toBeVisible();
  });
});

test.describe("Keyboard", () => {
  test("the demo controls work without a mouse", async ({ page }) => {
    await openMandi(page);
    await page.getByLabel("Time").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(offset(page)).toHaveText("+2 h");
    await page.getByRole("button", { name: "+12 hours" }).focus();
    await page.keyboard.press("Enter");
    await expect(offset(page)).toHaveText("+14 h");
    await expect(page.getByTestId("crate-card")).toHaveCount(8);
    await page.locator('[data-crate="B"]').getByRole("button", { name: /Why\?/ }).focus();
    await page.keyboard.press("Enter");
    // B has been in the crate 20 + 14 = 34 hours on the demo clock
    await expect(page.locator('[data-crate="B"]').getByText("34 hours in crate")).toBeVisible();
  });
});

test.describe("Links and navigation", () => {
  const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
  const scrollDown = async (page: Page, px: number) => {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), px);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(px / 2);
  };

  test("the FreshCrate logo on the home page scrolls back to the top", async ({ page }) => {
    await page.goto("/");
    await scrollDown(page, 2500);
    await page.getByRole("link", { name: "FreshCrate home" }).click();
    await expect.poll(() => scrollY(page)).toBe(0);
    await expect(page).toHaveURL("/");
  });

  test("the logo also clears an old #section from the address", async ({ page }) => {
    await page.goto("/#guess");
    await page.getByRole("link", { name: "FreshCrate home" }).click();
    await expect.poll(() => scrollY(page)).toBe(0);
    await expect(page).toHaveURL("/");
  });

  test("the menu item for the page you are on scrolls back to the top", async ({ page }) => {
    await page.goto("/science");
    await scrollDown(page, 1500);
    await page.locator("header").getByRole("link", { name: "Science" }).click();
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test("a new page opens at the very top, from the header and the footer", async ({ page }) => {
    await page.goto("/science");
    await scrollDown(page, 1500);
    await page.locator("header").getByRole("link", { name: "Impact" }).click();
    await expect(page).toHaveURL("/impact");
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.locator("footer").getByRole("link", { name: "Evidence" }).click();
    await expect(page).toHaveURL("/evidence");
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test("Back returns to where you were, not the top", async ({ page }) => {
    await page.goto("/science");
    await scrollDown(page, 1500);
    const before = await scrollY(page);
    await page.locator("footer").getByRole("link", { name: "Impact" }).click();
    await expect(page).toHaveURL("/impact");
    await page.goBack();
    await expect(page).toHaveURL("/science");
    await expect.poll(() => scrollY(page)).toBeGreaterThan(before - 200);
  });

  test("refreshing a page keeps your place instead of jumping to the top", async ({ page }) => {
    await page.goto("/science");
    await page.waitForLoadState("networkidle");
    await scrollDown(page, 1200);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    expect(await scrollY(page)).toBeGreaterThan(600);
  });

  test("“Play the 30-second guess” lands on the guess, below the sticky header", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Play the 30-second guess" }).click();
    await expect(page).toHaveURL("/#guess");
    await expect
      .poll(async () => {
        const headerBottom = await page.locator("header").evaluate((h) => h.getBoundingClientRect().bottom);
        const top = await page.locator("#guess").evaluate((g) => g.getBoundingClientRect().top);
        return top >= headerBottom - 1 && top < 200;
      })
      .toBe(true);
  });

  test("“Skip to content” moves keyboard focus to the main content", async ({ page }) => {
    await page.goto("/impact");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });

  test("every internal link on every page leads somewhere real", async ({ page, request }) => {
    const seen = new Set<string>();
    for (const path of ["/", "/mandi", "/mandi/A", "/science", "/impact", "/evidence", "/team"]) {
      await page.goto(path);
      await expect(page.locator("main")).not.toBeEmpty();
      const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      for (const href of hrefs) {
        const url = new URL(href);
        if (url.origin !== new URL(page.url()).origin) continue;
        if (url.hash && url.hash !== "#main") {
          // In-page links must point at an element that exists.
          if (url.pathname === new URL(page.url()).pathname) {
            await expect(page.locator(url.hash), `${path} → ${url.hash}`).toHaveCount(1);
          }
        }
        if (seen.has(url.pathname)) continue;
        seen.add(url.pathname);
        const res = await request.get(url.pathname);
        expect(res.status(), `${path} links to ${url.pathname}`).toBeLessThan(400);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(7);
  });

  test("a mistyped address shows a friendly page with a way back", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This crate is not in the mandi" })).toBeVisible();
    await page.getByRole("link", { name: "Go to the home page" }).click();
    await expect(page).toHaveURL("/");
  });

  test("a crate that does not exist explains itself and links back", async ({ page }) => {
    await page.goto("/mandi/NOPE");
    await expect(page.getByRole("heading", { name: "This crate is not in the mandi" })).toBeVisible();
    await page.getByRole("link", { name: "Back to the mandi" }).click();
    await expect(page).toHaveURL("/mandi");
  });
});

test.describe("Phone at 360 px @phone", () => {
  for (const path of ["/", "/mandi", "/mandi/B", "/science", "/impact", "/evidence", "/team"]) {
    test(`${path} fits without sideways scrolling @phone`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test("phone menu: tapping the page you are on closes the menu and goes to the top @phone", async ({ page }) => {
    await page.goto("/team");
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator("#mobile-nav").getByRole("link", { name: "Team" }).click();
    await expect(page.locator("#mobile-nav")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(0);
  });

  test("menu opens and every demo screen shows the demo label @phone", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator("#mobile-nav").getByRole("link", { name: "Try the mandi" }).click();
    await expect(page.getByTestId("crate-card")).toHaveCount(8);
    for (const path of ["/", "/mandi", "/mandi/B", "/science", "/impact", "/evidence"]) {
      await page.goto(path);
      await expect(page.getByText(DEMO_LABEL).first()).toBeVisible();
    }
  });
});
