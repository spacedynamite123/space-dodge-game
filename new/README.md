# Space Dodge, the new version

Every planet is a record, and your ship is the needle. This is the first playable world: Home Orbit, ending with the Giant.

## Play
Open `index.html` in a browser. To practise only the boss, add `?giant` to the end of the address (those scores are not saved).

| | Computer | Phone |
|---|---|---|
| Fly | W A S D or arrows | Drag anywhere |
| Shoot | Hold Space | By itself, or press and hold anywhere (Settings) |
| Dash | Shift or K | Flick |
| Pause | P or Escape | Pause button |

Notes: fly through them, or slice planets to free the ones inside. You keep them even if you lose, and spend them on ships in the Shop.

Ships: they only change how you look. Every ship flies the same. Names, prices and drawings are in `js/ships.js`.

Stars: 2,500, 5,000 and 8,500 points (`STARS` in `js/game.js`).

Your songs: Music in the menu, then My songs. Add files, which stay in that browser on that device, or YouTube links, with the video on or off. YouTube only works when the game is on a website, not when you open the file. N skips to the next song while you fly.

## Files
- `js/game.js`: the rules. The numbers at the top (`TUNE`) change how it feels.
- `js/giant.js`: the boss fight.
- `js/view.js` and `js/art.js`: everything you see.
- `js/ships.js`: the ships in the shop.
- `js/sound.js`: the tune and the effects, made by the browser. There are no music files.
- `js/songs.js`: your own songs.
- `js/tube.js`: the YouTube player.
- `js/flick.js`: tells a flick from a drag. Check it with `node test/flick.js`.
- `js/main.js`: screens, keys, touch and saving.
- `test/bot.js`: plays many runs by itself to check the balance. Run `node test/bot.js`.

The letters use two Google Fonts. Without internet the game still works, with plainer letters.
