// A private single-host checkpoint store. Never put this directory under a web root.
import fs from 'node:fs';
import path from 'node:path';
import {takeWriterLock} from './writer-lock.mjs';

export function openExpeditionStorage(directory) {
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  const file=path.join(directory,'rooms.json'),lock=takeWriterLock(directory,'Expedition'),{owner,owns}=lock;
  const close=()=>lock.release();
  function read(){owns();if(!fs.existsSync(file))return null;const stat=fs.statSync(file);if(stat.size>32*1024*1024)throw Error('Expedition checkpoint is too large.');return JSON.parse(fs.readFileSync(file,'utf8'));}
  function write(value){owns();const temporary=file+'.'+owner+'.tmp';let fd;
    try{fd=fs.openSync(temporary,'w',0o600);fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;owns();fs.renameSync(temporary,file);
      const directoryFD=fs.openSync(directory,'r');try{fs.fsyncSync(directoryFD);}finally{fs.closeSync(directoryFD);}
    }finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(temporary))fs.unlinkSync(temporary);}
  }
  return {read,write,close};
}
