const entries = [
 ['adi2000','adidas Adi2000','adidas',75000,'adi2000.png'],['air-force','Nike Air Force 1','Nike',80000,'air-force.png'],['airmax','Nike Air Max 97','Nike',90000,'airmax.png'],['dunk','Nike Dunk Low SE','Nike',90000,'dunk.png'],['jordan-a','Air Jordan 1 Mid','Jordan',99999,'jordan-A.png'],['jordan-b','Air Jordan 1 Mid (B)','Jordan',99999,'Jordan-B.png'],['jordan-se','Air Jordan 1 Mid SE','Jordan',99999,'Jordan-SE.png'],['jordan6','Jordan 6 Retro','Jordan',140000,'jordan6.png'],['jordan7','Jordan 6 Rings','Jordan',110000,'jordan7.png'],['lebron','Nike LeBron Witness VII','Nike',85000,'lebron.png'],['new-balance','New Balance BB550','New Balance',85000,'new-balance.png'],['nmd','adidas NMD V3','adidas',110000,'nmd.png'],['ozelia','adidas Ozelia','adidas',70000,'ozelia.png'],['ozweego','adidas Ozweego','adidas',80000,'ozweego.png'],['ultraboost','adidas Ultraboost','adidas',99900,'ultrabost.png']
];
export const products = entries.map(([id,name,brand,price,file])=>({id,name,brand,price,image:`/assets/sneakers/${file}`}));
export const sizes = [36,37,38,39,40,41,42,43,44];
export const money = cents => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export function validCart(items) { return Array.isArray(items) ? items.filter(x=>x&&products.some(p=>p.id===x.id)&&sizes.includes(x.size)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=99) : []; }
export const total = items => validCart(items).reduce((sum,x)=>sum+products.find(p=>p.id===x.id).price*x.qty,0);
