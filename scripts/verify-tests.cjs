// Keep a regression floor: a green run with missing test files is not a pass.
const {spawnSync}=require('node:child_process');
const MIN_TESTS=140;
function verifyTap(output,minimum=MIN_TESTS){
 const counts={};
 for(const line of output.split(/\r?\n/)){
  const m=/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$/.exec(line);
  if(m)counts[m[1]]=Number(m[2]);
 }
 for(const key of ['tests','pass','fail','cancelled','skipped','todo'])if(!Number.isSafeInteger(counts[key]))throw Error('Missing TAP summary: '+key);
 if(counts.tests<minimum||counts.pass!==counts.tests||['fail','cancelled','skipped','todo'].some(k=>counts[k]!==0))throw Error('Test floor or completion requirement not met: '+JSON.stringify(counts));
 return counts;
}
if(require.main===module){
 const run=spawnSync(process.execPath,['--test','--test-reporter=tap','tests/*.test.cjs','modular/tests/*.test.mjs'],{encoding:'utf8',maxBuffer:16*1024*1024});
 process.stdout.write(run.stdout||'');process.stderr.write(run.stderr||'');
 try{if(run.error)throw run.error;if(run.status!==0)throw Error('Test runner failed: '+run.status);const c=verifyTap(run.stdout);console.log('Regression floor PASS: '+c.pass+'/'+c.tests+' (minimum '+MIN_TESTS+')')}catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={verifyTap,MIN_TESTS};
