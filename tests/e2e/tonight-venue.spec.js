// Tonight's venue menu: "Add venue…" adds a venue where it is needed (R37, R40).
import { test, expect } from '@playwright/test';
import { openApp, readStore, openScope } from './helpers.js';
import { venueSelect } from './helpers-find.js';

test.describe('Tonight: add a venue', () => {
  test('R40: Add venue… in the venue menu adds a venue and makes it tonight\'s', async ({ page }) => {
    await openApp(page);
    await openScope(page, 'Tonight');

    // With no venues there is nothing to manage: Overall, then Add venue….
    await expect(venueSelect(page).locator('option')).toHaveText(['Overall', 'Add venue…']);
    const form = page.getByRole('form', { name: 'Add a venue' });
    await expect(form).toHaveCount(0);

    // Choosing it opens a form under the top line; the menu still shows Overall.
    await venueSelect(page).selectOption({ label: 'Add venue…' });
    await expect(form).toBeVisible();
    await expect(venueSelect(page)).toHaveValue('');
    const name = form.getByLabel('Venue name');
    await expect(name).toBeFocused();

    // An empty name is refused in place; Cancel adds nothing.
    await form.getByRole('button', { name: 'Add venue', exact: true }).click();
    await expect(form.getByRole('alert')).toHaveText('Enter a venue name.');
    await form.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(form).toHaveCount(0);
    expect(await readStore(page, 'venues')).toHaveLength(0);

    // Added, it is the venue chosen, and it is remembered.
    await venueSelect(page).selectOption({ label: 'Add venue…' });
    await name.fill('  Viking Lounge ');
    await form.getByRole('button', { name: 'Add venue', exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Viking Lounge' }))
      .toHaveText('Added “Viking Lounge”. It is tonight\'s venue.');
    const [venue] = await readStore(page, 'venues');
    expect(venue.name).toBe('Viking Lounge');
    await expect(venueSelect(page)).toHaveValue(String(venue.id));
    await expect(venueSelect(page).locator('option')).toHaveText(['Viking Lounge', 'Overall', 'Add venue…', 'Manage venues…']);
    await expect.poll(async () => (await readStore(page, 'meta')).find((r) => r.key === 'findVenueId')?.value).toBe(venue.id);

    // The same name again is refused, whatever its case.
    await venueSelect(page).selectOption({ label: 'Add venue…' });
    await name.fill('viking lounge');
    await name.press('Enter');
    await expect(form.getByRole('alert')).toHaveText('There is already a venue called “Viking Lounge”.');
    expect(await readStore(page, 'venues')).toHaveLength(1);

    // Picking a venue in the menu closes the form.
    await venueSelect(page).selectOption({ label: 'Overall' });
    await expect(form).toHaveCount(0);
    await expect(venueSelect(page)).toHaveValue('');
  });
});
