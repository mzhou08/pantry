import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { maxDishNameLength, maxNotesLength, maxRecipeLength } from '../shared/entry';
import { checkAccountKey, ensureAccount, findAccount, validatePhoto } from './accounts';

export const uploadUrl = mutation({
  args: { accountKey: v.string() },
  returns: v.string(),
  handler: async (ctx, { accountKey }) => {
    checkAccountKey(accountKey);
    return ctx.storage.generateUploadUrl();
  },
});

export const save = mutation({
  args: {
    accountKey: v.string(),
    name: v.string(),
    recipe: v.string(),
    notes: v.optional(v.string()),
    photo: v.optional(v.id('_storage')),
  },
  returns: v.id('sessions'),
  handler: async (ctx, args) => {
    const { photo, name } = args;
    const accountId = await ensureAccount(ctx, args.accountKey);
    const recipe = args.recipe.trim();
    const notes = args.notes?.trim();
    if (recipe.length > maxRecipeLength || (notes && notes.length > maxNotesLength))
      throw new ConvexError('Shorten the recipe or notes before saving.');
    if (!name.trim() || name.length > maxDishNameLength || !recipe)
      throw new ConvexError('Check the dish name and recipe.');
    if (photo) {
      const saved = await validatePhoto(ctx, photo);
      if (saved) {
        if (saved.accountId !== accountId) throw new ConvexError('Photo unavailable.');
        return saved._id;
      }
    }
    const dish = await ctx.db
      .query('dishes')
      .withIndex('by_account_and_name', (q) => q.eq('accountId', accountId).eq('name', name))
      .unique();
    const dishId = dish?._id ?? (await ctx.db.insert('dishes', { accountId, name }));
    return ctx.db.insert('sessions', {
      accountId,
      dishId,
      recipe,
      ...(photo ? { photo } : {}),
      ...(notes ? { notes } : {}),
    });
  },
});

export const recent = query({
  returns: v.array(
    v.object({
      id: v.id('sessions'),
      name: v.optional(v.string()),
      cookedAt: v.number(),
      recipe: v.string(),
      notes: v.optional(v.string()),
      photoUrl: v.union(v.string(), v.null()),
    }),
  ),
  args: { accountKey: v.string() },
  handler: async (ctx, { accountKey }) => {
    const account = await findAccount(ctx, accountKey);
    if (!account) return [];
    const accountId = account._id;
    const sessions = await ctx.db
      .query('sessions')
      .withIndex('by_account', (q) => q.eq('accountId', accountId))
      .order('desc')
      .take(20);
    return Promise.all(
      sessions.map(async (session) => {
        const dish = await ctx.db.get('dishes', session.dishId);
        return {
          id: session._id,
          name: dish?.name,
          cookedAt: session._creationTime,
          recipe: session.recipe,
          notes: session.notes,
          photoUrl: session.photo ? await ctx.storage.getUrl(session.photo) : null,
        };
      }),
    );
  },
});
