// Game Theory Core Toolkit (Research Grade)
// Features:
// 1) Nash equilibria (2x2: closed-form mixed; 3x3: support enumeration)
// 2) Correlated equilibrium (CE) via linear programming (two-phase simplex)
// 3) Welfare frontier over CE (min/max)
// 4) Evolutionary dynamics (replicator ODE approximation) + ESS checks (symmetric 2x2)
// 5) Reproducible Markdown report export

const EPS = 1e-9;

function clamp01(x){ return Math.max(0, Math.min(1, x)); }
function fmt(x, d=6){ return Number.isFinite(x) ? x.toFixed(d) : String(x); }
function nearly(a,b,eps=1e-8){ return Math.abs(a-b) <= eps; }

function qs(sel){ return document.querySelector(sel); }
function qsa(sel){ return Array.from(document.querySelectorAll(sel)); }

async function copyToClipboard(text){ await navigator.clipboard.writeText(text); }

function downloadText(filename, text){
  const blob = new Blob([text], {type: "text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

// ----------------- tabs -----------------
function initTabs(){
  const tabs = qsa("#tabs .tab");
  const panels = qsa(".panel");
  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      const id = btn.dataset.tab;
      panels.forEach(p => p.classList.remove("show"));
      qs("#"+id).classList.add("show");
    });
  });
}

// ----------------- 2x2 input -----------------
const ids2 = ["a11","b11","a12","b12","a21","b21","a22","b22"];
const el2 = Object.fromEntries(ids2.map(id => [id, qs("#"+id)]));
const out2 = qs("#out2");

function get2(){
  const g = {};
  for (const id of ids2){
    let v = parseFloat(el2[id].value);
    if (!Number.isFinite(v)) v = 0;
    g[id] = v;
  }
  return {
    A: [[g.a11, g.a12],[g.a21, g.a22]],
    B: [[g.b11, g.b12],[g.b21, g.b22]]
  };
}

function reset2(){ ids2.forEach(id => el2[id].value = 0); }

function set2(A,B){
  el2.a11.value = A[0][0]; el2.a12.value = A[0][1];
  el2.a21.value = A[1][0]; el2.a22.value = A[1][1];
  el2.b11.value = B[0][0]; el2.b12.value = B[0][1];
  el2.b21.value = B[1][0]; el2.b22.value = B[1][1];
}

function preset2(kind){
  if (kind === "pd"){
    set2([[-1,-3],[0,-2]],[[-1,0],[-3,-2]]);
  } else if (kind === "mp"){
    set2([[1,-1],[-1,1]],[[-1,1],[1,-1]]);
  } else if (kind === "stag"){
    set2([[4,0],[3,2]],[[4,3],[0,2]]);
  }
}

function encode2ToURL(){
  const {A,B} = get2();
  const flat = [A[0][0],B[0][0],A[0][1],B[0][1],A[1][0],B[1][0],A[1][1],B[1][1]];
  const q = flat.map(x => encodeURIComponent(String(x))).join(",");
  const params = new URLSearchParams(location.search);
  params.set("g2", q);
  return `${location.origin}${location.pathname}?${params.toString()}`;
}
function load2FromURL(){
  const params = new URLSearchParams(location.search);
  const g2 = params.get("g2");
  if (!g2) return false;
  const arr = g2.split(",").map(x => parseFloat(decodeURIComponent(x)));
  if (arr.length !== 8 || arr.some(v => !Number.isFinite(v))) return false;
  el2.a11.value = arr[0]; el2.b11.value = arr[1];
  el2.a12.value = arr[2]; el2.b12.value = arr[3];
  el2.a21.value = arr[4]; el2.b21.value = arr[5];
  el2.a22.value = arr[6]; el2.b22.value = arr[7];
  return true;
}

// ----------------- 3x3 input -----------------
const ids3 = [
  "A11","B11","A12","B12","A13","B13",
  "A21","B21","A22","B22","A23","B23",
  "A31","B31","A32","B32","A33","B33"
];
const el3 = Object.fromEntries(ids3.map(id => [id, qs("#"+id)]));
const out3 = qs("#out3");

function get3(){
  const g = {};
  for (const id of ids3){
    let v = parseFloat(el3[id].value);
    if (!Number.isFinite(v)) v = 0;
    g[id] = v;
  }
  return {
    A: [
      [g.A11, g.A12, g.A13],
      [g.A21, g.A22, g.A23],
      [g.A31, g.A32, g.A33],
    ],
    B: [
      [g.B11, g.B12, g.B13],
      [g.B21, g.B22, g.B23],
      [g.B31, g.B32, g.B33],
    ]
  };
}

function reset3(){ ids3.forEach(id => el3[id].value = 0); }

function set3(A,B){
  for (let i=1;i<=3;i++){
    for (let j=1;j<=3;j++){
      el3[`A${i}${j}`].value = A[i-1][j-1];
      el3[`B${i}${j}`].value = B[i-1][j-1];
    }
  }
}

function preset3(kind){
  if (kind === "rps"){
    const A = [
      [0,-1,1],
      [1,0,-1],
      [-1,1,0]
    ];
    const B = A.map(r => r.map(v => -v));
    set3(A,B);
  } else if (kind === "coord"){
    const A = [[3,0,0],[0,3,0],[0,0,3]];
    const B = [[3,0,0],[0,3,0],[0,0,3]];
    set3(A,B);
  }
}

