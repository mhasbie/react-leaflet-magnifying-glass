import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	const pageErrors = [];
	page.on('pageerror', (error) => pageErrors.push(error.message));
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Magnifying glass fixture' })).toBeVisible();
	await expect(page.locator('.leaflet-container')).toBeVisible();
	test.info().annotations.push({ type: 'pageErrors', description: pageErrors.join('\n') });
});

const toggleButton = (page) => page.locator('.leaflet-control-magnifying-glass');
const glassWrapper = (page) => page.locator('.leaflet-magnifying-glass');

test('places a separate magnifying glass button in the topleft corner', async ({ page }) => {
	await expect(toggleButton(page)).toHaveCount(1);
	await expect(page.locator('.leaflet-top.leaflet-left > .leaflet-bar > .leaflet-control-magnifying-glass')).toBeVisible();
	// The button is not grouped into the zoom control.
	await expect(page.locator('.leaflet-control-zoom .leaflet-control-magnifying-glass')).toHaveCount(0);
});

test('injects the component CSS at runtime from the built bundle', async ({ page }) => {
	const css = await page.evaluate(() => {
		const styles = document.head.querySelectorAll('style[data-react-leaflet-magnifying-glass]');
		return [...styles].map((style) => style.textContent).join('\n');
	});
	expect(css).toContain('.leaflet-magnifying-glass');
	expect(css).toContain('.leaflet-control-magnifying-glass');
});

test('toggles the magnifying glass on button click', async ({ page }) => {
	await expect(glassWrapper(page)).toHaveCount(0);

	await toggleButton(page).click();
	await expect(glassWrapper(page)).toBeVisible();

	await toggleButton(page).click();
	await expect(glassWrapper(page)).toHaveCount(0);
});

test('shows cloned map layers inside the glass at the zoom offset', async ({ page }) => {
	await toggleButton(page).click();
	await expect(glassWrapper(page)).toBeVisible();

	// Cloned tile layer renders tiles inside the glass mini-map.
	await expect.poll(async () => await glassWrapper(page).locator('img.leaflet-tile').count())
		.toBeGreaterThan(0);

	const zooms = await page.evaluate(() => ({
		main: window.__map.getZoom(),
		glass: window.__mgRef.current.magnifyingGlass.getMap().getZoom(),
	}));
	expect(zooms.glass).toBe(zooms.main + 3);

	const clonedKinds = await page.evaluate(() => {
		const layers = window.__mgRef.current.magnifyingGlass.options.layers;
		return {
			tiles: layers.some((layer) => layer instanceof L.TileLayer),
			marker: layers.some((layer) => layer instanceof L.Marker),
			polygon: layers.some((layer) => layer instanceof L.Polygon),
			includesGlassItself: layers.some((layer) => layer.options.isMagnifyingGlassLayer),
		};
	});
	expect(clonedKinds).toEqual({ tiles: true, marker: true, polygon: true, includesGlassItself: false });
});

test('follows the mouse over the map', async ({ page }) => {
	await toggleButton(page).click();
	await expect(glassWrapper(page)).toBeVisible();

	const box = await page.locator('.map').boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	const first = await glassWrapper(page).evaluate((element) => ({
		left: element.style.left,
		top: element.style.top,
	}));

	await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2 + 100);
	await expect.poll(async () => await glassWrapper(page).evaluate((element) => element.style.left))
		.not.toBe(first.left);
	const second = await glassWrapper(page).evaluate((element) => ({
		left: element.style.left,
		top: element.style.top,
	}));
	expect(second.top).not.toBe(first.top);
});

test('clones layers added after mount into the active glass', async ({ page }) => {
	await toggleButton(page).click();
	await expect(glassWrapper(page)).toBeVisible();

	const before = await page.evaluate(() =>
		window.__mgRef.current.magnifyingGlass.options.layers.length);

	await page.getByRole('button', { name: 'Toggle extra marker' }).click();

	await expect.poll(async () => await page.evaluate(() =>
		window.__mgRef.current.magnifyingGlass.options.layers.length))
		.toBe(before + 1);
	await expect.poll(async () => await page.evaluate(() =>
		window.__mgRef.current.magnifyingGlass.options.layers
			.filter((layer) => layer instanceof L.Marker).length))
		.toBe(2);
});

test('mirrors ImageOverlay bounds changes into the glass (issue #1)', async ({ page }) => {
	await toggleButton(page).click();
	await expect(glassWrapper(page)).toBeVisible();

	const cloneBounds = () => page.evaluate(() => {
		const clone = window.__mgRef.current.magnifyingGlass.options.layers
			.find((layer) => layer instanceof L.ImageOverlay);
		const bounds = clone.getBounds();
		return [[bounds.getSouth(), bounds.getWest()], [bounds.getNorth(), bounds.getEast()]];
	});

	await expect.poll(cloneBounds).toEqual([[-1, -1], [1, 1]]);

	await page.getByRole('button', { name: 'Shift overlay bounds' }).click();

	await expect.poll(cloneBounds).toEqual([[-1, -0.5], [1.5, 1]]);
	// The cloned overlay is rendered inside the glass mini-map.
	await expect.poll(async () => await glassWrapper(page).locator('img.leaflet-image-layer').count())
		.toBeGreaterThan(0);
});
