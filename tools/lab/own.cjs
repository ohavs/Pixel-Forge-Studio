// Only the wallpaper out of a picture of the person's own. App lab with from: <a run>, script: own.cjs
process.env.PART='^ready|widget tab|wallpaper is chosen|knows its wallpaper|picture of my own';
// what the app itself wrote down about its faults, for the plain sentence on the screen does not tell why
process.on('exit',()=>{const adb=(...a)=>{try{return require('child_process').execFileSync('adb',a,{encoding:'utf8',timeout:20000})}catch(e){return String(e.message)}};adb('root');adb('wait-for-device');console.log('JOURNAL\n'+adb('shell','tail -c 6000 /data/data/com.ohav.pixelforge/no_backup/journal.txt; ls -l /data/data/com.ohav.pixelforge/files/wall/own'))});
require('./phone.cjs');