function encode3ToURL(){
  const {A,B} = get3();
  const flat = [];
  for (let i=0;i<3;i++){
    for (let j=0;j<3;j++){
      flat.push(A[i][j], B[i][j]);
    }
  }
  const q = flat.map(x => encodeURIComponent(String(x))).join(",");
  const params = new URLSearchParams(location.search);
  params.set("g3", q);
  return `${location.origin}${location.pathname}?${params.toString()}`;
}
function load3FromURL(){
  const params = new URLSearchParams(location.search);
  const g3 = params.get("g3");
  if (!g3) return false;
  const arr = g3.split(",").map(x => parseFloat(decodeURIComponent(x)));
  if (arr.length !== 18 || arr.some(v => !Number.isFinite(v))) return false;
  let k = 0;
  for (let i=1;i<=3;i++){
    for (let j=1;j<=3;j++){
      el3[`A${i}${j}`].value = arr[k++];
      el3[`B${i}${j}`].value = arr[k++];
    }
  }
  return true;
}

// ----------------- Nash: 2x2 -----------------
function bestResponses2(A,B){
  const brRowToL = (A[0][0] === A[1][0]) ? ["U","D"] : (A[0][0] > A[1][0] ? ["U"] : ["D"]);
  const brRowToR = (A[0][1] === A[1][1]) ? ["U","D"] : (A[0][1] > A[1][1] ? ["U"] : ["D"]);
  const brColToU = (B[0][0] === B[0][1]) ? ["L","R"] : (B[0][0] > B[0][1] ? ["L"] : ["R"]);
  const brColToD = (B[1][0] === B[1][1]) ? ["L","R"] : (B[1][0] > B[1][1] ? ["L"] : ["R"]);
  return {brRowToL, brRowToR, brColToU, brColToD};
}

function pureNE2(A,B,br){
  const profiles = [
    {r:"U", c:"L", i:0, j:0},
    {r:"U", c:"R", i:0, j:1},
    {r:"D", c:"L", i:1, j:0},
    {r:"D", c:"R", i:1, j:1},
  ];
  const res = [];
  for (const p of profiles){
    const rowBR = (p.c==="L") ? br.brRowToL : br.brRowToR;
    const colBR = (p.r==="U") ? br.brColToU : br.brColToD;
    if (rowBR.includes(p.r) && colBR.includes(p.c)){
      res.push({ ...p, pay: [A[p.i][p.j], B[p.i][p.j]] });
    }
  }
  return res;
}

function dominance2(A,B){
  const uVsD_L = A[0][0] - A[1][0];
  const uVsD_R = A[0][1] - A[1][1];
  const row = (uVsD_L>0 && uVsD_R>0) ? "U strictly dominates D"
           : (uVsD_L>=0 && uVsD_R>=0 && (uVsD_L>0 || uVsD_R>0)) ? "U weakly dominates D"
           : (uVsD_L<0 && uVsD_R<0) ? "D strictly dominates U"
           : (uVsD_L<=0 && uVsD_R<=0 && (uVsD_L<0 || uVsD_R<0)) ? "D weakly dominates U"
           : "No dominance (Row)";

  const lVsR_U = B[0][0] - B[0][1];
  const lVsR_D = B[1][0] - B[1][1];
  const col = (lVsR_U>0 && lVsR_D>0) ? "L strictly dominates R"
           : (lVsR_U>=0 && lVsR_D>=0 && (lVsR_U>0 || lVsR_D>0)) ? "L weakly dominates R"
           : (lVsR_U<0 && lVsR_D<0) ? "R strictly dominates L"
           : (lVsR_U<=0 && lVsR_D<=0 && (lVsR_U<0 || lVsR_D<0)) ? "R weakly dominates L"
           : "No dominance (Col)";
  return {row, col};
}

function mixedNE2(A,B){
  const denomQ = (A[0][0] - A[0][1] - A[1][0] + A[1][1]);
  const q = denomQ === 0 ? NaN : (A[1][1] - A[0][1]) / denomQ;
  const denomP = (B[0][0] - B[1][0] - B[0][1] + B[1][1]);
  const p = denomP === 0 ? NaN : (B[1][1] - B[1][0]) / denomP;

  const feasible = Number.isFinite(p) && Number.isFinite(q) && p>=0 && p<=1 && q>=0 && q<=1;
  if (!feasible) return {feasible:false, p, q};

  const EU = q*A[0][0] + (1-q)*A[0][1];
  const ED = q*A[1][0] + (1-q)*A[1][1];
  const EL = p*B[0][0] + (1-p)*B[1][0];
  const ER = p*B[0][1] + (1-p)*B[1][1];
  return {feasible:true, p, q, rowIndiff:{EU,ED,diff:EU-ED}, colIndiff:{EL,ER,diff:EL-ER}};
}

