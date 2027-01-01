# Moral Family Bunutan

Our family exchange gift draw, set on a barrio street on New Year's Eve. Pull down a parol, light it up, and see who you are giving to.

**[Open the bunutan](https://moral-family-bunutan.vercel.app)** (you need the family code from the group chat)

![A night street with 24 parols on wires, some lit, above a row of houses](docs/board.png)

| Pull a parol | Light it up |
| :---: | :---: |
| <img src="docs/pull.png" width="280" alt="A parol stretched down on its string, bending the wire"> | <img src="docs/reveal.png" width="280" alt="A giant lantern of colored lights with a name in the middle"> |

![The street: a church, five painted houses, carolers, a bibingka stall, a firework and a dog](docs/street.png)

The names and address in these pictures are made up.

## How to join

1. Open the site and type the family code.
2. Pull any unlit parol down until the string snaps. Tapping it works too.
3. Pick your name and make a 4-digit PIN.
4. Check that nobody is looking, then tap **Light my parol**.
5. Write your wishlist, so whoever pulled you knows what to get.

Want to see your name again? Tap **Pick my name** and enter your PIN. A whole household can share one phone.

## About the PIN

You make your own PIN the first time you pick your name. It keeps others from seeing who you got.

Five wrong tries lock that name for 15 minutes. The organizer can reset a forgotten PIN, and your pull stays the same.

## What makes it fun

- The parols swing and chime when you swipe across them.
- Your name appears inside a giant lantern light show, like the ones in Pampanga.
- Tap the sky for fireworks. They burst into parols, hearts and rings.
- Each cluster has a house. A window lights up for every person who has pulled.
- Tap the church, the carolers, the bibingka stall or the dog, and they answer.
- Twelve round fruits are hiding on the page for New Year luck. Find them all.
- A clock counts down to midnight on New Year's Eve, then the whole sky goes off.
- A jeepney drives by with the name of whoever just pulled.
- The sky gets warmer with every pull, and there are fireworks when everyone is done.

If your device is set to reduce motion, the fireworks stay off.

## What keeps it fair

- You never get someone from your own cluster.
- The name is picked at random when you light the parol. The number you choose makes no difference.
- The draw holds back any name that would leave the last person with only their own cluster.
- Everyone can see who has pulled. Nobody can see who got whom, except the organizer, who has to ask for the names first.
- Only the person who pulled you and the organizer can read your wishlist.

## For the organizer

Go to `/admin` (there is an **Organizer** link at the bottom of the page) and enter the organizer code.

![The organizer dashboard, with 11 of 24 parols lit and a list of who has pulled](docs/dashboard.png)

- **Dashboard** updates by itself. It shows who has pulled, when, which parol, and what everyone wrote on their wishlist. Who got whom stays hidden until you ask, for everyone or for one person. You can also copy a reminder for those who have not pulled.
- **Family** is for adding people, fixing names, and resetting a forgotten PIN.
- **Event** is for the date, place and budget, and for opening, closing or resetting the draw.

No cluster can have more people than all the others combined. The draw will not open until that is true.

## Between parties

![A giant parol that says 364 days to go, above twelve small parols, one for each month](docs/closed.png)

A full day after the party, the site closes by itself and counts down to the same date next year. One parol lights up each month. The organizer can still open the dashboard.

To open it again, go to **Event**, reset the draw, set the new date, then open the draw.

## For developers

Built with Next.js on Vercel and a Supabase database. You need Node.js 22 or newer.

```
npm install
npm run dev
```

This runs without any keys, on a small local database with sample names. Family code `moral`, organizer code `organizer`. These only work on your computer.

The sample database is saved in `.local-db`. Delete that folder to start over, or set `LOCAL_DB=memory://` for one that is gone when you stop the server.

`npm run typecheck` checks the types, and `npm run build` makes the production build.

`npm test` plays 225 full draws and checks every rule. The rules themselves are in [`supabase/migrations/0001_bunutan.sql`](supabase/migrations/0001_bunutan.sql).

| Folder | What is in it |
| --- | --- |
| `app` | Pages, server actions and API routes |
| `components` | The street, the parols, the light show and the dashboard |
| `lib` | Database access, sessions and shared types |
| `supabase/migrations` | Tables and the rules of the draw |
| `tests` | Full draws and rule checks |

To host your own copy, run the SQL files in [`supabase/migrations`](supabase/migrations) in order in a new Supabase project, then set the variables in [`.env.example`](.env.example) on Vercel.

Never commit real names, codes or keys. This repo is public.
