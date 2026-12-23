/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import schema from '../convex/schema';
import { recipeLink } from '../shared/entry';

const modules = import.meta.glob('../convex/**/*.ts');
const accountKey = '87654321-aaaa-4bbb-8ccc-123456789012';
const otherKey = '87654321-aaaa-4bbb-8ccc-123456789013';
const entry = { accountKey, name: 'Nasi Goreng', recipe: 'https://example.org/recipe' };

test('a device key is required and reading an empty cookbook creates no account', async () => {
  const t = convexTest(schema, modules);
  await expect(t.query(api.cookbook.recent, { accountKey: '' })).rejects.toThrow(/key/);
  await expect(t.mutation(api.cookbook.uploadUrl, { accountKey: 'bad' })).rejects.toThrow(/key/);
  expect(await t.query(api.cookbook.recent, { accountKey })).toEqual([]);
  expect(await t.run((ctx) => ctx.db.query('accounts').first())).toBeNull();
});

test('sessions without photos stay distinct alongside a photo of the same dish', async () => {
  const t = convexTest(schema, modules);
  const first = await t.mutation(api.cookbook.save, entry);
  const second = await t.mutation(api.cookbook.save, entry);
  expect(second).not.toBe(first);
  const photo = await t.run((ctx) => ctx.storage.store(new Blob(['test'], { type: 'image/jpeg' })));
  const third = await t.mutation(api.cookbook.save, { ...entry, photo });
  const rows = await t.query(api.cookbook.recent, { accountKey });
  expect(rows).toMatchObject([
    { id: third, photoUrl: expect.any(String) },
    { id: second, photoUrl: null, name: entry.name, recipe: entry.recipe },
    { id: first, photoUrl: null, name: entry.name, recipe: entry.recipe },
  ]);
  expect(await t.run((ctx) => ctx.db.query('dishes').take(2))).toHaveLength(1);
});

test('repeat cooking preserves both recipes, retries are idempotent and cookbooks stay separate', async () => {
  const t = convexTest(schema, modules);
  const photo = () => t.run((ctx) => ctx.storage.store(new Blob(['test'], { type: 'image/jpeg' })));
  const first = { ...entry, photo: await photo() };
  await t.mutation(api.cookbook.save, first);
  await t.mutation(api.cookbook.save, first);
  const recipe = 'https://example.org/second';
  await t.mutation(api.cookbook.save, {
    ...entry,
    recipe,
    photo: await photo(),
  });
  const rows = await t.query(api.cookbook.recent, { accountKey });
  expect(rows.map((row) => row.recipe)).toEqual([recipe, entry.recipe]);
  expect(rows.every((row) => row.name === entry.name && row.photoUrl)).toBe(true);
  expect(await t.run((ctx) => ctx.db.query('dishes').take(2))).toHaveLength(1);
  expect(await t.query(api.cookbook.recent, { accountKey: otherKey })).toEqual([]);
  await expect(t.mutation(api.cookbook.save, { ...first, accountKey: otherKey })).rejects.toThrow();
});

test('recipes and notes preserve line breaks and stay with their cooking session', async () => {
  const t = convexTest(schema, modules);
  const photo = () => t.run((ctx) => ctx.storage.store(new Blob(['test'], { type: 'image/jpeg' })));
  const recipe = 'Fry garlic.\nAdd rice.';
  const notes = 'More chili next time.\nTry lime.';
  await t.mutation(api.cookbook.save, { ...entry, photo: await photo() });
  await t.mutation(api.cookbook.save, { ...entry, recipe, notes, photo: await photo() });
  const [latest, earlier] = await t.query(api.cookbook.recent, { accountKey });
  expect(latest).toMatchObject({ recipe, notes });
  expect(earlier.notes).toBeUndefined();
  expect(recipeLink(earlier.recipe)).toBe(entry.recipe);
  expect(recipeLink(latest.recipe)).toBeNull();
  expect(recipeLink('https://example.org/recipe\nAdd more spice')).toBeNull();
  expect(recipeLink('javascript:alert(1)')).toBeNull();
});

test('blank recipes, blank names and non-images do not create dishes', async () => {
  const t = convexTest(schema, modules);
  const photo = await t.run((ctx) => ctx.storage.store(new Blob(['text'], { type: 'text/plain' })));
  await expect(t.mutation(api.cookbook.save, { ...entry, recipe: '  ' })).rejects.toThrow(/recipe/);
  await expect(t.mutation(api.cookbook.save, { ...entry, name: ' ' })).rejects.toThrow(/dish/);
  await expect(t.mutation(api.cookbook.save, { ...entry, photo })).rejects.toThrow(/image/);
  expect(await t.run((ctx) => ctx.db.query('dishes').first())).toBeNull();
});

test('each account has a separate profile and owns its dishes and sessions, even for identical dish names', async () => {
  const t = convexTest(schema, modules);
  for (const key of [accountKey, accountKey, otherKey]) {
    await t.mutation(api.cookbook.save, { ...entry, accountKey: key });
  }
  const { accounts, users, dishes, sessions } = await t.run(async (ctx) => ({
    accounts: await ctx.db.query('accounts').take(3),
    users: await ctx.db.query('users').take(3),
    dishes: await ctx.db.query('dishes').take(3),
    sessions: await ctx.db.query('sessions').take(4),
  }));
  expect(accounts).toHaveLength(2);
  expect(users).toHaveLength(2);
  expect(dishes).toHaveLength(2);
  expect(sessions).toHaveLength(3);
  expect(new Set(accounts.map((a) => a.userId))).toEqual(new Set(users.map((u) => u._id)));
  for (const account of accounts) {
    const dish = dishes.find((d) => d.accountId === account._id);
    expect(dish).toBeDefined();
    const owned = sessions.filter((s) => s.accountId === account._id);
    expect(owned.every((s) => s.dishId === dish?._id)).toBe(true);
    const recent = await t.query(api.cookbook.recent, { accountKey: account.accountKey });
    expect(new Set(recent.map((r) => r.id))).toEqual(new Set(owned.map((s) => s._id)));
  }
});

test('dish matching preserves capitalization and spacing exactly', async () => {
  const t = convexTest(schema, modules);
  const names = ['Nasi Goreng', 'nasi goreng', 'Nasi  Goreng', ' Nasi Goreng '];
  for (const name of names) {
    await t.mutation(api.cookbook.save, { ...entry, name });
  }
  const dishes = await t.run((ctx) => ctx.db.query('dishes').take(5));
  expect(dishes.map((dish) => dish.name).sort()).toEqual([...names].sort());
});
