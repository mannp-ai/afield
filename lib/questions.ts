export const QUESTIONS = [
  "What did you notice today that you would normally walk straight past?",
  "Did anything unexpectedly catch your attention?",
  "If you could keep one frame from this journey, what would it be?",
  "Did taking a different route change how a familiar place felt?",
  "What small detail would you like to remember?",
  "If one street on the way had a story, what might it be?",
  "What did you hear that you would not have heard from indoors?",
  "Which door, window or sign made you curious?",
  "Where would you go back to, with more time?",
  "What was the best colour you saw?",
  "Who else seemed to be taking their time?",
  "What would you tell a friend to look for along the way?",
];

export function pickQuestions(count = 3, random: () => number = Math.random): string[] {
  const pool = [...QUESTIONS];
  return Array.from({ length: Math.min(count, pool.length) }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

/** One small thing to notice on the way, and the question that comes back to it afterwards. */
export interface Lookout {
  find: string;
  ask: string;
  card: string; // as written on the postcard: what they set out to do, not a claim they did it
}

// Each can be done from a public path, without touching, entering or photographing anything.
export const LOOKOUTS: Lookout[] = [
  { find: "Find a door in a colour you like.", card: "I went looking for a door in a colour I liked.", ask: "Did you find your door? What was it about that colour?" },
  { find: "Find a tree that is older than the buildings around it.", card: "I went looking for a tree older than the buildings.", ask: "Did you find an old tree? What do you think it has watched?" },
  { find: "Find a sign that someone painted by hand.", card: "I went looking for a sign painted by hand.", ask: "Did you find a hand-painted sign? What did the letters tell you about its maker?" },
  { find: "Listen for a sound you cannot place.", card: "I went listening for a sound I could not place.", ask: "Did you hear something you could not place? What might it have been?" },
  { find: "Find something that has been mended rather than replaced.", card: "I went looking for something mended, not replaced.", ask: "Did you find something mended? Who do you think took the trouble?" },
  { find: "Find a plant growing where nobody put it.", card: "I went looking for a plant growing where nobody put it.", ask: "Did you find a stray plant? Where had it made room for itself?" },
  { find: "Find a window you would like to look out of.", card: "I went looking for a window I would like to look out of.", ask: "Did you find your window? What would you see from it?" },
  { find: "Notice a smell that tells you what someone is doing.", card: "I went following the smell of what people were up to.", ask: "Did a smell give someone away? What were they up to?" },
  { find: "Find the oldest-looking thing on your way.", card: "I went looking for the oldest thing on the way.", ask: "What was the oldest thing you found? What has changed around it?" },
  { find: "Find a spot where someone has made a place to sit.", card: "I went looking for a place someone had made to sit.", ask: "Did you find a place to sit? Who do you think uses it?" },
];

export function pickLookout(not?: Lookout, random: () => number = Math.random): Lookout {
  const pool = LOOKOUTS.filter((l) => l.find !== not?.find);
  return pool[Math.floor(random() * pool.length)];
}
