import { expect, test } from "@playwright/test"

test("English landing page simulates live topology recovery, interconnected micro-widgets, and Python studio", async ({ page }) => {
  await page.goto("/?lang=en&theme=dark")

  await expect(page.locator("html")).toHaveAttribute("lang", "en-US")
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(
    page.getByRole("heading", {
      name: "Self-hosted console for your infrastructure and Python ops tools.",
      level: 1,
    }),
  ).toBeVisible()

  await expect(page.getByRole("link", { name: "Full console demo", exact: true })).toHaveAttribute(
    "href",
    "https://demo.reliaforge.dev/",
  )
  await expect(page.getByText("docker pull ghcr.io/reliaforge/reliaforge:latest")).toBeVisible()

  // Trigger incident simulation -> click allowlisted restart -> verify SQLite audit #4822
  await page.getByTestId("simulate-incident").click()
  const restartBtn = page.getByRole("button", { name: "Run allowlisted restart" })
  if (await restartBtn.isVisible()) {
    await restartBtn.click()
  }
  await expect(page.getByText(/#4822/)).toBeVisible({ timeout: 5000 })

  // Toggle theme to light mode
  await page.getByTestId("theme-toggle").click()
  await expect(page.locator("html")).not.toHaveClass(/dark/)

  // Tap interconnected Argo CD, Observability, Docker Compose, Edge Health, and Storage micro-widgets
  await expect(
    page.getByRole("heading", { name: "Nine built-in plugins. Tap any widget to try." }),
  ).toBeVisible()
  await expect(page.getByText("Hubble eBPF · Prom · Loki")).toBeVisible()
  await expect(page.getByText("PVE SMART + vzdump SLA · OK")).toBeVisible()
  await page.getByTestId("widget-argo-sync").click()
  await expect(page.getByText("#4822").first()).toBeVisible()
  await page.getByTestId("widget-alert-silence").click()
  await expect(page.getByText("#4823")).toBeVisible()
  await page.getByTestId("widget-docker-restart").click()
  await expect(page.getByText("#4824")).toBeVisible()
  await expect(page.getByText("docker.restart")).toBeVisible()
  await page.getByTestId("widget-edge-probe").click()
  await expect(page.getByText("#4825")).toBeVisible()
  await expect(page.getByText("edge_health.probe_now")).toBeVisible()
  await page.getByTestId("widget-storage-check").click()
  await expect(page.getByText("#4826")).toBeVisible()
  await expect(page.getByText("storage.check_now")).toBeVisible()

  // Interact with live Python Plugin Studio (runbook.py + workspace.tsx)
  await page.getByRole("tab", { name: "runbook.py" }).click()
  await expect(page.getByText(/RunbookRegistry/).first()).toBeVisible()
  await expect(page.getByText(/@runbooks\.action/).first()).toBeVisible()
  await expect(page.getByText(/dns\.lookup_compare/).first()).toBeVisible()
  await page.getByRole("tab", { name: "workspace.tsx" }).click()
  await expect(page.getByText(/DataTable/).first()).toBeVisible()
  await page.getByRole("button", { name: "Verify" }).first().click()
  await expect(page.getByText(/action=owner\.verify/)).toBeVisible()
})

test("Chinese landing page renders localized copy and light mode cleanly", async ({ page }) => {
  await page.goto("/?lang=zh&theme=light")

  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(page.locator("html")).not.toHaveClass(/dark/)
  await expect(
    page.getByRole("heading", { name: "自托管的基础设施与运维工具台。", level: 1 }),
  ).toBeVisible()
  await expect(page.getByRole("link", { name: "全屏控制台演示", exact: true })).toHaveAttribute(
    "href",
    "https://demo.reliaforge.dev/?lang=zh",
  )
})

test("language and theme switchers work without horizontal overflow on desktop and mobile", async ({ page }) => {
  await page.goto("/?lang=en&theme=light")
  await page.getByRole("radio", { name: "中文" }).click()
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(
    page.getByRole("heading", { name: "自托管的基础设施与运维工具台。", level: 1 }),
  ).toBeVisible()

  await page.getByTestId("theme-toggle").click()
  await expect(page.locator("html")).toHaveClass(/dark/)

  const sizes = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(sizes.scrollWidth).toBeLessThanOrEqual(sizes.clientWidth)
})

test("renders inline Signal Anvil SVG brand mark without invert filter across light and dark themes", async ({
  page,
  request,
}) => {
  await page.goto("/?lang=en&theme=dark")

  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/favicon.svg")
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("type", "image/svg+xml")
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/mark.png")
  await expect(page.locator('img[src*="mark.png"]')).toHaveCount(0)

  const headerMark = page.locator('header a[href="#"] svg.brand-mark')
  const footerMark = page.locator('footer a[href="#"] svg.brand-mark')
  const topologyMark = page.locator("#console svg.brand-mark")

  for (const mark of [headerMark, footerMark, topologyMark]) {
    await expect(mark).toBeVisible()
    await expect(mark).toHaveAttribute("viewBox", "0 0 32 32")
    await expect(mark.locator('rect[fill="#10b981"]')).toHaveCount(1)
  }

  const readBrandStyles = async () =>
    page.evaluate(() => {
      const read = (selector: string) => {
        const svg = document.querySelector(selector)
        if (!svg) return null
        const rect = svg.querySelector("rect")
        const svgStyle = getComputedStyle(svg)
        const rectStyle = rect ? getComputedStyle(rect) : null
        return {
          filter: svgStyle.filter,
          color: svgStyle.color,
          rectFill: rectStyle?.fill ?? null,
        }
      }
      return {
        header: read('header a[href="#"] svg.brand-mark'),
        footer: read('footer a[href="#"] svg.brand-mark'),
      }
    })

  const darkStyles = await readBrandStyles()
  expect(darkStyles.header).toEqual({
    filter: "none",
    color: "rgb(241, 245, 249)",
    rectFill: "rgb(16, 185, 129)",
  })
  expect(darkStyles.footer).toEqual({
    filter: "none",
    color: "rgb(241, 245, 249)",
    rectFill: "rgb(16, 185, 129)",
  })

  await page.getByTestId("theme-toggle").click()
  await expect(page.locator("html")).not.toHaveClass(/dark/)

  const lightStyles = await readBrandStyles()
  expect(lightStyles.header).toEqual({
    filter: "none",
    color: "rgb(15, 23, 42)",
    rectFill: "rgb(16, 185, 129)",
  })
  expect(lightStyles.footer).toEqual({
    filter: "none",
    color: "rgb(15, 23, 42)",
    rectFill: "rgb(16, 185, 129)",
  })

  for (const assetPath of ["/favicon.svg", "/mark.svg", "/mark.png", "/og-preview.png"]) {
    const res = await request.get(assetPath)
    expect(res.status()).toBe(200)
  }
})
