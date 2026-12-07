# Lock & Load

Source repository: [ChadALowe/thatsmybike](https://github.com/ChadALowe/thatsmybike).

A playable browser beat ’em up inspired by the supplied portrait. Built with Canvas, plain JavaScript and CSS; no build step or package dependencies.

Run `npm start` and open port 3000. `npm run check` checks the game script.

Enter or click opens the four-part desk-to-carpark cutscene. Click or press Enter to continue. Move with arrows or WASD, punch with J, kick with K, dodge with Space, and pause with P. On mobile, the first touch requests fullscreen and locks landscape. Browsers without orientation locking rotate the game canvas to landscape. Finger-sized D-pad, Punch, Kick and Dodge controls stay visible inside the canvas, with multi-touch movement and attacks. Press M for sound and F for fullscreen. The pause menu includes restart and replay intro.

The entire game, menus, dialogue and controls render on a single canvas with no surrounding page panels. Stop the grinder before the motorbike’s disc lock breaks. Defeat three waves: the initial thieves, moped crew, then van crew and their tougher leader. Between waves you recover some health. High scores save in the browser.

## Art

Imagegen created the photo-inspired 12-frame hero sheet, 12-frame enemy/boss sheet, and rainy London carpark background featuring an orange motorbike. The transparent hero and enemy sheets drive character animation; the game uses a packed hero atlas built from the original hero sheet and the eight-frame walk sheet, with every pose aligned to the same foot anchor. The angle grinder and its sparks are a generated transparent prop asset. Procedural Canvas layers add rain, impact particles and the office cutscene. Generated source files are preserved in `/workspace/generated_images`.

This is a single-stage prototype. The environment art repeats in reverse across the scrolling stage. Characters and narrative are fictionalized.

Regression checks verify the hero draws at finite screen coordinates from the first controllable frame, mobile multi-touch movement plus attacks, quick taps, release cleanup, pause/resume, and control sizing in both orientations.

Validation: automated browser playthrough from intro through all three waves to the win screen; verified pause/resume, health and lock timer, generated asset loading, canvas-only desktop and mobile rendering, and no page JavaScript errors or horizontal mobile overflow.
