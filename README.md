# Lock & Load

Source repository: [ChadALowe/thatsmybike](https://github.com/ChadALowe/thatsmybike).

A playable browser beat ’em up inspired by the supplied portrait. Built with Canvas, plain JavaScript and CSS; no build step or package dependencies.

Run `npm start` and open port 3000. `npm run check` checks the game script.

Enter or tap Start Game on the title screen to open the four illustrated shots that take Dave from his desk to the car park. Click or press Enter to continue. Move with arrows or WASD, punch with J, kick with K, dodge with Space, and pause with P. On mobile, the first touch requests fullscreen and locks landscape. Browsers without orientation locking rotate the game canvas to landscape. Translucent illustrated controls stay inside the canvas, with multi-touch movement and attacks. Press M for sound and F for fullscreen. The pause menu includes restart and replay intro.

Play as Dave in Wolverhampton. The opening shows how he and his old RAF mate Mick rebuilt the BMW, and the epilogue brings them back to the wreck at dawn. Fight through ten Black Wolves and the grinder boss. Dave takes the canal steps on foot while the moped rider has to go round by the road. Bollards force the rider to dismount at the railway bridge. Dodge back under the railway bridge, counter his rush, and walk over the fallen rider’s key to pick it up. The tag reads **Bay 3**.

The raid opens with four lookouts patrolling the warehouse catwalks and lower roof. Drag or use the arrows to pan the scope. Click or press **L** to fire and **R** to reload, or tap the mobile fire and reload buttons. Three misses alert the loading yard and bring another guard to the vehicle gate.

The loading yard scrolls through the vehicle entrance, loading docks and workshop shutter. Tap **L** or the mobile Fire button for each pistol shot. Move and dodge between shots, reload with **R**, and follow the exit markers after clearing each section. Walk to the switch at the last shutter to enter the hand-to-hand workshop. Dave enters receiving and dispatch crouched. Press **C** to change stance. The parts pallets, wheel racks and tyre stacks block guard vision, and the suspicion meter gives you time to duck out of sight before a guard raises the alarm. Get close behind a guard and press **X** when **TAKEDOWN** appears to take them down quietly. Pick up the marked guard’s pass in dispatch and head for the exit. If spotted, clear the room to get out. The alarm carries forward into dispatch and the stores: a shutter blocks the lower aisle and more Wolves join the fight. A quiet route lets Dave overhear the crew at the dispatch door.

Walk over the automatic in the security cage and hold **L** or the mobile Fire button for continuous shots. **R** reloads. The locked stores continue through the parts aisles to the pump hall gate. If dispatch raised the alarm, the cage has a closed shutter and an additional gunner. The leader in the pump hall blocks damage between openings. Read and dodge his sweep, use the steel partition that drops during his bursts, and watch both the second lunge and the warning strip for the ruptured steam pipe. Turn on sound for distinct patrol, alarm and phase cues.

Tap punches in succession for a jab, cross and hook, or finish with a kick. Kick through a raised guard. Hold a direction while dodging to change lanes or retreat.

The game saves at the towpath, the bridge, the rooftop scope, each works room, each section of the loading yard and locked stores, and the dawn epilogue. **Continue** on the title screen resumes that point. If Dave goes down, **Try again** restores the room from its start, with the checkpoint score. **New game** starts the story again.

## Art

Imagegen created the photo-inspired 12-frame hero sheet, 12-frame enemy/boss sheet, and rainy British car park background featuring the Triple Black. The transparent hero and enemy sheets drive character animation; the game uses a packed hero atlas built from the original hero sheet and the eight-frame walk sheet, with every pose aligned to the same foot anchor. Generated art includes the title and opening shots, touch icons, Dave’s jab and hook poses, the crouched grinder with sparks, enemy fall and prone frames, the intact and wrecked BMW, the grinder boss poses, Dave’s orange hoodie and bobble hat, motorcycle service trolleys, wrapped parts pallets, tyre stacks and wheel racks for cover, and the story cutscenes. Procedural Canvas layers add rain, impact particles and the office cutscene. Generated source files are preserved in `/workspace/generated_images`.

The scrolling car park is followed by a shootout and a close fight at the canalside works. The Black Wolves are fictional.

Regression checks verify the hero draws at finite screen coordinates from the first controllable frame, mobile multi-touch movement plus attacks, quick taps, release cleanup, pause/resume, and control sizing in both orientations.

Validation: automated browser playthrough through the car park, towpath and works to the win screen; verified pause/resume, health, buffered combos, guard breaks, lane dodges, the grinder counter window, the ten-enemy gate and the scripted wreck, generated asset loading, canvas-only desktop and mobile rendering, and no page JavaScript errors or horizontal mobile overflow.
