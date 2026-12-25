# Moral Family Bunutan

Our family exchange gift draw, made like a **palabunutan** card from the sari-sari store. Pull a numbered tab, get a name, keep it secret.

**[Open the bunutan](https://moral-family-bunutan.vercel.app)** (you need the family code from the group chat)

![The board, with some tabs already torn off and a parol lighting up as people pull](docs/board.png)

| Pull the tab | Open the slip |
| :---: | :---: |
| <img src="docs/pull.png" width="280" alt="A paper tab tearing along a jagged edge"> | <img src="docs/reveal.png" width="280" alt="A white slip with a handwritten name, and paper scraps in the air"> |

The names in these pictures are made up.

## How to join

1. Open the site and type the family code.
2. Tap any tab, pick your name, and make a 4-digit PIN.
3. Pull the tab down until it tears, then open the slip.
4. Write your wishlist, so whoever pulled you knows what to get.

Want to see your name again? Tap **Pick my name** and enter your PIN. A whole household can share one phone.

## What makes it fun

- Each pull lights one bulb on the parol. When everyone has pulled, the whole star twinkles.
- When someone pulls, their tab falls off everyone else's screen too.
- The slip stays folded until you tap it, so you can hide your screen first.

## What keeps it fair

- You never get someone from your own cluster.
- The name is picked at random when the tab tears. The number you choose makes no difference.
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