function welfare2(A,B){
  const prof = [
    {name:"(U,L)", i:0,j:0},
    {name:"(U,R)", i:0,j:1},
    {name:"(D,L)", i:1,j:0},
    {name:"(D,R)", i:1,j:1},
  ];
  const w = prof.map(p => ({...p, a:A[p.i][p.j], b:B[p.i][p.j], sw:A[p.i][p.j]+B[p.i][p.j]}));
  w.sort((x,y) => y.sw - x.sw);
  return w;
}

function analyze2(){
  const {A,B} = get2();
  const br = bestResponses2(A,B);
  const ne = pureNE2(A,B,br);
  const dom = dominance2(A,B);
  const mix = mixedNE2(A,B);
  const w = welfare2(A,B);

  let s="";
  s += "Best responses:\n";
  s += `  Row BR to L: ${br.brRowToL.join(", ")}\n`;
  s += `  Row BR to R: ${br.brRowToR.join(", ")}\n`;
  s += `  Col BR to U: ${br.brColToU.join(", ")}\n`;
  s += `  Col BR to D: ${br.brColToD.join(", ")}\n\n`;

  s += "Pure Nash equilibria:\n";
  if (ne.length===0) s += "  (none)\n";
  for (const e of ne){
    s += `  (${e.r},${e.c}) payoffs = (${e.pay[0]}, ${e.pay[1]})\n`;
  }
  s += "\n";

  s += "Dominance:\n";
  s += `  ${dom.row}\n`;
  s += `  ${dom.col}\n\n`;

  s += "Mixed Nash (2×2 indifference) + verification:\n";
  if (mix.feasible){
    s += `  p* = P(Row plays U) = ${fmt(mix.p)}\n`;
    s += `  q* = P(Col plays L) = ${fmt(mix.q)}\n`;
    s += `  Row indifference: EU=${fmt(mix.rowIndiff.EU)}  ED=${fmt(mix.rowIndiff.ED)}  (EU-ED=${fmt(mix.rowIndiff.diff)})\n`;
    s += `  Col indifference: EL=${fmt(mix.colIndiff.EL)}  ER=${fmt(mix.colIndiff.ER)}  (EL-ER=${fmt(mix.colIndiff.diff)})\n`;
  } else {
    s += `  Not feasible / not identified (p=${fmt(mix.p)}, q=${fmt(mix.q)})\n`;
  }
  s += "\n";

  s += "Top social welfare outcomes (A+B):\n";
  for (let i=0;i<Math.min(4,w.length);i++){
    const t = w[i];
    s += `  ${t.name}: A=${t.a}, B=${t.b}, SW=${t.sw}\n`;
  }
  out2.textContent = s;
}

// ----------------- Nash: 3x3 -----------------
function subsets(arr){
  const res=[];
  const n=arr.length;
  for (let mask=1; mask<(1<<n); mask++){
    const s=[];
    for (let i=0;i<n;i++) if (mask & (1<<i)) s.push(arr[i]);
    res.push(s);
  }
  return res;
}

function solveLinear(A,b,eps=1e-12){
  const n=A.length;
  const M=A.map((row,i)=>row.slice().concat([b[i]]));
  let r=0;
  for (let c=0;c<n && r<n;c++){
    let piv=r;
    for (let i=r+1;i<n;i++){
      if (Math.abs(M[i][c])>Math.abs(M[piv][c])) piv=i;
    }
    if (Math.abs(M[piv][c])<eps) continue;
    [M[r],M[piv]]=[M[piv],M[r]];
    const div=M[r][c];
    for (let j=c;j<=n;j++) M[r][j]/=div;
    for (let i=0;i<n;i++){
      if (i===r) continue;
      const f=M[i][c];
      if (Math.abs(f)<1e-15) continue;
      for (let j=c;j<=n;j++) M[i][j]-=f*M[r][j];
    }
    r++;
  }
  const x=new Array(n).fill(0);
  for (let i=0;i<n;i++){
    let lead=-1;
    for (let j=0;j<n;j++){
      if (Math.abs(M[i][j])>eps){ lead=j; break; }
    }
    if (lead===-1){
      if (Math.abs(M[i][n])>eps) return {ok:false,x:null};
      continue;
    }
    x[lead]=M[i][n];
  }
  return {ok:true,x};
}

function pureNE3(A,B){
  const rows=[0,1,2], cols=[0,1,2];
  const res=[];
  for (const i of rows){
    for (const j of cols){
      let maxA=-Infinity, maxB=-Infinity;
      for (const ii of rows) maxA=Math.max(maxA, A[ii][j]);
      for (const jj of cols) maxB=Math.max(maxB, B[i][jj]);
      if (nearly(A[i][j],maxA,1e-9) && nearly(B[i][j],maxB,1e-9)){
        res.push({i,j,a:A[i][j],b:B[i][j]});
      }
    }
  }
  return res;
}

function expectedRowPayoff(A,i,y){ return A[i][0]*y[0]+A[i][1]*y[1]+A[i][2]*y[2]; }
function expectedColPayoff(B,j,x){ return B[0][j]*x[0]+B[1][j]*x[1]+B[2][j]*x[2]; }

