// For browser checks only, never the real server: lets a check move the server's clock forward, so that shields have run out
// without waiting an hour. Start the test server with  node --import ./tools/valley/test-clock.mjs server/eden-server.mjs
// and EDEN_TEST_CLOCK=<file>; the file holds how many milliseconds to add (no file: the real time).
import fs from 'node:fs';
const file=process.env.EDEN_TEST_CLOCK,real=Date.now;let add=0;
if(file){const read=()=>{try{add=Number(fs.readFileSync(file,'utf8'))||0;}catch{add=0;}};read();setInterval(read,200).unref();Date.now=()=>real()+add;}
