
async function resolveUser(ctx, fallbackToAuthor = true) {
  const mentioned = ctx.message?.mentions.users.first();
  if (mentioned) return mentioned;

  const id = ctx.args[0]?.replace(/[<@!>]/g, '');
  if (id && /^\d{17,20}$/.test(id)) {
    const user = await ctx.client.users.fetch(id).catch(() => null);
    if (user) return user;
  }
  return fallbackToAuthor ? ctx.author : null;
}

async function resolveMember(ctx, fallbackToAuthor = false) {
  if (!ctx.guild) return null;
  const user = await resolveUser(ctx, fallbackToAuthor);
  if (!user) return null;
  return ctx.guild.members.fetch(user.id).catch(() => null);
}

module.exports = { resolveUser, resolveMember };