function supportEnumeration3(A,B){
  const rows=[0,1,2], cols=[0,1,2];
  const rowSubs=subsets(rows), colSubs=subsets(cols);
  const sols=[];
  for (const S of rowSubs){
    for (const T of colSubs){
      const yVars=T.length;
      const eqY=(S.length-1)+1;
      if (eqY!==yVars) continue;
      const i0=S[0];

      const AY=[], bY=[];
      for (let k=1;k<S.length;k++){
        const ik=S[k];
        const row=[];
        for (const j of T) row.push(A[ik][j]-A[i0][j]);
        AY.push(row); bY.push(0);
      }
      AY.push(new Array(yVars).fill(1)); bY.push(1);
      const solY=solveLinear(AY,bY);
      if (!solY.ok) continue;

      let y=[0,0,0];
      for (let t=0;t<T.length;t++) y[T[t]]=solY.x[t];
      if (y.some(v=>v<-1e-9)) continue;
      const sumy=y[0]+y[1]+y[2];
      if (sumy<=0) continue;
      y=y.map(v=>v/sumy);

      const xVars=S.length;
      const eqX=(T.length-1)+1;
      if (eqX!==xVars) continue;
      const j0=T[0];

      const AX=[], bX=[];
      for (let k=1;k<T.length;k++){
        const jk=T[k];
        const row=[];
        for (const i of S) row.push(B[i][jk]-B[i][j0]);
        AX.push(row); bX.push(0);
      }
      AX.push(new Array(xVars).fill(1)); bX.push(1);
      const solX=solveLinear(AX,bX);
      if (!solX.ok) continue;

      let x=[0,0,0];
      for (let s=0;s<S.length;s++) x[S[s]]=solX.x[s];
      if (x.some(v=>v<-1e-9)) continue;
      const sumx=x[0]+x[1]+x[2];
      if (sumx<=0) continue;
      x=x.map(v=>v/sumx);

      const vR=expectedRowPayoff(A,i0,y);
      let okRow=true;
      for (const i of rows){
        const ui=expectedRowPayoff(A,i,y);
        if (S.includes(i)){
          if (Math.abs(ui-vR)>1e-6) okRow=false;
        } else {
          if (ui>vR+1e-6) okRow=false;
        }
      }
      if (!okRow) continue;

      const vC=expectedColPayoff(B,j0,x);
      let okCol=true;
      for (const j of cols){
        const uj=expectedColPayoff(B,j,x);
        if (T.includes(j)){
          if (Math.abs(uj-vC)>1e-6) okCol=false;
        } else {
          if (uj>vC+1e-6) okCol=false;
        }
      }
      if (!okCol) continue;

      const key=`${x.map(v=>fmt(v,4)).join(",")}|${y.map(v=>fmt(v,4)).join(",")}`;
      if (!sols.some(z=>z.key===key)) sols.push({x,y,vR,vC,S,T,key});
    }
  }
  return sols;
}

function analyze3(){
  const {A,B} = get3();
  const pure=pureNE3(A,B);
  const mixed=supportEnumeration3(A,B);
  const rn=["A","B","C"], cn=["X","Y","Z"];
  let s="";
  s += "Pure Nash equilibria:\n";
  if (pure.length===0) s += "  (none)\n";
  for (const e of pure){
    s += `  (${rn[e.i]},${cn[e.j]}) payoffs = (${e.a}, ${e.b})\n`;
  }
  s += "\n";
  s += "Mixed Nash equilibria (support enumeration) + verification:\n";
  if (mixed.length===0){
    s += "  (none found)\n";
  } else {
    mixed.forEach((m,idx) => {
      s += `  #${idx+1}\n`;
      s += `    x = [${fmt(m.x[0])}, ${fmt(m.x[1])}, ${fmt(m.x[2])}]  support={${m.S.map(i=>rn[i]).join(",")}}\n`;
      s += `    y = [${fmt(m.y[0])}, ${fmt(m.y[1])}, ${fmt(m.y[2])}]  support={${m.T.map(j=>cn[j]).join(",")}}\n`;
      s += `    Payoffs: Row=${fmt(m.vR)}, Col=${fmt(m.vC)}\n\n`;
    });
  }
  out3.textContent = s;
}

// ----------------- CE LP (two-phase simplex) -----------------
function buildCE_LP(A,B){
  const m=A.length, n=A[0].length;
  const K=m*n;
  const Aineq=[], bineq=[];
  for (let i=0;i<m;i++){
    for (let ip=0;ip<m;ip++){
      if (ip===i) continue;
      const row=new Array(K).fill(0);
      for (let j=0;j<n;j++) row[i*n+j] = (A[ip][j]-A[i][j]);
      Aineq.push(row); bineq.push(0);
    }
  }
  for (let j=0;j<n;j++){
    for (let jp=0;jp<n;jp++){
      if (jp===j) continue;
      const row=new Array(K).fill(0);
      for (let i=0;i<m;i++) row[i*n+j] = (B[i][jp]-B[i][j]);
      Aineq.push(row); bineq.push(0);
    }
  }
  const Aeq=[new Array(K).fill(1)];
  const beq=[1];
  return {Aineq,bineq,Aeq,beq,K,m,n};
}

