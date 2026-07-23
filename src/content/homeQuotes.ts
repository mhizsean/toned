export type HomeQuoteCategory =
  | "empty"
  | "rest"
  | "afterFinish"
  | "active"
  | "streak"
  | "newPR"
  | "morning"
  | "evening"
  | "comeback"
  | "default";

export const HOME_QUOTES: Record<HomeQuoteCategory, string[]> = {
  empty: [
    "The only bad workout is the one that didn't happen.",
    "Start where you are. Use what you have. Do what you can.",
    "A year from now you'll wish you had started today.",
    "The hardest part is showing up. You're already here.",
    "Every expert was once a beginner.",
    "You don't have to be great to start, but you have to start to be great.",
    "Your body can stand almost anything. It's your mind you have to convince.",
  ],
  rest: [
    "Recovery is where the growth happens.",
    "Rest is not quitting. Rest is recharging.",
    "Sleep is the best legal performance enhancing drug.",
    "Your muscles grow when you rest, not when you train.",
    "Rest today. Crush it tomorrow.",
    "Champions are built in recovery.",
    "The body achieves what the mind believes — give it time to believe.",
  ],
  afterFinish: [
    "That's another one in the books.",
    "You showed up. That's what counts.",
    "One session closer to the best version of you.",
    "Consistency beats perfection every time.",
    "You did the thing. Be proud.",
    "Progress, not perfection.",
    "The pain you feel today is the strength you'll feel tomorrow.",
  ],
  active: [
    "Focus. Breathe. Execute.",
    "One more set. Always one more set.",
    "Form over ego. Always.",
    "Mind to muscle. Every rep.",
    "You are stronger than your excuses.",
    "Discomfort is where change begins.",
    "Your only competition is who you were yesterday.",
  ],
  streak: [
    "{n} days strong — don't stop now",
    "Momentum is your superpower. Don't stop now.",
    "Consistency is the bridge between goals and results.",
    "You've built something here. Protect it.",
    "Habits are built in streaks. Keep yours alive.",
    "Don't break the chain.",
    "Small steps, taken daily, lead to massive results.",
  ],
  newPR: [
    "You just proved yourself wrong about your limits.",
    "That's a new standard. Now defend it.",
    "PR days are why we show up.",
    "You didn't find your limit today. Keep pushing.",
    "Stronger than yesterday. That's the whole game.",
    "Records exist to be broken. You just broke yours.",
  ],
  morning: [
    "Win the morning, win the day.",
    "The early workout sets the tone for everything else.",
    "While they sleep, you grind.",
    "Start your day with something hard. Everything else feels easier.",
    "Your future self is grateful you got up.",
  ],
  evening: [
    "Ending the day strong.",
    "The day isn't done until you are.",
    "Night sessions hit different.",
    "Some people watch TV. You train. That's the difference.",
  ],
  comeback: [
    "Welcome back. The bar missed you.",
    "Time away doesn't erase your progress. Pick it up.",
    "You're back — that's the hardest rep.",
    "No judgment. Just the next session.",
    "The comeback starts with showing up again.",
  ],
  default: [
    "Consistency beats perfection every time.",
    "Progress, not perfection.",
    "You showed up. That's what counts.",
    "One session closer to the best version of you.",
  ],
};

export const COMEBACK_GAP_DAYS = 7;
