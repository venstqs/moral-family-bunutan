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

## What keeps it fair

- You never get someone from your own cluster.
- The name is picked at random when you light the parol. The number you choose makes no difference.
- The draw holds back any name that would leave the last person with only their own cluster.
- Everyone can see who has pulled. Nobody can see who got whom, except the organizer, after a warning.

## For the organizer

Go to `/admin` and enter the organizer code. There you can add people, set the date, place and budget, open or close the draw, and reset a forgotten PIN.

No cluster can have more people than all the others combined. The draw will not open until that is true.

## For developers

Built with Next.js on Vercel and a Supabase database.

```
npm install
npm run dev
```

This runs without any keys, on a small local database with sample names. Family code `moral`, organizer code `organizer`. These only work on your computer.

`npm test` plays 225 full draws and checks every rule. The rules themselves are in [`supabase/migrations/0001_bunutan.sql`](supabase/migrations/0001_bunutan.sql).

To host your own copy, run that SQL file once in a new Supabase project, then set the variables in [`.env.example`](.env.example) on Vercel.

Never commit real names, codes or keys. This repo is public.
