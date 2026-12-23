/* Logo defaults (Design → Header, logo and menus → Logo), kept free of imports so data.js and core.js can both use them. */
export const SILVER_PRESETS={
  classic:["#868b92","#f4f5f7","#a4a9b0","#e6e8eb","#767b82"],
  bright:["#bfc5cc","#ffffff","#d5d9de","#f6f7f9","#adb3ba"],
  steel:["#4b5159","#c8cdd4","#69707a","#a9afb7","#3d434a"]
};
/* Small / medium / large: a named size per place (Omar 2026-12-03). Empty uses the exact px size. */
export const LOGO_SIZES={ header:{s:26,m:34,l:46}, menu:{s:30,m:38,l:52}, footer:{s:22,m:28,l:40}, loader:{s:170,m:238,l:330}, modal:{s:22,m:30,l:42}, block:{s:60,m:90,l:140} };
/** A place's logo size in px: its named size (small, medium, large) or its exact size, else the default. */
export function logoSize(place,P){
  const k=place==="loader"?"width":"height", named=(LOGO_SIZES[place]||{})[P&&P.sizeName];
  return named||+(P&&P[k])||((LOGO_DEFAULTS.places[place]||{})[k])||0;
}
export const LOGO_DEFAULTS={ white:"", colour:"", versions:[], mono:{ from:"white" },
  silver:{ from:"white", preset:"classic", angle:115, dark:"#7b8087", light:"#f4f5f7", shine:"none", shineTime:4 },
  places:{ header:{dark:"auto",light:"auto",hero:"auto",height:34,phone:0}, menu:{dark:"auto",light:"auto",height:38,phone:0},
    footer:{show:false,dark:"auto",light:"auto",height:28,phone:0}, loader:{dark:"auto",light:"auto",width:238,phone:0},
    modal:{show:true,dark:"auto",light:"auto",height:30,phone:0} } };
