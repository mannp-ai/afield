# Contributing to Afield

Thank you for looking. Small, focused changes are the easiest to say yes to.

## Good first contributions

- A new thing to look for, or a new reflection question, in [`lib/questions.ts`](lib/questions.ts). It should be doable from a public path, without touching, entering or photographing anything.
- Trying the app on your own streets and reporting where a route or place list looks wrong.
- Testing on iPhone Safari or a slow phone.

If a place is wrong or missing, you can often [fix it on OpenStreetMap](https://www.openstreetmap.org/fixthemap), which helps everyone.

## What Afield will not add

Accounts, saved routes or history, journaling, streaks, social features, analytics, ads, paid services or anything that keeps people looking at the screen.

## Before you open a pull request

```bash
npm run check
```

- Route lines must come from a routing engine. No invented geometry.
- Do not describe a route as scenic, quiet or safe without evidence.
- Respect the usage policies of the free map services.
- Keep new animation inside the reduced-motion rules in [`app/motion.css`](app/motion.css).

Please do not include your own home address or location history in issues or screenshots.
