import { NextResponse } from 'next/server';
import { getSessionUser, getUserById } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { sanitizeExternalUrl } from '@/lib/privacy';
import { profileUpdateSchema } from '@/lib/validation';

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid profile update' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const db = await getDb();
  const now = new Date().toISOString();

  const nextName = data.name ?? user.name;
  const nextAvatar =
    data.avatarUrl !== undefined ? sanitizeExternalUrl(data.avatarUrl) : user.avatarUrl;
  const nextBio = data.bio ?? user.bio;
  const nextSkills = data.skills ?? user.skills;
  const nextPortfolio =
    data.portfolioLinks !== undefined
      ? data.portfolioLinks.map(sanitizeExternalUrl).filter(Boolean)
      : user.portfolioLinks;
  const nextSocial =
    data.socialLinks !== undefined
      ? {
          x: sanitizeExternalUrl(data.socialLinks.x),
          linkedin: sanitizeExternalUrl(data.socialLinks.linkedin),
          github: sanitizeExternalUrl(data.socialLinks.github),
          website: sanitizeExternalUrl(data.socialLinks.website),
        }
      : user.socialLinks;
  const nextAvailability = data.availability ?? user.availability;
  const nextContact = data.contactInfo ?? user.contactInfo;

  await db.run(
    `UPDATE users SET
      name = ?,
      avatar_url = ?,
      bio = ?,
      skills_json = ?,
      portfolio_links_json = ?,
      social_links_json = ?,
      availability = ?,
      contact_info_json = ?,
      updated_at = ?
    WHERE id = ?`,
    nextName,
    nextAvatar,
    nextBio,
    JSON.stringify(nextSkills),
    JSON.stringify(nextPortfolio),
    JSON.stringify(nextSocial),
    nextAvailability,
    JSON.stringify(nextContact),
    now,
    user.id
  );

  const updated = await getUserById(user.id);
  return NextResponse.json({ user: updated });
}
