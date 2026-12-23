// Fort world store: one JSON file per world in a private directory, written so a crash never leaves half a file
// (temporary file, fsync, rename, fsync the directory). One writer at a time, like the expedition store.
import fs from 'node:fs';
import path from 'node:path';
import {takeWriterLock} from './writer-lock.mjs';

export function openFortStorage(directory){
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  const lock=takeWriterLock(directory,'Fort'),{owner,owns}=lock;
  const fileOf=code=>{if(!/^[A-F0-9]{6}$/.test(code))throw Error('Invalid fort world code.');return path.join(directory,code+'.json');};
  return {
    list(){owns();return fs.readdirSync(directory).filter(n=>/^[A-F0-9]{6}\.json$/.test(n)).map(n=>n.slice(0,6));},
    has(code){return fs.existsSync(fileOf(code));},
    read(code){owns();const file=fileOf(code);if(!fs.existsSync(file))return null;if(fs.statSync(file).size>16*1024*1024)throw Error('Fort world file is too large.');return JSON.parse(fs.readFileSync(file,'utf8'));},
    write(code,value){owns();const file=fileOf(code),temporary=file+'.'+owner+'.tmp';let fd;
      try{fd=fs.openSync(temporary,'w',0o600);fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;owns();fs.renameSync(temporary,file);
        const dir=fs.openSync(directory,'r');try{fs.fsyncSync(dir);}finally{fs.closeSync(dir);}
      }finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(temporary))fs.unlinkSync(temporary);}},
    close(){lock.release();}
  };
}