function simplexTwoPhase({Aineq,bineq,Aeq,beq,c}){
  const mI=Aineq.length, mE=Aeq.length, n0=c.length;
  const n=n0+mI+mE;
  const rows=mI+mE;
  const tab=Array.from({length:rows+1},()=>new Array(n+1).fill(0));

  // <= rows with slack
  for (let i=0;i<mI;i++){
    for (let j=0;j<n0;j++) tab[i][j]=Aineq[i][j];
    tab[i][n0+i]=1;
    tab[i][n]=bineq[i];
  }
  // = rows with artificial
  for (let k=0;k<mE;k++){
    const r=mI+k;
    for (let j=0;j<n0;j++) tab[r][j]=Aeq[k][j];
    tab[r][n0+mI+k]=1;
    tab[r][n]=beq[k];
  }

  const basis=new Array(rows);
  for (let i=0;i<mI;i++) basis[i]=n0+i;
  for (let k=0;k<mE;k++) basis[mI+k]=n0+mI+k;

  function pivot(pRow,pCol){
    const piv=tab[pRow][pCol];
    if (Math.abs(piv)<1e-15) return false;
    for (let j=0;j<=n;j++) tab[pRow][j]/=piv;
    for (let i=0;i<=rows;i++){
      if (i===pRow) continue;
      const f=tab[i][pCol];
      if (Math.abs(f)<1e-15) continue;
      for (let j=0;j<=n;j++) tab[i][j]-=f*tab[pRow][j];
    }
    basis[pRow]=pCol;
    return true;
  }

  function simplex(){
    while(true){
      let enter=-1; let best=0;
      for (let j=0;j<n;j++){
        const rc=tab[rows][j];
        if (rc < best-1e-12){ best=rc; enter=j; }
      }
      if (enter===-1) return {status:"optimal"};
      let leave=-1; let minRatio=Infinity;
      for (let i=0;i<rows;i++){
        const a=tab[i][enter];
        if (a>1e-12){
          const ratio=tab[i][n]/a;
          if (ratio<minRatio-1e-12){ minRatio=ratio; leave=i; }
        }
      }
      if (leave===-1) return {status:"unbounded"};
      pivot(leave,enter);
    }
  }

  // Phase I objective: maximize -sum(artificial)
  for (let j=0;j<=n;j++) tab[rows][j]=0;
  for (let k=0;k<mE;k++){
    tab[rows][n0+mI+k] = -1;
  }
  // eliminate objective wrt basis
  for (let i=0;i<rows;i++){
    const bj=basis[i];
    const coeff=tab[rows][bj];
    if (Math.abs(coeff)>1e-12){
      for (let j=0;j<=n;j++) tab[rows][j]-=coeff*tab[i][j];
    }
  }
  const r1=simplex();
  if (r1.status!=="optimal") return {ok:false,status:"phase1_"+r1.status};
  const phase1Obj=tab[rows][n];
  if (Math.abs(phase1Obj)>1e-7) return {ok:false,status:"infeasible"};

  // Phase II: maximize c^T x
  for (let j=0;j<=n;j++) tab[rows][j]=0;
  for (let j=0;j<n0;j++) tab[rows][j] = -c[j];
  for (let i=0;i<rows;i++){
    const bj=basis[i];
    const coeff=tab[rows][bj];
    if (Math.abs(coeff)>1e-12){
      for (let j=0;j<=n;j++) tab[rows][j]-=coeff*tab[i][j];
    }
  }
  const r2=simplex();
  if (r2.status!=="optimal") return {ok:false,status:"phase2_"+r2.status};

  const x=new Array(n0).fill(0);
  for (let i=0;i<rows;i++){
    const bj=basis[i];
    if (bj<n0) x[bj]=tab[i][n];
  }
  return {ok:true,status:"optimal",x,obj:tab[rows][n]};
}

function ceObjectiveVector(A,B,mode){
  const m=A.length,n=A[0].length;
  const c=[];
  for (let i=0;i<m;i++){
    for (let j=0;j<n;j++){
      if (mode==="row_max") c.push(A[i][j]);
      else if (mode==="col_max") c.push(B[i][j]);
      else if (mode==="welfare_min") c.push(-(A[i][j]+B[i][j]));
      else c.push(A[i][j]+B[i][j]);
    }
  }
  return c;
}

function ceSolve(A,B,mode){
  const lp=buildCE_LP(A,B);
  const c=ceObjectiveVector(A,B,mode);
  const res=simplexTwoPhase({...lp,c});
  if (!res.ok) return {ok:false,status:res.status};
  let obj=res.obj;
  if (mode==="welfare_min") obj = -obj;
  return {ok:true,status:"optimal",pi:res.x,obj,meta:lp};
}

function ceStats(A,B,pi,m,n){
  let ER=0,EC=0;
  const rowMarg=new Array(m).fill(0);
  const colMarg=new Array(n).fill(0);
  for (let i=0;i<m;i++){
    for (let j=0;j<n;j++){
      const p=pi[i*n+j];
      rowMarg[i]+=p;
      colMarg[j]+=p;
      ER += p*A[i][j];
      EC += p*B[i][j];
    }
  }
  return {ER,EC,SW:ER+EC,rowMarg,colMarg};
}

