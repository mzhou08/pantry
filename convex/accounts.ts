import { ConvexError } from 'convex/values';
import { maxPhotoBytes } from '../shared/entry';
import type { Id } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';

export function checkAccountKey(accountKey: string) {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(accountKey))
    throw new ConvexError('Invalid account key.');
}

export async function findAccount(ctx: QueryCtx, accountKey: string) {
  checkAccountKey(accountKey);
  return await ctx.db
    .query('accounts')
    .withIndex('by_key', (q) => q.eq('accountKey', accountKey))
    .unique();
}

export async function ensureAccount(ctx: MutationCtx, accountKey: string) {
  const account = await findAccount(ctx, accountKey);
  if (account) return account._id;
  const userId = await ctx.db.insert('users', {});
  return await ctx.db.insert('accounts', { accountKey, userId });
}

export async function validatePhoto(ctx: QueryCtx, photo: Id<'_storage'>) {
  const file = await ctx.db.system.get('_storage', photo);
  if (!file?.contentType?.startsWith('image/') || !file.size || file.size > maxPhotoBytes) {
    throw new ConvexError('Choose an image up to 15 MB.');
  }
  return await ctx.db
    .query('sessions')
    .withIndex('by_photo', (q) => q.eq('photo', photo))
    .unique();
}
