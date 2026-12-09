// Everything people say in Scenario 1. Edit the words here; the game picks lines
// in order (or cycles through pools) so nothing repeats too often.

// ---------------------------------------------------------------- MUM
// Mum's main complaints, in the order she makes them. `topic` decides which answers Sam gets.
export const MUM_LINES = [
  { text: 'SAM! ARE THOSE DISHES STILL IN YOUR ROOM?!', topic: 'dishes' },
  { text: "IT'S NEARLY MIDNIGHT! WHY IS YOUR LIGHT STILL ON?!", topic: 'late' },
  { text: "ANSWER ME, OR I'M TURNING THE WI-FI OFF!", topic: 'wifi' },
  { text: "YOU'VE GOT WORK IN THE MORNING, YOU KNOW!", topic: 'work' },
  { text: "I'M NOT ASKING AGAIN, SAM! DISHES!", topic: 'dishes' },
  { text: 'SAM! OPEN THIS DOOR!', topic: 'door' },
];

// When Sam ignores her, Mum bangs again with one of these (cycled, never twice in a row).
export const MUM_NAGS = [
  'HELLO?!', "DON'T YOU IGNORE ME!", "I KNOW YOU'RE AWAKE!", 'I CAN SEE YOUR LIGHT UNDER THE DOOR!',
  'SAM, ANSWER ME!', "I'M STOOD HERE WAITING!", "THIS IS THE THIRD TIME I'VE ASKED!", 'SAM!!',
  "I'M NOT GOING AWAY!", 'WHAT ARE YOU EVEN DOING IN THERE?!',
];

// What Sam can shout back, by topic. type: snap (rude), putoff (later!), plead (please).
export const SAM_ANSWERS = {
  dishes: [['"Why does it matter RIGHT NOW?!"', 'snap'], ['"I\'ll do them in a minute!"', 'putoff'], ['"Leave me alone, I\'m busy!"', 'snap']],
  late: [['"I\'m going to bed soon, I promise!"', 'putoff'], ['"I\'m not a kid, Mum!"', 'snap'], ['"Just go to bed!"', 'snap']],
  wifi: [['"Don\'t you DARE! I need it!"', 'snap'], ['"Okay, okay! I\'m answering!"', 'plead'], ['"Do what you want!"', 'snap']],
  work: [['"I KNOW, Mum!"', 'snap'], ['"I\'ll be fine, stop going on!"', 'snap'], ['"Can you not do this now?"', 'putoff']],
  door: [['"I can\'t, I\'m busy!"', 'putoff'], ['"GO AWAY!"', 'snap'], ['"Two minutes, please!"', 'plead']],
};

// Mum's comebacks, by the kind of answer Sam gave.
export const MUM_REPLIES = {
  snap: ["DON'T YOU TALK TO ME LIKE THAT!", 'CHARMING! AFTER EVERYTHING I DO FOR YOU!', 'NOT A KID? THEN STOP ACTING LIKE ONE!',
    'I BEG YOUR PARDON?!', "RIGHT. WE'LL TALK ABOUT THIS IN THE MORNING.", 'WATCH YOUR TONE!'],
  putoff: ['YOU SAID THAT AN HOUR AGO!', 'IN A MINUTE MEANS NOW!', "HMPH. YOU'D BETTER.", "I'LL BELIEVE IT WHEN I SEE IT!",
    "THAT'S WHAT YOU ALWAYS SAY!"],
  plead: ["TWO MINUTES. I'M TIMING YOU.", "FINE. BUT I'M NOT HAPPY.", "OKAY... BUT THIS ISN'T OVER."],
};

// The healthy answers (only offered in the "fix it" replay). Either one sorts Mum out.
export const SAM_CALM = [
  { text: '"Mum, sorry. My essay\'s due at midnight. Can I do the dishes first thing tomorrow?"', reply: "OH, LOVE! WHY DIDN'T YOU SAY? GO ON. GOOD LUCK!" },
  { text: '"I\'m really stressed. Can you give me ten minutes? I\'ll explain after."', reply: "OKAY. TEN MINUTES. I'LL PUT THE KETTLE ON FOR AFTER." },
];

// ---------------------------------------------------------------- PHONE
// Each message can offer replies; each reply gets an answer a few seconds later.
// mood: how much the answer stresses Sam (0 = fine, 0.06 = a lot).
export const PHONE = {
  kyle1: { from: 'Kyle', text: 'have u submitted yet??', replies: [
    { say: 'nearly!! 2 mins', answer: ['Kyle', 'lol u wont make it'], mood: 0.05 },
    { say: 'not even started the conclusion', answer: ['Kyle', 'BRO. good luck'], mood: 0.04 }] },
  priya1: { from: 'Priya', text: 'lecturer just said NO extensions btw', replies: [
    { say: 'are you serious??', answer: ['Priya', 'yep. late = 0 marks apparently'], mood: 0.07 },
    { say: 'thanks for the warning...', answer: ['Priya', 'np x hurry up!!'], mood: 0.03 }] },
  dan1: { from: 'Dan', text: 'mine crashed and i lost everything lol', replies: [
    { say: "that's my worst nightmare", answer: ['Dan', 'SAVE UR WORK!!!'], mood: 0.05 },
    { say: 'lol rip', answer: ['Dan', 'not funny i want to cry'], mood: 0.02 }] },
  kyle2: { from: 'Kyle', text: 'u coming friday or not?? need to know NOW', replies: [
    { say: "can't think about friday rn", answer: ['Kyle', 'wow ok. forget it then'], mood: 0.06 },
    { say: 'yeah fine whatever', answer: ['Kyle', 'sick. can u lend me 20 quid as well'], mood: 0.04 }] },
  spam: { from: 'Priya', text: '??', extra: [['Kyle', 'hello??'], ['Dan', 'SAM']], replies: [
    { say: 'WHAT?!', answer: ['Kyle', 'jeez. calm down'], mood: 0.04 },
    { say: 'busy!!', answer: ['Dan', 'ok sorry for caring'], mood: 0.05 }] },
  mumtext: { from: 'Mum', text: 'Answer your door!!', replies: [
    { say: "I'm busy!!", answer: ['Mum', "Don't you DARE text me from upstairs"], mood: 0.06 },
    { say: 'in a minute', answer: ['Mum', 'NOW.'], mood: 0.05 }] },
  priya2: { from: 'Priya', text: 'how many words did u do in the end?', replies: [
    { say: "don't ask", answer: ['Priya', 'mine was 400 over lol'], mood: 0.05 },
    { say: 'still going', answer: ['Priya', 'omg 3 MINUTES SAM'], mood: 0.06 }] },
};
export const NIGHT_PHONE_ORDER = ['kyle1', 'priya1', 'dan1', 'kyle2', 'spam', 'mumtext', 'priya2'];

