import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import {writeFile} from 'node:fs/promises';
const chrome=await chromeLauncher.launch({chromeFlags:['--headless','--no-sandbox']});
const summary=[];
try{
 for(const [name,path] of [['home','/'],['discover','/discover'],['activity','/activities/pottery']]){
  const result=await lighthouse('http://localhost:3000'+path,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo']});
  await writeFile('docs/business-plan/lighthouse-'+name+'.json',result.report);
  const row={page:name,profile:'Lighthouse default simulated mobile',version:result.lhr.lighthouseVersion,fetchTime:result.lhr.fetchTime,scores:Object.fromEntries(Object.entries(result.lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)])),metrics:{fcp:result.lhr.audits['first-contentful-paint'].displayValue,lcp:result.lhr.audits['largest-contentful-paint'].displayValue,cls:result.lhr.audits['cumulative-layout-shift'].displayValue,tbt:result.lhr.audits['total-blocking-time'].displayValue}};
  summary.push(row);console.log(row);
 }
 await writeFile('docs/business-plan/lighthouse-summary.json',JSON.stringify(summary,null,2));
}finally{await chrome.kill();}
