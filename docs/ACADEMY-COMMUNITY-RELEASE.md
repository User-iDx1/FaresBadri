# Fares Badri Academy & Community — Release Notes

## Community workspace added

Route: `/community/`

The dedicated member workspace reuses the existing Supabase Auth session and the existing authenticated `site-api/community/*` endpoints. It does not create a parallel identity system or duplicate the existing community tables.

### Implemented in this release

- Arabic/English interface direction and labels.
- Responsive channel navigation for the existing active channels.
- Search within the selected channel and member directory.
- Authenticated text posts and replies.
- Reactions using the existing reaction API.
- Member profile display and profile editing.
- Direct one-to-one messages.
- In-app notifications and read state.
- Report post and block member actions.
- Supabase Realtime updates for feed, replies, reactions, notifications and incoming direct messages.
- Supabase Realtime presence for online member indicators.
- GitHub Pages deployment packaging and CI entry-point checks.

### Existing backend resources reused

- `community_channels`
- `community_posts`
- `community_comments`
- `community_profiles`
- `community_post_reactions`
- `community_reports`
- `community_direct_messages`
- `community_notifications`
- `community_blocks`

No community table migration is needed for this first workspace release. The live Supabase project currently has 44 public tables, and all 44 have Row Level Security enabled.

## Authorization hardening applied

Migration `20270101171536_tighten_community_moderation_access` was applied to the existing Supabase production project.

- Community report read/update access is now limited to the reporter or Owner/Founder/Admin.
- Private room administration is limited to Owner/Founder/Admin/Moderator.
- The private-room member-management RPC checks the same moderator-capable roles server-side.
- Private room message deletion is limited to the author or Owner/Founder/Admin/Moderator.
- The broader `is_site_admin()` helper remains unchanged because it is also used for team analytics visibility.

The `rooms.js` UI role check was updated to match the server-side role policy.

## Not included yet — do not present as live

- Creating multiple user-managed servers/spaces and custom channel categories.
- Private channel membership management and course-enrollment channel gating.
- File/image attachments in posts and messages.
- Pinned posts, nested thread conversations and group direct messages.
- Full Discord-style role builder with arbitrary custom permissions.
- Voice/video rooms.
- XP, streaks, badges, challenges and leaderboards.
- Complete event reminders and email preference center.

These require additional schema, server-side authorization, UI, and end-to-end testing. They should be delivered in separate reviewed migrations and releases.

## Required production configuration and verification

1. In Supabase Auth URL Configuration, allow the redirect URL:
   `https://user-idx1.github.io/FaresBadri/community/`
   Existing Google/GitHub providers must be enabled for the project.
2. Confirm Supabase Realtime is enabled for the community tables and presence.
3. Test Google OAuth, GitHub OAuth, email confirmation, sign-in, sign-out and password recovery.
4. Test member A cannot read member B's private messages or notifications.
5. Test Editor/Viewer cannot read moderation reports or administer private rooms; Moderator can administer rooms but cannot access Owner/Admin-only report moderation.
6. Test mobile RTL/LTR layouts and the complete post/reply/reaction/report/block/message journeys.

## Known project security follow-up

The Supabase Security Advisor currently reports leaked-password protection disabled and four authenticated-callable SECURITY DEFINER functions. These findings require a separate careful review; do not blindly revoke the team-role or invitation helper functions because existing authentication and RLS depend on them.