function ceVerifyIneq(A,B,pi,m,n){
  const rows=[];
  for (let i=0;i<m;i++){
    for (let ip=0;ip<m;ip++){
      if (ip===i) continue;
      let lhs=0;
      for (let j=0;j<n;j++){
        lhs += pi[i*n+j]*(A[i][j]-A[ip][j]);
      }
      rows.push({type:"row",from:i,to:ip,lhs});
    }
  }
  const cols=[];
  for (let j=0;j<n;j++){
    for (let jp=0;jp<n;jp++){
      if (jp===j) continue;
      let lhs=0;
      for (let i=0;i<m;i++){
        lhs += pi[i*n+j]*(B[i][j]-B[i][jp]);
      }
      cols.push({type:"col",from:j,to:jp,lhs});
    }
  }
  return {rows,cols};
}

const outCE = qs("#outCE");
let lastCE = null;

function renderCE(A,B,solveRes,objMode){
  const m=A.length,n=A[0].length;
  if (!solveRes.ok){
    outCE.textContent = `CE solver status: ${solveRes.status}`;
    lastCE=null;
    return;
  }
  const pi=solveRes.pi;
  const st=ceStats(A,B,pi,m,n);
  const ver=ceVerifyIneq(A,B,pi,m,n);

  let s="";
  s += `CE objective (${objMode}): ${fmt(solveRes.obj)}\n`;
  s += `Expected payoffs: Row=${fmt(st.ER)}  Col=${fmt(st.EC)}  Welfare=${fmt(st.SW)}\n`;
  s += `Row marginal: [${st.rowMarg.map(v=>fmt(v,4)).join(", ")}]\n`;
  s += `Col marginal: [${st.colMarg.map(v=>fmt(v,4)).join(", ")}]\n\n`;

  s += "Joint distribution π(i,j):\n";
  for (let i=0;i<m;i++){
    const row=[];
    for (let j=0;j<n;j++) row.push(fmt(pi[i*n+j],5));
    s += `  i=${i}: [${row.join(", ")}]\n`;
  }
  s += "\n";

  const minRow = Math.min(...ver.rows.map(r=>r.lhs));
  const minCol = Math.min(...ver.cols.map(r=>r.lhs));
  s += "Incentive constraints check (should be >= 0):\n";
  s += `  min row deviation LHS = ${fmt(minRow)}\n`;
  s += `  min col deviation LHS = ${fmt(minCol)}\n\n`;

  s += "Selected deviation constraints (LHS):\n";
  const sample = ver.rows.slice(0, Math.min(6, ver.rows.length)).concat(ver.cols.slice(0, Math.min(6, ver.cols.length)));
  for (const r of sample){
    s += `  ${r.type} ${r.from}→${r.to}: ${fmt(r.lhs)}\n`;
  }
  outCE.textContent = s;

  lastCE = {A,B,m,n,pi,stats:st,verify:ver,objMode,objVal:solveRes.obj};
}

function solveCEFromUI(){
  const which=qs("#ceWhich").value;
  const obj=qs("#ceObj").value;
  let A,B;
  if (which==="2x2"){ ({A,B}=get2()); }
  else { ({A,B}=get3()); }
  const res=ceSolve(A,B,obj);
  renderCE(A,B,res,obj);
}

// ----------------- Dynamics + ESS -----------------
const outDyn = qs("#outDyn");
let lastDynLog = "";

function isSymmetric2x2(A,B){
  return nearly(B[0][0],A[0][0]) &&
         nearly(B[0][1],A[1][0]) &&
         nearly(B[1][0],A[0][1]) &&
         nearly(B[1][1],A[1][1]);
}

function essCheckSym2x2(A){
  const A11=A[0][0], A12=A[0][1], A21=A[1][0], A22=A[1][1];
  const U_ess = (A11 > A21 + 1e-12) || (nearly(A11,A21,1e-12) && (A12 > A22 + 1e-12));
  const D_ess = (A22 > A12 + 1e-12) || (nearly(A22,A12,1e-12) && (A21 > A11 + 1e-12));
  return {U_ess,D_ess};
}

function mixedCandidateSym2x2(A){
  const A11=A[0][0], A12=A[0][1], A21=A[1][0], A22=A[1][1];
  const denom=(A11-A12-A21+A22);
  if (Math.abs(denom)<1e-12) return {feasible:false,p:NaN};
  const p=(A22-A12)/denom;
  const feasible=(p>0 && p<1);
  return {feasible,p};
}

