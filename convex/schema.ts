import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  accounts: defineTable({
    accountKey: v.string(),
    userId: v.id('users'),
  }).index('by_key', ['accountKey']),
  users: defineTable({
    displayName: v.optional(v.string()),
  }),
  dishes: defineTable({
    accountId: v.id('accounts'),
    name: v.string(),
  }).index('by_account_and_name', ['accountId', 'name']),
  sessions: defineTable({
    accountId: v.id('accounts'),
    dishId: v.id('dishes'),
    photo: v.optional(v.id('_storage')),
    recipe: v.string(),
    notes: v.optional(v.string()),
  })
    .index('by_account', ['accountId'])
    .index('by_photo', ['photo']),
});
