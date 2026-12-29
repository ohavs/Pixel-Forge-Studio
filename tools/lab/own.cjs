// Only the wallpaper out of a picture of the person's own. App lab with from: <a run>, script: own.cjs
process.env.PART='^ready|widget tab|wallpaper is chosen|knows its wallpaper|picture of my own';
// what the app itself wrote down about its faults, for the plain sentence on the screen does not tell why
process.on('exit',()=>{const sh=c=>{try{return require('child_process').execFileSync('adb',['shell',c],{encoding:'utf8',timeout:20000})}catch(e){return String(e.message)}};console.log('JOURNAL\n'+sh('run-as com.ohav.pixelforge sh -c "tail -c 5000 no_backup/journal.txt; ls -l files/wall/own"'))});
require('./phone.cjs');
