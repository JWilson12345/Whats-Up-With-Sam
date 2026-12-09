WHAT'S UP WITH SAM?  (a game about mental health)
=================================================

TEACHER PASSWORD: unlock   (change it in js/config.js, then ask Claude to rebuild)

Scenarios
  1. 11:55 PM     - Stress (an essay due at midnight)
  2. Typing...    - Social anxiety (a birthday invite Sam wants to say yes to)
  3. Just One More - Poor sleep (late-night phone use before a 9am presentation)
  4. Payday       - Money worries (three days till payday, rent due tomorrow)
  5. Quiet Week   - Low mood / depression (Wednesday, still in bed)
  6. Fine, Thanks - Bottling it up, then burnout (the finale: the door opens)

  The menu unlocks each scenario when the one before it is finished. To jump to any
  scenario in class, click "Teacher: unlock all scenarios" on the menu and type the password.

How every scenario plays
  1. Play: Sam's night goes wrong. The first run can't be won.
  2. Questions: one at a time - what's going on, what caused it, what Sam could do.
  3. Locked: the game waits until the teacher types the password.
  4. Reveal: the answer, what caused it and what helps, next to their own answers.
  5. Fix it: the same night again, this time doing the healthy things.

Scenario 2 in a nutshell
  First run: Sam tries to reply to Priya and pick an outfit, but the inner critic tears
  everything apart. Anxious thoughts float after Sam as dark clouds, imaginary people with
  staring eyes whisper, a spotlight follows Sam, and Sam shrinks. When the taxi beeps, Sam
  cancels and hides under the duvet.
  Fix-it run: walk up to the thought clouds and challenge them (they pop), do the box
  breathing on the bed, send an honest reply, ask Priya to meet first, tell Mum you're
  nervous, pick an outfit. Sam grows back to full size and goes to the party.
  Easter eggs: look out of the window, the salt shaker on the bookshelf, the rubber duck
  on the desk, the plant (try it three times), and the email on the laptop.

Scenario 3 in a nutshell
  First run: it's 00:40 and Sam is scrolling. The NEXT button is huge, "put phone down"
  is tiny and keeps moving, and autoplay never stops. Every video eats 6-12 minutes and
  the comparison posts make Sam feel worse. Even with the phone on charge by the bed,
  Sam keeps reaching for it. The clock races, birds start singing at 4:30, the eyelids
  droop. The morning after is slow, blurry and grumpy, and Sam falls asleep at the desk.
  Fix-it run: charge the phone on the desk across the room (Bedtime mode optional), wind
  down with a book, a sleep podcast or tomorrow's to-do list, turn the lamp off, get into
  bed and IGNORE the "check your phone?" urges until Sam falls asleep. Good morning.
  Easter eggs: the fox at the window, the sleeping duck, the plant, the screen time report.

Scenario 4 in a nutshell
  First run: Sam won't check the bank app (the first time, Sam bottles it), says yes to
  Dan's £35 meal and a shift that clashes with a seminar, dodges Mum about the rent and
  gets tempted by a "£0 today!" flash sale. Every letter Sam won't open grows paper wings
  and flaps round Sam's head, and more post keeps coming under the door. At the end the
  letters swarm and bury Sam.
  Fix-it run: open the letters (walk close and press E): they turn into plain numbers,
  one is £1.50, one is good news. Check the real balance, make a budget on the laptop,
  ask Mum if rent can wait till payday, tell Dan money's tight, offer Bev Saturday
  instead. Then: payday.
  Easter eggs: search the beanbag (+£1.20), Premium Duck Facts (cancel it and the duck is
  offended), the fox, the plant.

