const diagnosisItems = [
  ['lung_ca','Cancer / lung cancer record'], ['other_ca','Other cancer'], ['tb','Tuberculosis'], ['copd','COPD / emphysema'],
  ['heart','Heart disease / MI'], ['stroke','Stroke'], ['diabetes','Diabetes'], ['ckd','Chronic kidney disease'],
  ['liver','Liver disease'], ['hiv','HIV/AIDS'], ['hypertension','Hypertension'], ['pregnancy','Pregnancy/postpartum']
];
const symptomItems = [
  ['fever','Fever'], ['cough','Cough'], ['sputum','Sputum'], ['hemoptysis','Coughing blood'], ['dyspnea','Difficulty breathing'],
  ['chestpain','Chest pain'], ['jaundice','Yellow eyes/jaundice'], ['edema','Body/face swelling'], ['no_urine','Stopped urinating'],
  ['vomiting','Vomiting'], ['diarrhea','Diarrhea'], ['blood_stool','Blood in stool'], ['belly_pain','Abdominal pain'], ['belly_mass','Abdominal mass/distension'],
  ['loc','Loss of consciousness'], ['convulsion','Convulsions'], ['paralysis','Paralysis/weakness'], ['stiff_neck','Stiff neck'], ['wasting','Weight loss/wasting']
];
const riskItems = [
  ['smoker','Current/former smoker'], ['alcohol','Heavy alcohol use'], ['injury','Injury/accident'], ['poison','Poisoning/overdose'],
  ['sudden','Sudden death <24h'], ['suspicious','Suspicious/violent/unknown circumstances'], ['no_records','No health records'], ['sick_contacts','Respiratory outbreak/sick contacts']
];
const rules = [
  {name:'Lung cancer / malignant neoplasm of bronchus or lung', icd:'C34.9', base:['lung_ca'], plus:['smoker','cough','dyspnea','hemoptysis','wasting','chestpain','jaundice'], cert:['Acute respiratory failure (J96.0)','Advanced carcinoma of lung (C34.9)'], part2:['Tobacco use (Z72.0)'], note:'Strong when health record documents carcinoma of lung; respiratory failure or pneumonia may be immediate causes.'},
  {name:'Pneumonia, unspecified', icd:'J18.9', base:['fever','cough','dyspnea'], plus:['sputum','sick_contacts','copd','tb','wasting'], cert:['Pneumonia (J18.9)'], part2:['COPD/TB/old age if documented'], note:'Use as UCOD only when no underlying disease such as cancer, stroke, COPD, or TB better explains terminal pneumonia.'},
  {name:'Pulmonary tuberculosis', icd:'A16.2', base:['tb'], plus:['cough','hemoptysis','fever','wasting','dyspnea'], cert:['Respiratory failure (J96.0)','Pulmonary tuberculosis (A16.2)'], part2:[], note:'Consider if known TB or prolonged cough, hemoptysis, fever, and wasting.'},
  {name:'Acute myocardial infarction / ischemic heart disease', icd:'I21.9 / I25.9', base:['heart','chestpain'], plus:['sudden','dyspnea','diabetes','hypertension','smoker'], cert:['Acute myocardial infarction (I21.9)'], part2:['Diabetes/hypertension/tobacco if contributory'], note:'Likely with chest pain, sudden collapse, known heart disease, and vascular risk factors.'},
  {name:'Stroke / cerebrovascular accident', icd:'I64', base:['stroke','paralysis'], plus:['loc','convulsion','hypertension','sudden'], cert:['Cerebrovascular accident/stroke (I64)'], part2:['Hypertension/diabetes if contributory'], note:'Consider with focal paralysis, sudden neurologic deficit, coma, or known prior stroke.'},
  {name:'Chronic kidney disease / renal failure', icd:'N18.9', base:['ckd'], plus:['edema','no_urine','vomiting','hypertension','diabetes'], cert:['Uremia/renal failure (N19)','Chronic kidney disease (N18.9)'], part2:['Diabetes/hypertension if underlying when documented'], note:'If CKD is due to diabetes or hypertension, that disease may become the underlying cause depending on documentation.'},
  {name:'Liver failure / chronic liver disease', icd:'K72.9 / K76.9', base:['liver','jaundice'], plus:['belly_pain','belly_mass','vomiting','alcohol','edema'], cert:['Hepatic failure (K72.9)','Chronic liver disease (K76.9)'], part2:['Alcohol use if documented'], note:'Jaundice shortly before death alone is weak; check for liver diagnosis or metastasis.'},
  {name:'Diabetes mellitus complications', icd:'E14.9', base:['diabetes'], plus:['no_urine','vomiting','loc','infection','edema'], cert:['Diabetes mellitus with complications (E14.9)'], part2:[], note:'Avoid vague “diabetes” alone when a specific complication is known.'},
  {name:'COPD / chronic lower respiratory disease', icd:'J44.9', base:['copd'], plus:['smoker','dyspnea','cough','sputum'], cert:['Acute respiratory failure (J96.0)','COPD (J44.9)'], part2:['Tobacco use (Z72.0)'], note:'Consider in chronic smoker with long-standing dyspnea/cough and COPD diagnosis.'}
];
function renderChecks(id, items){ const box=document.getElementById(id), tpl=document.getElementById('checkTpl'); items.forEach(([key,label])=>{const n=tpl.content.cloneNode(true); const input=n.querySelector('input'); input.name=key; input.value='1'; n.querySelector('span').textContent=label; box.appendChild(n);});}
renderChecks('diagnoses', diagnosisItems); renderChecks('symptoms', symptomItems); renderChecks('risks', riskItems);
function data(){return Object.fromEntries(new FormData(document.getElementById('vaForm')).entries())}
function yes(d,k){return d[k]==='1'}
function scoreRule(rule,d){let s=0; rule.base.forEach(k=>{ if(yes(d,k)) s+=3; }); rule.plus.forEach(k=>{ if(yes(d,k)) s+=1; }); const narrative=(d.narrative||'').toLowerCase(); rule.name.toLowerCase().split(/[ /]+/).forEach(w=>{ if(w.length>4 && narrative.includes(w)) s+=.7; }); return s;}
function analyze(){ const d=data(); const red=[]; ['injury','poison','suspicious'].forEach(k=>{ if(yes(d,k)) red.push(k);}); if(yes(d,'sudden')) red.push('sudden death');
 const ranked=rules.map(r=>({...r,score:scoreRule(r,d)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
 const box=document.getElementById('resultBox'); if(!ranked.length){box.innerHTML='<div class="empty">Insufficient data. Add narrative, symptoms, known diagnoses, and risk factors. Consider certifying as pending investigation or refer as appropriate rather than guessing.</div>'; return;}
 let html=''; if(red.length){html+=`<div class="score"><h3>Medico-legal / referral flags</h3><p><b>${red.join(', ')}</b></p><p>For unattended deaths with injury, poisoning, suspicious/violent circumstances, or sudden unexplained death, do not rely on VA alone. Refer for medico-legal evaluation according to local protocol.</p></div>`;}
 html+='<h3>Top possible causes</h3>'; ranked.forEach((r,i)=>{let conf=r.score>=6?'High':r.score>=3?'Moderate':'Low'; let cls=conf==='High'?'':conf==='Moderate'?'med':'low'; html+=`<div class="score"><span class="badge ${cls}">${conf}</span><h3>${i+1}. ${r.name}</h3><p><b>ICD-10:</b> ${r.icd} &nbsp; <b>Score:</b> ${r.score.toFixed(1)}</p><p>${r.note}</p></div>`;});
 const top=ranked[0]; html+=`<h3>Draft Philippine Certificate of Death wording</h3><div class="cert">Part I\na. ${top.cert[0]||top.name}\n${top.cert[1]?`b. ${top.cert[1]}\n`:''}${top.cert[2]?`c. ${top.cert[2]}\n`:''}\nPart II\n${top.part2.length?top.part2.map(x=>'• '+x).join('\n'):'• Other significant conditions: specify only if contributory and documented'}\n\nSuggested underlying cause: ${top.name} — ${top.icd}\n\nCertifier note: Review clinical records, interview reliability, duration of illness, and medico-legal exclusions before signing.</div>`;
 html+='<div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div>'; box.innerHTML=html; }
document.getElementById('analyzeBtn').onclick=analyze;
document.getElementById('saveBtn').onclick=()=>{const d=data(); d.savedAt=new Date().toISOString(); const arr=JSON.parse(localStorage.getItem('vaCases')||'[]'); arr.unshift(d); localStorage.setItem('vaCases',JSON.stringify(arr)); loadCases(); alert('Saved offline on this iPad/browser.');};
function loadCases(){const arr=JSON.parse(localStorage.getItem('vaCases')||'[]'); document.getElementById('casesList').innerHTML=arr.map((c,i)=>`<div class="case"><b>${c.name||'Unnamed case'}</b><br>${c.age||'?'} y/o ${c.sex||''} • ${c.dod||''}<br><small>Saved ${new Date(c.savedAt).toLocaleString()}</small></div>`).join('')||'<p>No saved cases yet.</p>';}
document.getElementById('loadCasesBtn').onclick=loadCases; loadCases();
document.getElementById('exportAllBtn').onclick=()=>{const blob=new Blob([localStorage.getItem('vaCases')||'[]'],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='va-cod-cases.json'; a.click();};
if('serviceWorker' in navigator){navigator.serviceWorker.register('./service-worker.js');}
let deferredPrompt; window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;installBtn.hidden=false;}); installBtn.onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null;installBtn.hidden=true;}};
