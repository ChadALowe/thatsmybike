# Lock & Load

Source repository: [ChadALowe/thatsmybike](https://github.com/ChadALowe/thatsmybike).

A playable browser beat ’em up inspired by the supplied portrait. Built with Canvas, plain JavaScript and CSS; no build step or package dependencies.

Run `npm start` and open port 3000. `npm run check` checks the game script.

Enter or click opens the four-part desk-to-carpark cutscene. Click or press Enter to continue. Move with arrows or WASD, punch with J, kick with K, dodge with Space, and pause with P. On mobile, the first touch requests fullscreen and locks landscape. Browsers without orientation locking rotate the game canvas to landscape. Finger-sized D-pad, Punch, Kick and Dodge controls stay visible inside the canvas, with multi-touch movement and attacks. Press M for sound and F for fullscreen. The pause menu includes restart and replay intro.

Play as Dave in Wolverhampton. Fight through ten Black Wolves before reaching the man cutting the lock on a 2021 BMW R 1250 GS Triple Black. Dodge his grinder swing on the warning, then land punches or kicks in the counter window. Once the grinder goes down, an animated white van and two moped riders flee the car park. Dave connects the wolf on the van to the tattoo, then goes home to his old RAF armoury before taking his Citroën C4 Picasso to the gang’s canalside works.

At the works, face an enemy in the same lane and press **L** to shoot. Press **R** to reload or shoot with an empty magazine to start a reload. On mobile, use **Shoot** and **Reload**. Enemy shots have a visible aim line. When the leader cuts off access to Dave’s pistol, finish the fight hand to hand. A retry starts the current mission again. High scores save in the browser.

## Art

Imagegen created the photo-inspired 12-frame hero sheet, 12-frame enemy/boss sheet, and rainy British car park background featuring the Triple Black. The transparent hero and enemy sheets drive character animation; the game uses a packed hero atlas built from the original hero sheet and the eight-frame walk sheet, with every pose aligned to the same foot anchor. Generated art includes the crouched grinder with sparks, enemy fall and prone frames, the intact and wrecked BMW, the grinder boss poses, Dave’s orange hoodie and bobble hat, and the story cutscenes. Procedural Canvas layers add rain, impact particles and the office cutscene. Generated source files are preserved in `/workspace/generated_images`.

The scrolling car park is followed by a shootout and a close fight at the canalside works. The Black Wolves are fictional.

Regression checks verify the hero draws at finite screen coordinates from the first controllable frame, mobile multi-touch movement plus attacks, quick taps, release cleanup, pause/resume, and control sizing in both orientations.

Validation: automated browser playthrough through both missions to the win screen; verified pause/resume, health, the grinder counter window, the ten-enemy gate and the scripted wreck, generated asset loading, canvas-only desktop and mobile rendering, and no page JavaScript errors or horizontal mobile overflow.
