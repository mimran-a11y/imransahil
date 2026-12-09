// Nutrient values per kg (as-fed), typical table values. ME kcal/kg; others %.
const ING = [
 {id:'maize',en:'Maize (corn)',ur:'مکئی',price:85,me:3350,cp:8.5,ca:0.02,ap:0.08,lys:0.26,met:0.18,fib:2.2,max:70},
 {id:'wbran',en:'Wheat bran',ur:'چوکر',price:70,me:1300,cp:15.5,ca:0.14,ap:0.20,lys:0.60,met:0.20,fib:10,max:8},
 {id:'rpol',en:'Rice polish',ur:'چاول پالش',price:75,me:2600,cp:12,ca:0.07,ap:0.20,lys:0.55,met:0.25,fib:7,max:15},
 {id:'sbm',en:'Soybean meal (44%)',ur:'سویابین میل',price:160,me:2230,cp:44,ca:0.29,ap:0.27,lys:2.69,met:0.62,fib:7,max:40},
 {id:'sfm',en:'Sunflower meal',ur:'سورج مکھی کھل',price:90,me:1550,cp:32,ca:0.30,ap:0.20,lys:1.10,met:0.70,fib:20,max:10},
 {id:'cnm',en:'Canola meal',ur:'کینولا میل',price:95,me:2000,cp:36,ca:0.68,ap:0.30,lys:2.00,met:0.70,fib:11,max:10},
 {id:'csm',en:'Cottonseed meal',ur:'بنولہ کھل',price:90,me:2000,cp:40,ca:0.15,ap:0.30,lys:1.60,met:0.50,fib:13,max:5},
 {id:'fish',en:'Fish meal (50%)',ur:'فش میل',price:150,me:2800,cp:50,ca:5.0,ap:2.5,lys:3.5,met:1.3,fib:1,max:8},
 {id:'cgm',en:'Corn gluten meal (60%)',ur:'گلوٹن میل',price:200,me:3700,cp:60,ca:0.05,ap:0.18,lys:1.0,met:1.9,fib:2,max:10},
 {id:'oil',en:'Vegetable oil',ur:'تیل',price:450,me:8800,cp:0,ca:0,ap:0,lys:0,met:0,fib:0,max:4},
 {id:'lime',en:'Limestone',ur:'چونا پتھر',price:15,me:0,cp:0,ca:38,ap:0,lys:0,met:0,fib:0,max:12},
 {id:'dcp',en:'DCP',ur:'ڈی سی پی',price:180,me:0,cp:0,ca:22,ap:18.5,lys:0,met:0,fib:0,max:3},
 {id:'lys',en:'L-Lysine HCl',ur:'لائسین',price:700,me:0,cp:0,ca:0,ap:0,lys:78,met:0,fib:0,max:0.5},
 {id:'meth',en:'DL-Methionine',ur:'میتھیونین',price:1400,me:0,cp:0,ca:0,ap:0,lys:0,met:99,fib:0,max:0.5},
 {id:'salt',en:'Salt',ur:'نمک',price:20,me:0,cp:0,ca:0,ap:0,lys:0,met:0,fib:0,fix:0.3},
 {id:'premix',en:'Vitamin-mineral premix',ur:'پری مکس',price:600,me:0,cp:0,ca:0,ap:0,lys:0,met:0,fib:0,fix:0.5},
];
const NUT = [
 {k:'me',en:'Energy (ME)',ur:'توانائی',u:'kcal/kg',d:0},
 {k:'cp',en:'Crude protein',ur:'پروٹین',u:'%',d:1},
 {k:'ca',en:'Calcium',ur:'کیلشیم',u:'%',d:2},
 {k:'ap',en:'Available phosphorus',ur:'فاسفورس',u:'%',d:2},
 {k:'lys',en:'Lysine',ur:'لائسین',u:'%',d:2},
 {k:'met',en:'Methionine',ur:'میتھیونین',u:'%',d:2},
 {k:'fib',en:'Crude fibre',ur:'فائبر',u:'%',d:1},
];
// min/max targets per feed type
const SPEC = {
 starter:{en:'Broiler starter (0–10 d)',ur:'برائلر سٹارٹر',me:[2975,3050],cp:[22,24],ca:[0.95,1.05],ap:[0.48,0.55],lys:[1.28,null],met:[0.51,null],fib:[null,4.5]},
 grower:{en:'Broiler grower (11–24 d)',ur:'برائلر گروئر',me:[3075,3150],cp:[20,22],ca:[0.85,0.95],ap:[0.43,0.50],lys:[1.15,null],met:[0.47,null],fib:[null,5]},
 finisher:{en:'Broiler finisher (25 d+)',ur:'برائلر فنشر',me:[3150,3250],cp:[18.5,20.5],ca:[0.80,0.90],ap:[0.40,0.48],lys:[1.03,null],met:[0.43,null],fib:[null,5]},
 layer:{en:'Layer (in lay)',ur:'لیئر (انڈے)',me:[2750,2850],cp:[16.5,18],ca:[3.8,4.2],ap:[0.40,0.48],lys:[0.80,null],met:[0.38,null],fib:[null,6]},
};
function buildModel(ings, spec){
  const m={optimize:'cost',opType:'min',constraints:{total:{equal:1}},variables:{}};
  for(const n of NUT){const [lo,hi]=spec[n.k];const c={};if(lo!=null)c.min=lo;if(hi!=null)c.max=hi;m.constraints[n.k]=c;}
  for(const g of ings){
    if(!g.use) continue;
    const v={cost:g.price,total:1};
    for(const n of NUT) v[n.k]=g[n.k]*(n.k==='me'?1:1);
    v['L_'+g.id]=1;
    if(g.fix!=null) m.constraints['L_'+g.id]={equal:g.fix/100};
    else m.constraints['L_'+g.id]={max:(g.max??100)/100};
    m.variables[g.id]=v;
  }
  return m;
}
