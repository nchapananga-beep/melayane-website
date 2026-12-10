// Deploy as a separate web app, execute as user accessing, only owner access.
// Set ADMIN_EMAIL and SPREADSHEET_ID in Script Properties before deployment.
function db_(){
 const p=PropertiesService.getScriptProperties();
 const email=Session.getActiveUser().getEmail().toLowerCase();
 const allowed=(p.getProperty('ADMIN_EMAIL')||'').trim().toLowerCase();
 if(!email||!allowed||email!==allowed) throw new Error('Acesso recusado.');
 return SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID'));
}
function doGet(){
 db_();
 return HtmlService.createHtmlOutputFromFile('Projectos').setTitle('MELAYANE | Gestão de projectos');
}
function setupProjectos(){
 const db=db_();
 const schemas={Cronograma:['Actividade','Inicio','Fim','Estado'],Actividades:['Grupo','Actividade','Estado','Observacoes'],Ocorrencias:['Data','Descricao','Prioridade','Estado']};
 Object.keys(schemas).forEach(n=>{if(!db.getSheetByName(n)){const s=db.insertSheet(n);s.appendRow(schemas[n]);s.setFrozenRows(1);}});
}
function carregar(){
 const db=db_(), out={};
 ['Cronograma','Actividades','Ocorrencias'].forEach(n=>{const s=db.getSheetByName(n);if(!s)throw new Error('Execute setupProjectos primeiro.');out[n]=s.getDataRange().getDisplayValues().slice(1);});
 return out;
}
function actualizar(n,row,estado,nota){
 const db=db_();
 if(!['Cronograma','Actividades'].includes(n)||!Number.isInteger(row)||row<2||!['Pendente','Em execução','Concluída'].includes(estado))throw new Error('Dados inválidos.');
 const lock=LockService.getScriptLock();lock.waitLock(10000);
 try{const s=db.getSheetByName(n);if(row>s.getLastRow())throw new Error('Linha inválida.');s.getRange(row,n==='Cronograma'?4:3).setValue(estado);if(n==='Actividades')s.getRange(row,4).setValue(texto_(nota));SpreadsheetApp.flush();}finally{lock.releaseLock();}
}
function texto_(v){const t=String(v||'').slice(0,4000);return /^[=+@\-\t\r]/.test(t)? "'"+t:t;}
function registar(descricao,prioridade){
 const db=db_();if(!String(descricao||'').trim()||!['Baixa','Média','Alta','Crítica'].includes(prioridade))throw new Error('Dados inválidos.');
 const lock=LockService.getScriptLock();lock.waitLock(10000);try{db.getSheetByName('Ocorrencias').appendRow([new Date(),texto_(descricao),prioridade,'Pendente']);SpreadsheetApp.flush();}finally{lock.releaseLock();}
}