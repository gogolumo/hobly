import { rm } from "node:fs/promises";
import path from "node:path";
async function reset(){
 if(process.env.HOBLY_DEMO_MODE!=='true')throw new Error('Reset is available only with HOBLY_DEMO_MODE=true.');
 await rm(path.join(path.resolve(process.env.HOBLY_DATA_DIR||'data'),'demo.json'),{force:true});
 console.log('Demo reset. New data will be seeded on the next request.');
}
void reset().catch(error=>{console.error((error as Error).message);process.exitCode=1;});