function runReplicatorSym2x2(){
  const {A,B} = get2();
  const p0 = clamp01(parseFloat(qs("#p0").value || "0.5"));
  const steps = Math.max(10, Math.min(20000, parseInt(qs("#steps").value || "6000", 10)));
  const dt = Math.max(0.0005, Math.min(0.2, parseFloat(qs("#dt").value || "0.01")));

  let s="";
  const sym=isSymmetric2x2(A,B);
  s += "Symmetry check:\n";
  s += `  symmetric (B = A^T): ${sym}\n\n`;
  if (!sym){
    s += "Dynamics/ESS are computed here for symmetric 2×2 only.\n";
    outDyn.textContent=s; lastDynLog=s; return;
  }

  const ess=essCheckSym2x2(A);
  const mix=mixedCandidateSym2x2(A);

  s += "ESS (pure strategies):\n";
  s += `  U is ESS: ${ess.U_ess}\n`;
  s += `  D is ESS: ${ess.D_ess}\n\n`;

  s += "Interior mixed equilibrium (symmetric):\n";
  if (mix.feasible) s += `  p* = ${fmt(mix.p)}\n`;
  else s += `  none / boundary / not identified (p=${fmt(mix.p)})\n`;
  s += "\n";

  const A11=A[0][0],A12=A[0][1],A21=A[1][0],A22=A[1][1];
  function uU(p){ return p*A11 + (1-p)*A12; }
  function uD(p){ return p*A21 + (1-p)*A22; }

  let p=p0;
  const stride=Math.max(1, Math.floor(steps/20));
  s += "Replicator log:\n";
  for (let t=0;t<=steps;t++){
    const diff=uU(p)-uD(p);
    const dp = dt * p*(1-p)*diff;
    p=clamp01(p+dp);
    if (t%stride===0){
      s += `  t=${t}  p=${fmt(p,6)}  uU-uD=${fmt(diff,6)}\n`;
    }
  }
  s += `\nfinal p=${fmt(p,6)} (steps=${steps}, dt=${dt})\n`;
  const cls=(p<0.02)?"Converged near D":(p>0.98)?"Converged near U":"Converged to interior / mixed or slow drift";
  s += `Classification: ${cls}\n`;

  outDyn.textContent=s;
  lastDynLog=s;
}

// ----------------- Report -----------------
const outReport = qs("#outReport");
let lastReport = "";

function mat2md(M){ return M.map(r=>r.map(v=>String(v)).join(", ")).join("\n"); }
function piToMatrix(pi,m,n){
  const rows=[];
  for (let i=0;i<m;i++){
    const r=[];
    for (let j=0;j<n;j++) r.push(pi[i*n+j]);
    rows.push(r);
  }
  return rows;
}

function reportMarkdown(){
  const {A:A2,B:B2}=get2();
  const {A:A3,B:B3}=get3();

  const br2=bestResponses2(A2,B2);
  const pure2=pureNE2(A2,B2,br2);
  const mix2=mixedNE2(A2,B2);

  const pure3=pureNE3(A3,B3);
  const mix3=supportEnumeration3(A3,B3);

  const ce2_max=ceSolve(A2,B2,"welfare_max");
  const ce2_min=ceSolve(A2,B2,"welfare_min");
  const ce3_max=ceSolve(A3,B3,"welfare_max");
  const ce3_min=ceSolve(A3,B3,"welfare_min");

  let md="";
  md += `# Game Theory Core Toolkit — Research Report\n\n`;
  md += `Generated: ${new Date().toISOString()}\n\n`;

  md += `## Definitions (normal-form)\n`;
  md += `- Mixed strategies lie on simplices: \\(\\Delta_m\\) for Row and \\(\\Delta_n\\) for Column.\n`;
  md += `- A Nash equilibrium satisfies mutual best-response conditions.\n`;
  md += `- A correlated equilibrium (CE) is a joint distribution \\(\\pi(i,j)\\) satisfying incentive constraints.\n\n`;

  md += `## Game 1: 2×2\n\n`;
  md += `### Payoffs\nRow payoff matrix A:\n\n\`\`\`\n${mat2md(A2)}\n\`\`\`\n\n`;
  md += `Column payoff matrix B:\n\n\`\`\`\n${mat2md(B2)}\n\`\`\`\n\n`;

  md += `### Nash equilibria\n**Pure NE:**\n`;
  if (pure2.length===0) md += `- none\n`;
  for (const e of pure2) md += `- (${e.r},${e.c}) with payoffs (${e.pay[0]}, ${e.pay[1]})\n`;
  md += `\n**Mixed NE (closed-form):**\n`;
  if (mix2.feasible){
    md += `- p* = P(Row plays U) = ${mix2.p}\n`;
    md += `- q* = P(Col plays L) = ${mix2.q}\n`;
    md += `- verification: EU-ED=${mix2.rowIndiff.diff}, EL-ER=${mix2.colIndiff.diff}\n`;
  } else {
    md += `- none/undefined (p=${mix2.p}, q=${mix2.q})\n`;
  }
  md += `\n`;

  md += `### Correlated equilibrium (LP)\n`;
  if (ce2_max.ok && ce2_min.ok){
    const stMax=ceStats(A2,B2,ce2_max.pi,2,2);
    const stMin=ceStats(A2,B2,ce2_min.pi,2,2);
    md += `- Welfare-max CE welfare = ${stMax.SW}\n`;
    md += `- Welfare-min CE welfare = ${stMin.SW}\n\n`;
    md += `Welfare-max CE π:\n\n\`\`\`\n${piToMatrix(ce2_max.pi,2,2).map(r=>r.map(v=>fmt(v,6)).join(" ")).join("\n")}\n\`\`\`\n\n`;
  } else {
    md += `- CE solve failed (status max=${ce2_max.status}, min=${ce2_min.status})\n\n`;
  }

  md += `## Game 2: 3×3\n\n`;
  md += `### Payoffs\nRow payoff matrix A:\n\n\`\`\`\n${mat2md(A3)}\n\`\`\`\n\n`;
  md += `Column payoff matrix B:\n\n\`\`\`\n${mat2md(B3)}\n\`\`\`\n\n`;

  const rn=["A","B","C"], cn=["X","Y","Z"];
  md += `### Nash equilibria\n**Pure NE:**\n`;
  if (pure3.length===0) md += `- none\n`;
  for (const e of pure3) md += `- (${rn[e.i]},${cn[e.j]}) with payoffs (${e.a}, ${e.b})\n`;
  md += `\n**Mixed NE (support enumeration):**\n`;
  if (mix3.length===0) md += `- none found\n`;
  mix3.slice(0,5).forEach((m,idx) => {
    md += `- #${idx+1} x=[${m.x.join(", ")}], y=[${m.y.join(", ")}], payoffs=(Row ${m.vR}, Col ${m.vC})\n`;
  });
  if (mix3.length>5) md += `- (truncated; ${mix3.length} total candidates)\n`;
  md += `\n`;

  md += `### Correlated equilibrium (LP)\n`;
  if (ce3_max.ok && ce3_min.ok){
    const stMax=ceStats(A3,B3,ce3_max.pi,3,3);
    const stMin=ceStats(A3,B3,ce3_min.pi,3,3);
    md += `- Welfare-max CE welfare = ${stMax.SW}\n`;
    md += `- Welfare-min CE welfare = ${stMin.SW}\n\n`;
    md += `Welfare-max CE π:\n\n\`\`\`\n${piToMatrix(ce3_max.pi,3,3).map(r=>r.map(v=>fmt(v,6)).join(" ")).join("\n")}\n\`\`\`\n\n`;
  } else {
    md += `- CE solve failed (status max=${ce3_max.status}, min=${ce3_min.status})\n\n`;
  }

  md += `## Dynamics + ESS Notes\n`;
  const sym=isSymmetric2x2(A2,B2);
  md += `- 2×2 symmetric (B=Aᵀ): ${sym}\n`;
  if (sym){
    const ess=essCheckSym2x2(A2);
    const mix=mixedCandidateSym2x2(A2);
    md += `- ESS: U=${ess.U_ess}, D=${ess.D_ess}\n`;
    md += `- Interior mixed equilibrium: ${mix.feasible ? mix.p : "none/NA"}\n`;
  }
  md += `\n## Reproducibility\n`;
  md += `- Report is generated deterministically from the current UI matrices.\n`;
  md += `- CE is solved via an in-browser two-phase simplex.\n`;
  return md;
}

