import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch();const context=await browser.newContext();const page=await context.newPage();const summary=[];
try{
 for(const [name,url,width]of [['home','/',1440],['home-mobile','/',390],['discover','/discover',1440],['activity','/activities/pottery',1440]]){
  await page.setViewportSize({width,height:900});await page.goto('http://localhost:3000'+url);await page.waitForLoadState('networkidle');
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  await writeFile('docs/business-plan/accessibility-'+name+'.json',JSON.stringify(result.violations,null,2));
  const row={name,violations:result.violations.map(v=>({id:v.id,count:v.nodes.length,targets:v.nodes.map(n=>n.target)}))};summary.push(row);console.log(JSON.stringify(row));
 }
 await writeFile('docs/business-plan/accessibility-summary.json',JSON.stringify(summary,null,2));
 if(summary.some(s=>s.violations.length))process.exitCode=1;
}finally{await browser.close();}
