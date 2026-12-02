import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../src/server.mjs';
import {products,total,validCart} from '../public/catalog.js';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('catálogo e cálculo em centavos',()=>{assert.equal(products.length,15);assert.equal(total([{id:'jordan-a',size:40,qty:2},{id:'air-force',size:41,qty:1}]),279998);assert.deepEqual(validCart([{id:'invalid',size:40,qty:2}]),[])});
test('cadastro, sessão, saída e login persistente',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'holdbox-test-'));const database=join(dir,'store.sqlite');let server;
 async function start(){server=createStore({database});await new Promise(r=>server.listen(0,'127.0.0.1',r));return `http://127.0.0.1:${server.address().port}`}
 async function stop(){await new Promise(r=>server.close(r))}
 try{let base=await start();const post=(action,data,cookie)=>fetch(`${base}/api/${action}`,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});const credentials={email:'teste@example.test',password:'SenhaExclusiva123'};
 assert.equal((await fetch(base)).status,200);for(const p of products)assert.equal((await fetch(base+p.image)).status,200,p.name);
 const registered=await post('register',credentials);assert.equal(registered.status,201);const raw=registered.headers.get('set-cookie');assert.match(raw,/HttpOnly/);assert.match(raw,/SameSite=Strict/);const cookie=raw.split(';')[0];assert.equal((await (await fetch(base+'/api/me',{headers:{Cookie:cookie}})).json()).user.email,credentials.email);
 assert.equal((await post('register',credentials)).status,409);assert.equal((await post('logout',{},cookie)).status,200);assert.equal((await (await fetch(base+'/api/me',{headers:{Cookie:cookie}})).json()).user,null);await stop();base=await start();assert.equal((await post('login',{...credentials,password:'incorrect123'})).status,401);assert.equal((await post('login',credentials)).status,200);
 }finally{if(server?.listening)await stop();await rm(dir,{recursive:true,force:true})}
});
