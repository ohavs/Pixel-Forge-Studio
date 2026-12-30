// Only the earphones on the lock screen. App lab with script: ears.cjs (and from: <a run>)
process.env.PART='^ready|widget tab$|wallpaper is chosen|knows its wallpaper|another wallpaper at once|lock screen has a clock|pieces: (they are put|the earphones)';require('./phone.cjs');
