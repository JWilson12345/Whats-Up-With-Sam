// Everything people (and Sam's inner critic) say in Scenario 2, "Typing...".
// Edit the words here.

// ---------------------------------------------------------------- PRIYA'S INVITE + THE REPLY
export const INVITE = { from: 'Priya', text: "IT'S MY BIRTHDAY!! 🎂 drinks tonight, 8:30 at The Crown. you HAVE to come Sam x", time: '18:02' };

// What Sam tries to send, and what the inner critic says about it.
export const DRAFTS = [
  { text: "yeah I'll be there!! 🎉", critic: 'Two exclamation marks AND an emoji? Calm down. You sound desperate.' },
  { text: 'sounds fun, might come', critic: "'Might'? She'll think you don't care. Or that you're weird." },
  { text: "happy birthday!! who's going?", critic: "Why do you need to know who's going? Scared? ...Yes." },
  { text: "can't wait x", critic: "You've never put an x to Priya. Now it's weird. Forever." },
  { text: 'is it ok if I come?', critic: 'She already invited you. Now you sound needy.' },
];
export const PRIYA_YAY = 'YAYYY 🥳 see u there!!';
export const MEET_ASK = "can I meet u before? bit nervous lol";
export const MEET_YES = "omg of course!! come to mine at 8, we'll go together x";
export const CANCEL_TEXT = 'sorry not feeling great tonight, have the best birthday!! x';
export const CANCEL_REPLY = 'aw no!! feel better x 💔';

// The group chat, in order (night run and fix-it run share these).
export const GROUP = {
  reminder: [['Priya', "8:30!! don't be late 🥳"]],
  whosComing: [['Kyle', "who's coming tonight?? 🙋"], ['Dan', 'me!!']],
  samQ: [['Kyle', 'SAM??']],
  insta: [['Instagram', 'Priya posted: 32 people going!! 🎉']],
  taxiPlan: [['Kyle', "taxi at 8:15, I'll grab u on the way Sam"]],
  wearing: [['Dan', 'what r u wearing tonight lol']],
  outside: [['Kyle', 'OUTSIDE!! 🚕']],
  outsideFix: [['Kyle', "OUTSIDE!! no rush, we'll wait a few mins 🚕"]],
  early: [['Kyle', "we're early!! outside when ur ready 🚕"]],
  stillHere: [['Kyle', 'still here x']],
  samQ2: [['Kyle', 'sam??']],
  leaving: [['Kyle', 'had to go, sorry!! next time x']],
};

// ---------------------------------------------------------------- ANXIOUS THOUGHTS (the clouds)
// anxious thought | a balanced answer (pops it) | an unhelpful answer (makes it bigger)
export const THOUGHTS = [
  ['They only invited me to be nice.', 'Priya invited me because she wants me there.', 'Yeah. She probably felt sorry for me.'],
  ['Everyone will stare when I walk in.', "Most people will be busy chatting. They'll barely notice.", "I'll just stand in the corner all night."],
  ['What if I say something stupid?', 'Everyone says awkward stuff sometimes. Nobody remembers it.', 'Better not say anything at all.'],
  ["I won't know anyone there.", "I know Priya, Kyle and Dan. That's three people already.", "I'll be on my own the whole time."],
  ["They'll think I'm boring.", "I don't have to be the most interesting person there. I just have to turn up.", 'I AM boring.'],
  ['My hands are shaking. Everyone will notice.', 'Nervous feelings are normal. They fade after a few minutes.', 'I should just stay home.'],
  ["I'll ruin Priya's birthday.", "Priya will be happy I came. That's the opposite of ruining it.", "She'd have more fun without me."],
];

// ---------------------------------------------------------------- THE MIRROR + OUTFITS
export const OUTFITS = [
  { name: 'the green shirt', top: 0x5fae58, critic: 'Green? You look like a traffic light.' },
  { name: 'the black jumper', top: 0x2f2f3a, critic: "Black. Very 'I didn't want to come'." },
  { name: 'the denim jacket', top: 0x3d5a8a, legs: 0x2a2a33, critic: 'A denim jacket? Who do you think you are?' },
  { name: 'the yellow hoodie', top: 0xf2b134, critic: 'Bright yellow. Everyone will look at you. EVERYONE.' },
  { name: 'the purple top', top: 0x7b5ea7, critic: 'You wore that last week. Someone WILL notice.' },
  { name: 'the orange hoodie again', top: 0xe76f51, critic: 'Back to the first one? Wow. Decisive.' },
];
export const OUTFIT_OK = 'This is fine. Everyone will be looking at Priya, not me.';