Scenario 5 in a nutshell
  This one is slow and grey on purpose. First run: Sam's in bed with a little rain cloud
  overhead. Getting up means mashing E against a bar that sinks. Everything costs energy:
  the curtains are "too bright", the reply gets typed and deleted, the seminar is "what's
  the point", the laptop asks "Are you still watching?". When energy runs out Sam lies
  back down and hours vanish. At night Mum asks if Sam's okay: "I'm fine."
  Fix-it run: small steps first (curtains, water, a cereal bar, a clean hoodie). Each one
  gives back energy and colour, and the cloud shrinks. Then the bigger ones: an honest
  reply to Priya, telling Mum, and booking a wellbeing or GP appointment.
  Please check scenario 5 with your module lead before showing it.

Scenario 6 in a nutshell
  The finale. Every worry from scenarios 1-5 is in the room (essay, people, no sleep,
  money, feeling low). First run: every reply option is "fine, thanks", and each "fine"
  stuffs a worry into Sam's backpack. The bag swells, Sam slows down, the smile stays
  painted on. At the door the bag bursts and Sam is flattened. "...Fine, thanks."
  Fix-it run: the bag starts stuffed. Honest answers take worries out: tell Priya the
  truth, say no to Bev, ask Dr Patel for help (laptop), write it down (notebook on the
  desk), charge the phone across the room. Then talk to Mum, and the door finally opens.

Controls
  Computer: WASD to walk, Shift to run, click and drag the mouse to look around
            (arrow keys turn the camera too), E to interact, 1/2/3 to pick an answer,
            Q puts the phone down in Scenario 3,
            Space to hold during the breathing exercise, H hides the controls, M mutes.
  Phone:    left joystick to walk, drag anywhere else to look, tap the yellow button.

Playing on your own computer
  Unzip the folder first, then double-click index.html.

Uploading to itch.io
  Zip the CONTENTS of this folder (index.html at the top level), create an HTML project,
  upload the zip, tick "This file will be played in the browser", set the viewport to
  1280 x 720 and tick "Mobile friendly" and "Fullscreen button".

Folder layout
  index.html            the page
  build/game.js         the game code the page actually runs (built from js/ and lib/)
  assets/pack.js        every model, picture, sound and the font packed into one file
  css/style.css         look of menus, buttons and pop-ups
  js/main.js            starts everything, switches between scenarios
  js/scenarios.js       the list of scenarios: titles, briefs, answers, what helps
  js/flow.js            menu, questions, teacher lock, reveal, finish screens
  js/level1.js          Scenario 1 (stress)
  js/dialogue.js        every line in Scenario 1 (edit words here)
  js/level2.js          Scenario 2 (social anxiety)
  js/dialogue2.js       every line in Scenario 2 (edit words here)
  js/level3.js          Scenario 3 (poor sleep)
  js/dialogue3.js       every line in Scenario 3 (edit words here)
  js/level4.js          Scenario 4 (money worries)
  js/dialogue4.js       every line in Scenario 4 (edit words here)
  js/level5.js          Scenario 5 (low mood)
  js/dialogue5.js       every line in Scenario 5 (edit words here)
  js/level6.js          Scenario 6 (bottling it up)
  js/dialogue6.js       every line in Scenario 6 (edit words here)
  js/config.js          teacher password and Scenario 1 timings
  js/room.js            the bedroom: furniture layout, lights, mirror, little details
  js/player.js          Sam: movement, animation, camera, outfits, shrinking
  js/collision.js       stops you walking through walls and furniture
  js/input.js           keyboard, mouse and phone joystick
  js/audio.js           sound effects and music
  js/ui.js              prompts, tips, speech bubbles, comic bursts, choices
  js/assets.js          loads all the files below
  assets/models/        3D models (.glb)
  assets/textures/      pictures used on the floor, walls, posters and screens
  assets/audio/         all sound effects and music (made for this game, no real voices)
  assets/fonts/         Poppins Bold (Open Font License)
  lib/                  three.js 0.160 (MIT licence)

The js/ folder is the readable source. After changing it, build/game.js has to be
rebuilt (esbuild) - ask Claude to do this for you.
