# Gift cards

Admins make gifts at `/admin/gifts`. Each gift is a link, `/gift/<token>`, that turns on Pro for the first account to claim it.

- **Before deploying:** apply `supabase/migrations/0008_gift_cards.sql`. The admin page needs its table.
- **Claiming:** only `gift_claim()` can use up a gift. It locks the row, so one gift can never reach two accounts. Page views, link previews and opening the envelope change nothing.
- **Stacking:** a gift starts when the account's current Pro ends. Accounts with lifetime Pro are refused, and the gift stays unclaimed.
- **Email:** uses `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. The sender's domain must be verified in Resend to reach other people. The daily cron sends one reminder in the last 3 days, only for gifts sent by email.
- **Art:** `node scripts/gifts/scenes.mjs [occasion]` redraws the paper scenes in `public/gifts`. Colours and words are in `lib/gifts/occasions.ts`.