// Practising what to say in the mirror (first night): the reflection answers back.
export const OPENERS = [
  { say: 'Hey! Happy birthday!', reply: '...and then what? Awkward silence. For four hours.' },
  { say: 'Hi, I love your top!', reply: "They'll know you're just being nice. Fake." },
  { say: "So... how's uni going?", reply: 'Wow. The most boring question in the world.' },
];
export const PEP_TALK = "You've got this. It's a few friends and some birthday cake.";

// ---------------------------------------------------------------- MUM (kind, but still pressure)
export const MUM_ASK = "SAM? PRIYA'S MUM SAID IT'S HER BIRTHDAY DO TONIGHT. ARE YOU GOING, LOVE?";
export const MUM_ANSWERS = [
  { say: '"Maybe."', reply: "IT'LL DO YOU GOOD TO GET OUT!" },
  { say: '"Leave it, Mum."', reply: "I'M ONLY ASKING, LOVE." },
  { say: '"I don\'t know!"', reply: "WELL, YOU CAN'T STAY IN YOUR ROOM FOREVER!" },
];
export const MUM_HONEST = { say: '"I\'m really nervous, Mum."', reply: "OH, LOVE. EVERYONE GETS NERVOUS. GO FOR AN HOUR. IF YOU HATE IT, RING ME AND I'LL PICK YOU UP." };
export const MUM_LEAVES = "OKAY, LOVE. I'LL LEAVE YOU TO IT.";

// ---------------------------------------------------------------- THE IMAGINED AUDIENCE
export const WHISPERS = [
  'psst... look', 'who invited them?', '*whisper whisper*', "is that what they're wearing?",
  "they're so quiet", 'awkward...', 'why are they even here?', '*stares*',
];

// ---------------------------------------------------------------- SAM'S HEAD
export const NIGHT_THOUGHTS = {
  start: 'Priya\'s birthday drinks. Tonight. Okay. Okay okay okay.',
  seen: "She can see I've read it. Now I HAVE to reply.",
  stoppedTyping: 'She stopped typing. Is she annoyed?',
  everyoneWaiting: "Everyone's waiting for MY answer.",
  thirtyTwo: "32 PEOPLE?! I know, like, four of them.",
  wearing: 'What AM I wearing?!',
  dontGo: 'What if I just... don\'t go?',
  cant: "I can't. I can't do it.",
  easier: "It's easier this way.",
  isnt: '...isn\'t it?',
  notReady: "Not yet. I'm not ready.",
  nothingFits: 'Nothing looks right. NOTHING.',
};
export const FIX_THOUGHTS = {
  start: "Same night. Deep breath. Let's do this properly.",
  notYet: "The taxi isn't here yet. Let's get ready first.",
  tooPanicky: "My heart's going too fast. I need to calm down first.",
  needReply: "I should reply to Priya first, so she knows I'm coming.",
  needOutfit: "I can't go in my pyjama brain. Outfit first.",
  go: "Okay. Phone, keys, deep breath. Let's go.",
};

// ---------------------------------------------------------------- EASTER EGGS
export const DUCK = ['Quack.', 'The duck thinks you should go.', 'Even the duck has more plans than me.', 'Quack. (It believes in you.)'];
export const PLANT = ["It's a plant.", 'Still a plant.', 'The plant believes in you.'];
export const SALT = "A tiny salt shaker. Underneath it says 'SHAKKO'. ...Games that make you salty?";
export const FOX = 'A fox! An actual fox this time!';
export const EMAIL = { from: 'Dr Patel (Module tutor)', subject: 'Feedback: Social media and wellbeing essay', grade: '64%', comment: 'Strong conclusion! Well argued.' };
