// Everything in Scenario 6, "Fine, Thanks". Edit the words here.
// The finale. Every "fine, thanks" stuffs another worry into Sam's backpack.

// ---------------------------------------------------------------- THE WORRIES (callbacks to scenarios 1-5)
// id, what it looks like in the room, what Sam thinks when it goes in the bag (first run),
// and what Sam says when it comes back out (fix-it run).
export const WORRIES = {
  essay: { label: 'The essay', from: 1, inBag: "Another essay due Monday. It's fine. I'll stay up again.", out: 'Asked Dr Patel for help with the essay plan.' },
  people: { label: 'People', from: 2, inBag: "Priya's asking if I'm okay. Can't tell her. She'll think I'm weird.", out: 'Told Priya the truth.' },
  phone: { label: 'No sleep', from: 3, inBag: "Four hours' sleep. Again. It's fine.", out: 'Phone on charge across the room tonight.' },
  money: { label: 'Money', from: 4, inBag: "Bev wants me to stay late. I need the money. Fine.", out: 'Told Bev no to the extra hours.' },
  low: { label: 'Feeling low', from: 5, inBag: "That heavy feeling's back. Don't think about it.", out: 'Wrote down how I really feel.' },
};

// ---------------------------------------------------------------- MESSAGES + REPLIES
// Each message: who, what they say, the "fine" replies (first run), the honest reply (fix-it run)
// and how they answer it.
export const MESSAGES = [
  {
    id: 'people', who: 'Priya', title: 'Priya', text: 'u ok? u seemed really quiet yesterday x',
    fine: ['"Fine, thanks! 😊"', '"Yeah all good!!"', '"Haha fine, just tired"'],
    fineReply: 'ok good!! x',
    honest: '"Honestly? Not great. Can we talk later?"',
    honestReply: "of course 💛 I'm free after 4. thank u for telling me x",
  },
  {
    id: 'money', who: 'Bev (work)', title: 'Work', text: 'Morning Sam! Can u stay till 8 tonight? Short staffed again 🙏',
    fine: ['"Fine, no problem!"', '"Sure, that\'s fine!"', '"Yep, fine!"'],
    fineReply: 'Star!! ⭐',
    honest: '"Sorry Bev, I can\'t today. I\'m running on empty."',
    honestReply: "No worries at all Sam. Look after yourself 👍",
  },
  {
    id: 'essay', who: 'Dr Patel', title: 'Uni Email', text: "Hi Sam, just checking you're okay with Monday's deadline? My door's open.",
    fine: ['"Fine, thanks! All on track."', '"Yes, fine!"', '"All fine, thank you!"'],
    fineReply: 'Great, see you Monday.',
    honest: '"Actually, I\'m struggling a bit. Could we talk about a plan?"',
    honestReply: "Thanks for being honest, Sam. Come by on Monday at 10 and we'll sort out a plan together.",
  },
];

// ---------------------------------------------------------------- MUM
export const MUM_ASK = "MORNING, LOVE! YOU OKAY? YOU'VE NOT BEEN YOURSELF LATELY.";
export const MUM_FINE = ['"Fine, thanks!"', '"I\'m FINE, Mum."', '"Yeah! Fine!"'];
export const MUM_FINE_REPLY = "...OKAY, LOVE. IF YOU'RE SURE.";
export const MUM_END = "SAM?! WHAT WAS THAT NOISE? ARE YOU OKAY?";
export const MUM_END_SAM = '...Fine, thanks.';

// The finale (fix-it run): the door finally opens.
export const MUM_HONEST = '"No, Mum. I\'m not okay. Can we talk?"';
export const MUM_OPEN = "OH, LOVE. COME HERE. OF COURSE WE CAN TALK.";
export const MUM_TALK = [
  "I've been saying \"fine\" for weeks. The essays, the money, not sleeping, feeling low... I've been carrying all of it.",
  "THEN WE'LL CARRY IT TOGETHER. ONE THING AT A TIME. KETTLE'S ON.",
];

// ---------------------------------------------------------------- SAM'S HEAD
export const NIGHT_THOUGHTS = {
  start: "Saturday. Work at 10. Essay. Gym. Priya's thing. It's fine. I'm fine.",
  heavy: "Why is everything so HEAVY?",
  smile: 'Keep smiling. Nobody needs to know.',
  door: "Can't... get... through...",
  burst: "I CAN'T CARRY ALL THIS.",
};
export const FIX_THOUGHTS = {
  start: "Same Saturday. Same heavy bag. What if I stopped saying 'fine'?",
  lighter: 'Lighter.',
  ready: "One more. The hardest one. Mum.",
};
export const JOURNAL = [
  'How I actually feel:',
  'Tired. Behind on everything. Skint.',
  'Scared people will think less of me.',
  "Been saying 'fine' for weeks. I'm not fine.",
  "...and that's okay to say.",
];

// ---------------------------------------------------------------- CALLBACK DETAILS IN THE ROOM
export const CALLBACKS = {
  sticky: "A sticky note: 'ESSAY SUBMITTED 23:58!!' from that Sunday night. I did it, though.",
  photo: "The photo from Priya's birthday. I nearly didn't go. Best night of term.",
  charger: "The phone charger, across the room where it belongs. Mostly.",
  budget: "My budget printout. There's a little duck doodle in the corner. The duck has forgiven me.",
  curtains: 'Curtains open. Plant alive. Small steps.',
};
export const EGGS6 = {
  duck: ['Quack. (The duck has seen everything this term.)', "The duck says it's proud of you. Probably."],
  plant: 'The plant made it through the whole term. So did I.',
  window: "The fox! And... a second fox? It's got a friend. Nice.",
};
