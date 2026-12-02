import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {mkdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,extname,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const derive=promisify(scrypt), root=fileURLToPath(new URL('../public/',import.meta.url));
const hash=x=>createHash('sha256').update(x).digest('hex');
const DAY=86400000;
export function createStore({database='data/store.sqlite',secure=false}={}){
 if(database!==':memory:')mkdirSync(dirname(resolve(database)),{recursive:true});
 const db=new DatabaseSync(database);db.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,password TEXT NOT NULL);CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);');
 const attempts=new Map();
 function cookie(token,age=86400){return `holdbox_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`}
 function token(req){return /(?:^|;\s*)holdbox_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1]}
 function current(req){const t=token(req);return t?db.prepare('SELECT u.email FROM users u JOIN sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>?').get(hash(t),Date.now())||null:null}
 function signIn(req,res,user){const old=token(req);if(old)db.prepare('DELETE FROM sessions WHERE token=?').run(hash(old));db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());const t=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(t),user.id,Date.now()+DAY);res.setHeader('Set-Cookie',cookie(t));return {user:{email:user.email}}}
 function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 async function body(req){if(!req.headers['content-type']?.startsWith('application/json'))throw Error('invalid');let value='';for await(const chunk of req){value+=chunk;if(value.length>4096)throw Error('invalid')}return JSON.parse(value)}
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  try{
   const url=new URL(req.url,'http://localhost');
   if(url.pathname.startsWith('/api/')){
    const action=url.pathname.slice(5);
    if(action==='me'&&req.method==='GET')return json(res,200,{user:current(req)});
    if(req.method!=='POST'||!['register','login','logout'].includes(action))return json(res,404,{error:'Rota não encontrada.'});
    if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return json(res,403,{error:'Origem inválida.'});
    let fields;try{fields=await body(req)}catch{return json(res,400,{error:'Solicitação inválida.'})}
    if(action==='logout'){const t=token(req);if(t)db.prepare('DELETE FROM sessions WHERE token=?').run(hash(t));res.setHeader('Set-Cookie',cookie('',0));return json(res,200,{user:null})}
    const now=Date.now();for(const [key,val] of attempts)if(val.until<now)attempts.delete(key);const key=req.socket.remoteAddress;const limit=attempts.get(key)||{n:0,until:now+600000};if(++limit.n>20)return json(res,429,{error:'Muitas tentativas. Aguarde alguns minutos.'});attempts.set(key,limit);
    const email=typeof fields?.email==='string'?fields.email.trim().toLowerCase():'';const password=fields?.password;
    if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof password!=='string'||password.length<8||password.length>128)return json(res,400,{error:'Informe um e-mail válido e senha de 8 a 128 caracteres.'});
    let user=db.prepare('SELECT * FROM users WHERE email=?').get(email);
    if(action==='register'){
     if(user)return json(res,409,{error:'Não foi possível cadastrar com este e-mail. Tente entrar.'});
     const salt=randomBytes(16).toString('hex'),digest=(await derive(password,salt,64)).toString('hex');
     try{const result=db.prepare('INSERT INTO users(email,salt,password) VALUES(?,?,?)').run(email,salt,digest);user={id:result.lastInsertRowid,email}}catch{return json(res,409,{error:'Não foi possível cadastrar com este e-mail.'})}
     return json(res,201,signIn(req,res,user));
    }
    const candidate=await derive(password,user?.salt||'holdbox-dummy-salt',64);if(!user||!timingSafeEqual(candidate,Buffer.from(user.password,'hex')))return json(res,401,{error:'E-mail ou senha incorretos.'});return json(res,200,signIn(req,res,user));
   }
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
   const legacy={'/sneakers.html':'/#/catalogo','/loguin.html':'/#/conta','/contato.html':'/#/','/index.html':'/'};if(legacy[url.pathname]){res.writeHead(301,{Location:legacy[url.pathname]});return res.end()}
   const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!path.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(404);return res.end()}
   const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};if(!types[extname(path)]){res.writeHead(404);return res.end()}
   let contents;try{contents=await readFile(path)}catch{res.writeHead(404);return res.end('Não encontrado')};res.writeHead(200,{'Content-Type':types[extname(path)]});res.end(req.method==='HEAD'?undefined:contents);
  }catch{if(!res.headersSent)json(res,500,{error:'Erro interno.'});else res.end()}
 });server.on('close',()=>db.close());return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const port=Number(process.env.PORT||3000);createStore({secure:process.env.NODE_ENV==='production'}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`HoldBox: http://localhost:${port}`))}
