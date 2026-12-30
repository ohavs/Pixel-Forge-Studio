// The wallpaper on a display that is always on: its clock, that nothing else moves there, and that widgets wait. App lab with script: doze.cjs (and from: <a run>)
process.env.PART='^ready|widget tab$|wallpaper is chosen|knows its wallpaper|another wallpaper at once|lock screen has a clock|pin w-sky-wide|asleep.*played';require('./phone.cjs');
