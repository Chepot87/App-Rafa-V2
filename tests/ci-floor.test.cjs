const test=require('node:test'),assert=require('node:assert/strict');
const {verifyTap,MIN_TESTS}=require('../scripts/verify-tests.cjs');
function summary(n,pass=n,fail=0,skipped=0){return ['# tests '+n,'# pass '+pass,'# fail '+fail,'# cancelled 0','# skipped '+skipped,'# todo 0'].join('\n')}
test('CI test floor requires complete passing TAP summary',()=>{
 assert.equal(verifyTap(summary(MIN_TESTS)).pass,MIN_TESTS);
 assert.throws(()=>verifyTap(summary(MIN_TESTS-1)),/floor/);
 assert.throws(()=>verifyTap(summary(MIN_TESTS,MIN_TESTS-1,0,1)),/floor/);
 assert.throws(()=>verifyTap(summary(MIN_TESTS,MIN_TESTS-1,1)),/floor/);
 assert.throws(()=>verifyTap('# tests 100\n# pass 100'),/Missing TAP summary/);
});