function generateReport(){
  lastReport = reportMarkdown();
  outReport.textContent = lastReport;
}

// ----------------- wiring -----------------
function wire(){
  initTabs();

  // 2x2
  ids2.forEach(id => el2[id].addEventListener("input", analyze2));
  qs("#btn2Reset").addEventListener("click", () => { reset2(); analyze2(); generateReport(); });
  qs("#btn2PD").addEventListener("click", () => { preset2("pd"); analyze2(); generateReport(); });
  qs("#btn2MP").addEventListener("click", () => { preset2("mp"); analyze2(); generateReport(); });
  qs("#btn2Stag").addEventListener("click", () => { preset2("stag"); analyze2(); generateReport(); });
  qs("#btn2Share").addEventListener("click", async () => { await copyToClipboard(encode2ToURL()); alert("2×2 share link copied"); });

  // 3x3
  ids3.forEach(id => el3[id].addEventListener("input", analyze3));
  qs("#btn3Reset").addEventListener("click", () => { reset3(); analyze3(); generateReport(); });
  qs("#btn3RPS").addEventListener("click", () => { preset3("rps"); analyze3(); generateReport(); });
  qs("#btn3Coord").addEventListener("click", () => { preset3("coord"); analyze3(); generateReport(); });
  qs("#btn3Share").addEventListener("click", async () => { await copyToClipboard(encode3ToURL()); alert("3×3 share link copied"); });

  // CE
  qs("#btnSolveCE").addEventListener("click", () => solveCEFromUI());
  qs("#btnCopyCE").addEventListener("click", async () => {
    if (!lastCE){ alert("No CE solved yet."); return; }
    await copyToClipboard(JSON.stringify({
      pi:lastCE.pi,
      expected:lastCE.stats,
      objective:lastCE.objMode,
      objective_value:lastCE.objVal
    }, null, 2));
    alert("CE JSON copied");
  });

  // Dynamics
  qs("#p0").value = "0.50";
  qs("#steps").value = "6000";
  qs("#dt").value = "0.01";
  qs("#btnDyn").addEventListener("click", () => runReplicatorSym2x2());
  qs("#btnCopyDyn").addEventListener("click", async () => { await copyToClipboard(lastDynLog||""); alert("Dynamics log copied"); });

  // Report
  qs("#btnGenReport").addEventListener("click", () => generateReport());
  qs("#btnDownloadReport").addEventListener("click", () => { if (!lastReport) generateReport(); downloadText("game-theory-core-report.md", lastReport); });
  qs("#btnCopyReport").addEventListener("click", async () => { if (!lastReport) generateReport(); await copyToClipboard(lastReport); alert("Report copied"); });

  // init from URL
  const had2=load2FromURL();
  const had3=load3FromURL();
  if (!had2) preset2("pd");
  if (!had3) preset3("rps");
  analyze2();
  analyze3();
  generateReport();
}

wire();
