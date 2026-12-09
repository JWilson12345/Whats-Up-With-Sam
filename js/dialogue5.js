// Everything in Scenario 5, "Quiet Week". Edit the words here.
// This one is meant to feel slow and heavy, not scary. Keep Sam's lines small and flat.

// ---------------------------------------------------------------- GETTING UP
export const GET_UP = {
  prompt: 'Get up',
  nightFail: ['Five more minutes.', "What's the point.", 'Too heavy.'],
  nightUp: 'Okay. Up. ...Now what?',
  fixUp: "Okay. Just sitting up counts. Now standing. That counts too.",
  lieDown: ['Just going to lie down for five minutes.', "I'll do it later.", 'Too tired.'],
};

// ---------------------------------------------------------------- THE ROOM
export const CURTAINS = {
  night: 'Too bright. ...Close them again.',
  fix: "Ow, bright. ...Actually, that's nice.",
  fixAgain: "Leave them open. The sun's helping.",
};
export const WATER = { night: "Can't be bothered.", fix: 'Water. Tiny thing. Feels a bit better, weirdly.' };
export const FOOD = {
  pizza: ["Cold pizza from Monday. ...Not hungry.", "Still not hungry."],
  drawersNight: "There's a cereal bar in there somewhere. Can't be bothered.",
  fix: "Haven't eaten since yesterday. A cereal bar. That's actually really good.",
  mum: "THERE'S SOUP IN THE FRIDGE IF YOU WANT IT, LOVE!",
};
export const WARDROBE = { night: "Getting dressed. For what? I'm not going anywhere.", fix: 'Clean hoodie. Small thing. Feels like a person again.' };
export const SEMINAR = { night: "I've missed so much already. They won't even notice I'm not there.", fix: "Not today. But maybe next week, if I keep going like this." };

// The laptop: a show that never ends.
export const SHOW = {
  title: 'Episode 7 of 10',
  still: 'Are you still watching?',
  night: ['Next episode.', "Might as well. It's not like I'm doing anything else.", 'Another one.'],
  fixLine: "Not now. That's how the whole week went.",
};

// ---------------------------------------------------------------- THE PHONE
export const UNREAD_START = 23;
export const GROUP = [
  ['Priya', 'sam r u coming to the seminar today?'],
  ['Kyle', "haven't seen u all week 😅"],
  ['Dan', 'u alive? lol'],
];
// What Sam tries to type (first run): typed then deleted, one after another.
export const DRAFTS = ['hey sorry ive been', 'sorry been really busy', "I'm fine"];
export const DRAFT_GIVEUP = "They'll ask questions. Easier to say nothing.";
export const REPLY_OPTIONS = [
  { say: '"I\'m fine, just been busy!"', honest: false, think: "That's not true though. And they'll keep asking." },
  { say: '"Not been great tbh 😕 fancy a walk tomorrow?"', honest: true },
];
export const PRIYA_REPLY = [['Priya', "aw Sam 💛 thank u for telling me. YES. I'll come to yours at 11"]];
export const KYLE_LATE = [['Kyle', "u alive? haven't seen u all week 😅"]];

// ---------------------------------------------------------------- MUM
export const MUM_NIGHT = "NIGHT, LOVE. ...ARE YOU OKAY? YOU'VE BEEN SO QUIET THIS WEEK.";
export const MUM_NIGHT_OPTS = ['"I\'m fine."', '"Just tired."', '"I\'m fine, Mum."'];
export const MUM_NIGHT_REPLY = 'OKAY... NIGHT, LOVE.';
export const MUM_CHECK = "SAM? ARE YOU ALRIGHT IN THERE, LOVE? YOU'VE BEEN SO QUIET.";
export const MUM_FIX_OPTS = [
  { say: '"I\'m fine."', honest: false, reply: 'OKAY, LOVE...' },
  { say: '"Not really, Mum. I\'ve been feeling really low for weeks."', honest: true, reply: "OH, LOVE. THANK YOU FOR TELLING ME. YOU'RE NOT IN TROUBLE. LET'S SORT IT TOGETHER. I'LL PUT THE KETTLE ON." },
];

// ---------------------------------------------------------------- BOOKING HELP (laptop, fix-it run)
export const BOOK = {
  title: 'Book an appointment',
  opts: ['Uni Wellbeing Service: Thursday 11:00', 'GP (doctor): Friday 09:20'],
  done: 'Booked. That was scary. But it\'s done.',
  needEnergy: "That feels like a big one. Maybe something smaller first.",
};

// ---------------------------------------------------------------- SAM'S HEAD
export const NIGHT_THOUGHTS = [
  'Wednesday. I think.',
  "I should go to the seminar. I won't.",
  'Everyone else is just... getting on with things.',
  "I used to like this stuff. Can't remember why.",
  "I'm so tired. I haven't done anything and I'm tired.",
  'What day is it again?',
];
export const FIX_THOUGHTS = {
  start: 'Same Wednesday. Same heavy. Let\'s try really small steps.',
  smallFirst: 'Start small. Curtains. Water. Food.',
  better: 'Still heavy. But a bit lighter.',
  done: "Still low. But the curtains are open, Priya's coming tomorrow, Mum knows. It's a start.",
};

// ---------------------------------------------------------------- EASTER EGGS
export const EGGS5 = {
  duck: ["The duck's been here all week. Good duck.", 'Quack. (Gentle quack.)'],
  plant: ["The plant's drooping too. I'll water it.", 'Watered. We\'re both trying.'],
  poster: 'YOU GOT THIS! ...Not today, poster.',
  window: ['The fox is sunbathing. Looks nice out there.', 'Fox. Sun. Grass. Hm.'],
};