// The healthy reply in the fix-it run: tell people you're busy.
export const PHONE_BOUNDARY = { say: "Sorry! Essay due at 12. Phone's going off, talk tomorrow!", answers: [['Priya', 'good luck!! x'], ['Kyle', 'go go go']] };

// Who rings during the meltdown at the end of the night.
export const CALLERS = ['Kyle', 'Priya', 'Mum', 'Dan'];

// ---------------------------------------------------------------- SAM'S HEAD
export const PANIC_THOUGHTS = [
  "I can't do this.", 'Breathe... just breathe.', 'Everyone is waiting for me.', "Why can't I just DO it?",
  'Too much. Too much.', "I'm going to fail.", 'Stop. Please stop.', 'My heart is pounding.',
  "I can't think straight.", 'Everyone else has finished.',
];

// ---------------------------------------------------------------- THE ESSAY
export const ESSAY = {
  file: 'Assignment_FINAL_v3.docx',
  title: 'How does social media affect student wellbeing?',
  before: '...Overall, the research shows a clear link between late-night phone use and poorer sleep, which in turn affects mood and concentration.',
  conclusion: 'In conclusion, social media has both positive and negative effects on student wellbeing. It helps students stay connected with friends and find support, especially when they are away from home. However, the evidence suggests that heavy use, particularly late at night, is linked to poorer sleep, lower mood and constant comparison with others. Universities could do more to teach healthy digital habits, and students can set limits that work for them. Overall, it is not social media itself that causes harm, but how, when and how much we use it.',
};

// ---------------------------------------------------------------- FIRST NIGHT: MESSING IT UP
// Sentences Sam types in a panic, hates, and deletes.
export const FAKE_SENTENCES = [
  'In conclusion, social media is good and bad. ',
  'To sum up, there are lots of things about social media. ',
  'Overall it kind of depends on the person really. ',
  'In conclusion, I think that social media is a thing that ',
  'Social media has effects. Some of them are ',
  'To conclude, as discussed above, as I said before, in conclusion ',
  'Basically social media is everywhere and ',
  'In this essay I have talked about ',
];
// What Sam thinks when deleting it.
export const REJECTS = [
  'No. That sounds stupid.', "That's not even a sentence.", 'My lecturer will hate that.', 'Delete. Start again.',
  "Ugh, that's rubbish.", "Why can't I write ONE sentence?", 'I literally just wrote that in the intro.', 'Nope. Nope. Nope.',
];
// Little things that pull Sam away from the essay (procrastination). Sam sometimes gets up for
// one of these by himself; the player can also choose to do them. They eat up time.
export const TEMPTATIONS = {
  pizza: { label: 'Have a slice of cold pizza', short: 'Pizza', urge: "I'm starving. Just one slice first...", burst: 'NOM NOM', result: 'Okay. NOW I can concentrate.', skip: 20 },
  bed: { label: 'Lie down for five minutes', short: 'Lie down', urge: 'Maybe if I just lie down for five minutes...', burst: 'ZZZ...', result: 'WHAT?! Where did the time go?!', skip: 45 },
  beanbag: { label: 'Have a quick break', short: 'Break', urge: "I've earned a little break. I've written... some.", burst: 'AHHH', result: "Right. Break's over. Probably.", skip: 25 },
  window: { label: 'Look out of the window', short: 'Window', urge: 'Is that a fox outside?', burst: '...', result: 'It was a bin bag.', skip: 12 },
  wardrobe: { label: 'Tidy your wardrobe', short: 'Tidy', urge: "I can't work in this mess. Tidy first.", burst: 'SHUFFLE', result: 'At least my jumpers are sorted.', skip: 25 },
  laundry: { label: 'Sort the laundry', short: 'Laundry', urge: "That laundry is bugging me. It'll take two seconds.", burst: 'FOLD', result: 'That took way longer than two seconds.', skip: 20 },
  scroll: { label: 'Scroll TikTok for a bit', short: 'Scroll', urge: 'Just a quick scroll. Two minutes, max.', burst: 'SCROLL', result: 'How is it that late?!', skip: 35 },
};
// What Sam says if you try one of these in the fix-it run.
export const NOT_NOW = ['Later. Essay first, then I can relax.', 'Nice try, brain. Essay first.', "That'll still be there after midnight."];
// The video Sam gets sucked into on the computer.
export const YOUTUBE = { title: '10 ESSAY HACKS YOU NEED (number 7 will shock you)', thought: "Ooh, essay hacks. That's basically research." };
