# Moral Family Bunutan

A palabunutan card for the family exchange gift. Everyone pulls one numbered tab and gets one name, never from their own cluster.

## Try it on this computer

```
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase keys it uses a small database in `.local-db` with made-up names.
Family code: `moral`. Organizer page: http://localhost:3000/admin, code: `organizer`. Delete `.local-db` to start over.

## Put it online

1. Create a Supabase project. In its SQL editor, run `supabase/migrations/0001_bunutan.sql` once.
2. Import this project in Vercel and set the variables listed in `.env.example`.
3. Open `/admin`, paste the family list, fill in the event details, then open the draw.
4. Send the site link and family code to the group chat. Keep the organizer code to yourself.

## How the draw works

- The name is picked at random when a tab is torn, not stored in the tab beforehand. The tab number makes no difference to who you get.
- Names that would leave someone later with only their own cluster are held back, so the last person always has a valid name.
- No cluster can have more people than all the others combined. The draw will not open until that is true.
- All of these rules are in the SQL file. `npm test` plays hundreds of full draws against it.
- PINs are stored hashed. Only the server can read the database. The organizer page can show all pairs, after a warning.
