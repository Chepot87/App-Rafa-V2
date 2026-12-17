// Targeted static-markup regression checks, not a full HTML conformance validator.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
function inspect(html, dynamicIds=new Set()) {
  const issues=[], ids=new Set(), refs=[];
  const tags=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
    .matchAll(/<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi);
  for(const [,tag,raw] of tags){
    const attrs=new Map();
    for(const [,key,dq,sq,bare] of raw.matchAll(/([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g)){
      const name=key.toLowerCase(), value=dq??sq??bare??'';
      if(attrs.has(name)) issues.push('duplicate attribute '+name+' on '+tag);
      attrs.set(name,value);
      if(name==='id'){
        if(!value||ids.has(value)) issues.push('duplicate or empty id '+value);
        ids.add(value);
      }
      if(['aria-labelledby','aria-describedby','aria-controls','aria-owns','for'].includes(name))
        for(const target of value.trim().split(/\s+/).filter(Boolean)) refs.push([name,target]);
    }
  }
  for(const [name,target] of refs) if(!ids.has(target)&&!dynamicIds.has(target)) issues.push('unresolved '+name+' '+target);
  return issues;
}
test('static markup has unique attributes and IDs and resolvable ID references',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const actions=fs.readFileSync(path.join(root,'js/actions.js'),'utf8');
  assert.match(actions,/['"]actions-title['"]/,'runtime title must remain declared');
  assert.deepEqual(inspect(html,new Set(['actions-title'])),[]);
});
test('markup guard rejects duplicate attributes, duplicate IDs and dangling ARIA',()=>{
  assert.deepEqual(inspect('<div id="a" role="group" role="group" aria-labelledby="missing"></div><p id="a"></p>'),
    ['duplicate attribute role on div','duplicate or empty id a','unresolved aria-labelledby missing']);
  assert.deepEqual(inspect('<p id="a">Label</p><div aria-labelledby="a" data-text="x > y"></div>'),[]);
});
