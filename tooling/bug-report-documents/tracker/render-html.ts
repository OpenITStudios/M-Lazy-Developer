import type { BugTrackerDocument, TrackerDeveloperNote, TrackerIssue, TrackerLevel } from "./model.js";
import type { ApprovedReportSourceExcerpt } from "../../../engine/packages/orchestrator/src/reporting/report-source-owner.js";
import { trackerGuidedRetestReadiness, validateBugTrackerDocument } from "./validate.js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { TextDecoder } from "node:util";
import { assertDeveloperArtifactBinding, assertDocumentReportFingerprint, evidenceMediaTypeFromPrefix, INLINE_EVIDENCE_MAX_BYTES, type VerifiedDocumentMedia } from "./project.js";

const e=(v:string)=>v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const plural=(n:number,a:string,b=a+"s")=>n+" "+(n===1?a:b);
const row=(a:string,b:string)=>'<div class="row"><b>'+a+'</b><div>'+b+'</div></div>';
const evidenceLabel=(key:string)=>key.replace(/([a-z0-9])([A-Z])/g,"$1 $2").replace(/[_-]+/g," ").replace(/^./,x=>x.toUpperCase());
function developerEvidenceHtml(evidence:TrackerDeveloperNote["evidence"]):string {
 const items=Object.entries(evidence).map(([key,value])=>{
   const raw=typeof value==="string"?value:JSON.stringify(value,null,2)??"";
   return '<div class="evidence-item"><dt>'+e(evidenceLabel(key))+'</dt><dd>'+e(raw)+'</dd></div>';
 }).join("");
 return items?'<section class="dev-evidence"><h5>Evidence</h5><dl>'+items+'</dl></section>':"";
}

function issueHtml(i:TrackerIssue,n:number):string {
 const needs=i.verification==="NEEDS_VERIFY";
 const status=needs?"NEEDS VALIDATION":"VERIFIED ISSUE";
 const readiness=trackerGuidedRetestReadiness(i);
 const testReady=readiness.ready;
 const steps=i.reproduction.map(x=>"<li>"+e(x)+"</li>").join("");
 const testReadiness=testReady?"":'<section class="readiness-warning" role="status"><strong>Guided retest unavailable</strong><p>'+e(readiness.reason??"The finding cannot yet be retested.")+' Do not mark post-fix Passed/Failed until both evidence verification and test instructions are ready.</p></section>';
 const explanation=[
   i.whyThisIsBug?.trim()?'<section class="explanation-block"><h5>WHY THIS IS A '+(i.type==="DESIGN_MISMATCH"?"MISMATCH":"BUG")+'</h5><p>'+e(i.whyThisIsBug)+'</p></section>':"",
   i.impact?.trim()?'<section class="impact-block"><h5>IMPACT</h5><p>'+e(i.impact)+'</p></section>':"",
 ].join("");
 const test=[
   steps?'<section class="test-block"><h5>TEST IN-GAME</h5><ol>'+steps+'</ol></section>':"",
   (i.expected.trim()||i.observed.trim())?'<section class="behavior-comparison" aria-label="Expected and recorded observation">'+(i.expected.trim()?'<div class="expected-block"><h5>EXPECTED</h5><p>'+e(i.expected)+'</p></div>':"")+(i.observed.trim()?'<div class="observed-block"><h5>OBSERVED / EVIDENCE</h5><p>'+e(i.observed)+'</p><small>Recorded evidence; not a live tester result.</small></div>':"")+'</section>':"",
 ].join("");
 const technical=[
   i.technicalAnalysis?.trim()?row("Technical Analysis",e(i.technicalAnalysis)):"",
   i.relevantCode?.length?row("Relevant Code",'<ul class="source-list">'+i.relevantCode.map(x=>'<li><code>'+e(x.file)+'</code><span class="source-reason">'+e(x.reason)+'</span></li>').join("")+'</ul>'):"",
   i.resolution?.trim()?row("Recommended Fix",e(i.resolution)):"",
   i.mustPreserve?.length?row("Must Preserve",'<ul>'+i.mustPreserve.map(x=>'<li>'+e(x)+'</li>').join("")+'</ul>'):"",
 ].join("");
 return '<article class="issue severity-'+i.severity.toLowerCase()+'" data-issue-id="'+e(i.id)+'" data-test-ready="'+String(testReady)+'"><details><summary class="ih"><div class="tags"><span>'+String(n).padStart(2,"0")+'</span><span class="sev">'+i.severity+'</span><span class="status '+(needs?"need":"verified")+'">'+status+'</span><span class="result-label"></span></div><h4>'+e(i.title)+'</h4><p class="problem">'+e(i.issue)+'</p>'+(testReady?"":'<p class="readiness-flag">'+(needs?"VALIDATE EVIDENCE FIRST":"RETEST PROCEDURE NOT READY")+'</p>')+'<div class="issue-id">'+e(i.id)+'</div><div class="detail-action"><span class="expand">Test / Details ↓</span><span class="collapse">Collapse ↑</span></div></summary><div class="detail">'+explanation+test+testReadiness+'<section class="test-result"><h5>TEST RESULT</h5><p class="result-guidance">After a fix: Passed means Expected behavior is restored; Failed means the issue persists. This tester result never marks a canonical bug Fixed.</p><div class="result-buttons"><button type="button" data-result="SUCCESS"'+(testReady?"":' disabled aria-disabled="true"')+'>✓ PASSED</button><button type="button" data-result="FAILED"'+(testReady?"":' disabled aria-disabled="true"')+'>✕ FAILED</button></div></section>'+'<section class="tester-workspace"><label>Tester Notes</label><textarea class="notes" placeholder="Optional notes"></textarea></section><section class="tester-workspace"><label>Evidence <span>· Optional</span></label><div class="drop"><strong>Drop, paste, or browse screenshots</strong><small>PNG · JPEG · WebP · max 8 MB each</small><input class="files" type="file" accept="image/png,image/jpeg,image/webp" multiple></div><div class="pics"></div></section>'+(technical?'<details class="technical"><summary>Technical Details ↓</summary><p class="technical-context">'+(needs?"Finding evidence still needs validation; treat Technical Analysis and Recommended Fix as provisional.":"Technical Analysis explains the recorded evidence; it does not establish that a fix has passed a Minecraft retest.")+'</p>'+technical+'</details>':"")+'</div></details></article>';
}
function developerNoteHtml(note:TrackerDeveloperNote,n:number):string {

 return '<article class="issue devnote" data-issue-id="'+e(note.id)+'"><details><summary class="ih"><div class="tags"><span>'+String(n).padStart(2,"0")+'</span><span class="sev">DEV NOTE · REFERENCE</span></div><h4>'+e(note.title)+'</h4><div class="issue-id">'+e(note.id)+'</div><div class="detail-action"><span class="expand">View Details ↓</span><span class="collapse">Collapse ↑</span></div></summary><div class="detail">'+row("Problem",e(note.problem))+developerEvidenceHtml(note.evidence)+row("Action Required",e(note.action))+'<section class="tester-workspace"><label>Developer Notes <span>· Optional</span></label><textarea class="dev-notes" placeholder="Optional notes"></textarea></section></div></details></article>';
}

function developerNoteGroup(items:readonly TrackerDeveloperNote[],start:number,id:string):string {
 return items.length?'<section class="group" id="'+id+'"><h3>DEVELOPER NOTES<span>'+items.length+'</span></h3>'+items.map((x,j)=>developerNoteHtml(x,start+j)).join("")+'</section>':"";
}
function group(title:string,items:readonly TrackerIssue[],start:number,id:string):string {
 return items.length?'<section class="group" id="'+id+'"><h3>'+title+'<span>'+items.length+'</span></h3>'+items.map((x,j)=>issueHtml(x,start+j)).join("")+'</section>':"";
}
function levelHtml(l:TrackerLevel,anchor:string):string {
 const bugs=l.issues.filter(i=>i.type==="BUG"),dm=l.issues.filter(i=>i.type==="DESIGN_MISMATCH"),notes=l.devNotes;
 const groups=[["Bugs",bugs.length,"bugs"],["Design Mismatches",dm.length,"design"],["Developer Notes",notes.length,"notes"]] as const;
 const links=groups.filter(([,count])=>count>0).map(([label,count,suffix])=>'<a href="#'+anchor+'-'+suffix+'">'+label+' <strong>'+count+'</strong></a>').join("");
 const nav=links?'<nav class="lane-nav" aria-label="Finding sections">'+links+'</nav>':"";
 return '<section class="level" id="'+anchor+'"><header class="source"><div class="level-title">'+'<span class="level-badge">'+(l.level===null?"MAP":"LEVEL "+e(String(l.level)))+'</span>'+'<strong>v'+e(l.version)+'</strong></div><span class="source-label">SOURCE</span><div class="source-links"><a href="'+e(l.source.driveFolder)+'" target="_blank" rel="noopener noreferrer">Drive Folder ↗</a><a href="'+e(l.source.worldFile)+'" target="_blank" rel="noopener noreferrer">World File ↗</a></div><span class="filename">'+e(l.source.worldFilename)+'</span><div class="source-counts">'+plural(bugs.length,"Bug")+' · '+plural(dm.length,"Design Mismatch","Design Mismatches")+' · '+plural(notes.length,"Developer Note")+'</div></header>'+nav+group("BUGS",bugs,1,anchor+"-bugs")+group("DESIGN MISMATCHES",dm,1,anchor+"-design")+developerNoteGroup(notes,1,anchor+"-notes")+'</section>';
}
function levelLinks(levels:readonly TrackerLevel[],prefix:string):string {
 if(levels.length<2)return "";
 return '<nav class="level-nav" aria-label="Levels"><strong>Levels</strong>'+levels.map((level,i)=>'<a href="#'+prefix+'-'+(i+1)+'">'+(level.level===null?"Map":"Level "+e(String(level.level)))+'</a>').join("")+'</nav>';
}
const CSS=`:root{--navy:#172b4d;--navy2:#1d3964;--blue:#3157a4;--line:#d9dee8;--muted:#667085;--soft:#f8fafc;--page:#eef1f5;--active:#f5f8ff;--green:#f3faf5;--red:#fff5f5;--amber:#fff2dc}*{box-sizing:border-box}body{margin:0;background:var(--page);color:#172033;font:14px/1.5 Arial,sans-serif}.report{max-width:1080px;margin:24px auto;background:#fff;min-height:100vh;border:1px solid var(--line);box-shadow:0 10px 30px rgba(23,43,77,.08)}.hero{padding:24px 28px;background:var(--navy);color:#fff}.hero h1{margin:0;font-size:25px}.summary{display:grid;grid-template-columns:repeat(4,1fr)}.map-summary{grid-template-columns:repeat(3,1fr)}.map-report-head{padding:20px 22px 8px}.map-report-head>span{font-size:8px;font-weight:800;letter-spacing:.08em;color:#98a2b3}.map-report-head h2{margin:3px 0 0;font-size:21px;color:var(--navy)}.map-report-head p{margin:2px 0 8px;color:var(--muted);font-size:11px}.summary div{padding:18px 20px;border-right:1px solid var(--line);border-bottom:1px solid var(--line)}.summary div:last-child{border-right:0}.summary small{display:block;color:var(--muted);font-size:9px;font-weight:800}.summary strong{font-size:20px}.severity-strip{display:flex;justify-content:space-between;gap:12px;padding:10px 20px;background:var(--soft);color:var(--muted);font-size:11px}.jump{padding:18px 20px 20px;border-bottom:10px solid var(--page)}.jump h2{margin:0 0 10px;font-size:14px;color:var(--navy)}.jump-grid{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;gap:7px}.jump-grid a{display:grid;grid-template-columns:28px 1fr auto;align-items:center}.jump-grid a.active{border-color:var(--blue);border-left:4px solid var(--blue);background:var(--active);color:var(--navy)}.jump-grid a small{color:var(--muted);font-size:9px}.jump-grid a{padding:10px 12px;border:1px solid var(--line);border-radius:7px;color:var(--blue);text-decoration:none;font-size:11px;font-weight:700}.game{border-bottom:10px solid var(--page)}.map>summary{list-style:none;cursor:pointer}.map-head{display:flex;gap:14px;align-items:center;padding:17px 20px;background:var(--navy);color:#fff}.map[open]>.map-head{background:var(--navy2)}.map-head h2{margin:0;font-size:19px}.map-head p{margin:2px 0 0;font-size:10px}.map-toggle{margin-left:auto;padding:6px 9px;border:1px solid #ffffff61;border-radius:6px;font-size:9px}.map-close{display:none}.map[open] .map-open{display:none}.map[open] .map-close{display:inline}.level{padding:14px 16px 18px}.level+.level{border-top:10px solid var(--page);padding-top:18px}.source{padding:13px 14px;background:var(--soft);border:1px solid var(--line);border-radius:9px}.level-title{display:flex;gap:7px;align-items:center}.level-badge{padding:3px 7px;background:var(--navy);color:#fff;border-radius:5px;font-size:9px}.source-label{display:block;margin:7px 0 6px;color:#98a2b3;font-size:8px;font-weight:800}.source-links{display:grid;grid-template-columns:1fr 1fr;gap:7px}.source-links a{padding:6px;border:1px solid #b8c4d8;border-radius:6px;background:#fff;color:var(--blue);text-align:center;text-decoration:none;font-size:10px;font-weight:800}.filename{display:block;margin:7px 0;color:var(--muted);font-size:10px}.source-counts{font-size:9px;color:var(--muted)}.group h3{display:flex;justify-content:space-between;align-items:center;margin:18px 1px 9px;border-bottom:1px solid var(--line);padding-bottom:6px;color:var(--navy);font-size:11px;letter-spacing:.04em}.issue,.devnote{margin-bottom:9px;border:1px solid #d7dde7;border-radius:8px;background:#fff;overflow:hidden}.issue summary,.devnote summary{list-style:none;cursor:pointer}.ih{padding:12px 13px}.tags{display:flex;gap:5px}.tags>*{font-size:8px;font-weight:800}.sev,.status,.result-label{padding:3px 7px;border-radius:999px}.status{margin-left:auto}.verified{background:#edf7ef;color:#28733b}.need{background:var(--amber);color:#8a5700}.result-label{display:none}.issue h4,.devnote h4{max-width:820px;margin:8px 0 4px;font-size:14px;line-height:1.35}.problem{max-width:850px;margin:4px 0 7px;color:#475467;font-size:12px;line-height:1.5}.devnote .sev,.devnote .status{background:#eef2ff;color:#3730a3}.reference{background:#eef2ff!important;color:#3730a3!important}.issue-id{font:8px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;color:#98a2b3}.detail-action{margin-top:9px;padding-top:7px;border-top:1px solid #edf0f5;color:var(--blue);font-size:9px;font-weight:800}.collapse{display:none}.issue details[open] .expand{display:none}.issue details[open] .collapse{display:inline}.issue:has(details[open]){border:2px solid #6f93cc;border-left:5px solid var(--blue);background:var(--active)}.issue:has(details[open]) .ih{background:#f2f6fd}.detail{border-top:1px solid #c9d7ec}.explanation-block,.impact-block,.test-block,.expected-block,.test-result{padding:14px 16px;border-bottom:1px solid #dce5f2;background:#fff}.explanation-block h5,.impact-block h5,.test-block h5,.expected-block h5,.test-result h5{margin:0 0 7px;color:var(--navy);font-size:9px;letter-spacing:.06em}.test-block ol{margin:0;padding-left:20px}.test-block li{max-width:850px;margin:5px 0;font-size:12px;line-height:1.52}.explanation-block{background:#f8fbff}.impact-block{background:#fffaf2}.explanation-block p,.impact-block p{max-width:850px;margin:0;font-size:12px;line-height:1.52}.expected-block{background:#f7fbf8}.expected-block p{max-width:850px;margin:0;font-size:12px;line-height:1.52}.tester-workspace{padding:12px 16px;border-bottom:1px solid #dce5f2;background:#fff}.tester-workspace label{display:block;margin-bottom:7px;color:var(--navy);font-size:9px;font-weight:800}.tester-workspace label span{color:#98a2b3}.technical{border-bottom:1px solid #dce5f2}.technical>summary{padding:10px 16px;background:#f7f9fc;color:var(--blue);font-size:9px;font-weight:800}.technical .row:first-of-type{border-top:1px solid #dce5f2}.result-buttons{display:flex;gap:7px}.result-buttons button{padding:7px 10px;border:1px solid #b8c4d8;border-radius:6px;background:#fff;font-size:10px;font-weight:800;cursor:pointer}.result-buttons button[data-result="SUCCESS"].selected{border-color:#70ad7e;background:#e7f5ea;color:#28733b}.result-buttons button[data-result="FAILED"].selected{border-color:#d58b8b;background:#fff0f0;color:#9f1d20}.row{border-top:1px solid #dce5f2}.row>b{display:block;padding:8px 16px;background:#edf3fc;color:var(--blue);font-size:9px}.row>div{padding:10px 16px;background:#fbfcff;font-size:11px}.row pre{margin:0;white-space:pre-wrap;font:10px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}.notes{width:100%;min-height:68px;padding:9px 10px;border:1px solid #b8c4d8;border-radius:6px;background:#fff;color:#172033;resize:vertical;font:12px/1.5 Arial,sans-serif}.notes:focus{outline:2px solid #c9d9f2;outline-offset:1px;border-color:var(--blue)}.drop{position:relative;padding:14px;border:1px dashed #9eacc1;text-align:center}.drop small{display:block}.drop input{position:absolute;inset:0;opacity:0}.pics{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:7px}.pic{border:1px solid var(--line);border-radius:6px;overflow:hidden;background:#fff}.pic img{display:block;width:100%;height:90px;object-fit:cover;cursor:zoom-in}.pic span{display:block;padding:5px;font-size:8px;overflow:hidden;text-overflow:ellipsis}.pic input{width:100%;border:0;border-top:1px solid var(--line);padding:5px;font-size:9px}.pic button{margin:0 5px 5px;border:0;background:none;color:#9f1d20;font-size:8px}.actions{text-align:right;padding:8px}.issue.success,.issue.success:has(details[open]){border:2px solid #70ad7e;background:var(--green)}.issue.success .ih{background:var(--green)}.issue.success .result-label{display:inline;margin-left:auto;background:#dcefe1;color:#28733b}.issue.failed,.issue.failed:has(details[open]){border:2px solid #d58b8b;background:var(--red)}.issue.failed .ih{background:var(--red)}.issue.failed .result-label{display:inline;margin-left:auto;background:#fde2e2;color:#9f1d20}.toolbar{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:9px 18px;border-bottom:1px solid var(--line);background:var(--soft)}.saved-local{font-size:9px;color:#98a2b3}.save{position:relative}.save-menu{display:none;position:absolute;right:0;top:31px;z-index:20;width:190px;background:#fff;border:1px solid var(--line);border-radius:7px}.save.on .save-menu{display:block}.save-menu button,.save>button{width:100%;padding:7px 9px;border:0;background:#fff;text-align:left}.save>button{border:1px solid #b8c4d8;border-radius:6px;font-weight:800}.toast{position:fixed;right:14px;bottom:14px;display:none;padding:8px 10px;background:#172033;color:#fff;border-radius:6px;font-size:10px}.toast.show{display:block}.lightbox{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:#000d;z-index:30}.lightbox.show{display:flex}.lightbox img{max-width:94vw;max-height:90vh}.lightbox button{position:absolute;right:12px;top:12px}.empty{padding:16px;color:#98a2b3}.technical-context{padding:10px 16px;margin:0;font-size:12px;line-height:1.5;color:var(--muted);background:var(--soft)}.source-list{padding-left:18px;margin:0}.source-list li+li{margin-top:9px}.source-list code{display:block;overflow-wrap:anywhere;word-break:break-word;font-size:11px}.source-reason{display:block;color:#475467;margin-top:3px}.dev-evidence{border-top:1px solid #dce5f2;padding:12px 16px;background:#fff}.dev-evidence h5{margin:0 0 9px;color:var(--navy);font-size:11px}.dev-evidence dl{margin:0}.evidence-item{display:grid;grid-template-columns:minmax(130px,25%) 1fr;gap:12px;padding:7px 0;border-top:1px solid #edf0f5}.evidence-item dt{font-size:11px;font-weight:700;color:var(--muted)}.evidence-item dd{margin:0;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}.readiness-flag{margin:6px 0;color:#8b5300;font-size:11px;font-weight:700}.readiness-warning{padding:12px 16px;border-bottom:1px solid #e2cb96;background:#fff8e8;color:#68440b}.readiness-warning strong{display:block;font-size:12px}.readiness-warning p,.result-guidance{margin:5px 0;font-size:12px;line-height:1.5}.result-guidance{color:#475467;margin-bottom:10px}.result-buttons button:disabled{opacity:.42;cursor:not-allowed;background:#f3f4f6}.saved-local[data-persist="error"]{color:#a22929;font-weight:700}.save-primary{border:1px solid #244988;border-radius:6px;background:var(--blue);color:#fff;font-size:13px;font-weight:800;padding:10px 16px;min-height:42px;cursor:pointer}.save-primary:hover{background:var(--navy2)}.toolbar{flex-wrap:wrap}.saved-local{margin-right:auto;max-width:530px;line-height:1.4}.save-menu{top:42px}.save>button{min-width:88px;text-align:center}.save-menu button{min-height:40px;border-bottom:1px solid var(--line);cursor:pointer}.save-menu button:last-of-type{border-bottom:0}

[hidden]{display:none!important}
.retest-progress{padding:14px 20px;border-bottom:1px solid var(--line);background:#fff}
.retest-progress>strong{display:block;color:var(--navy);font-size:13px;margin-bottom:7px}
.retest-counts{display:flex;flex-wrap:wrap;gap:8px}
.retest-counts span{padding:7px 11px;border:1px solid var(--line);border-radius:6px;font-size:12px;color:#344054}
.retest-counts b{font-size:16px;margin-left:5px}
.retest-counts .count-passed b{color:#28733b}
.retest-counts .count-failed b{color:#a22929}
.retest-progress small{display:block;margin-top:7px;color:var(--muted);font-size:11px}
.finding-tools{padding:14px 20px;background:var(--soft);border-bottom:1px solid var(--line)}
.finding-filters{display:flex;flex-wrap:wrap;align-items:end;gap:10px}
.finding-filters label{display:flex;flex:1 1 145px;flex-direction:column;gap:5px;color:#344054;font-size:12px;font-weight:700}
.finding-filters .search-label{flex:2 1 260px}
.finding-filters input,.finding-filters select{height:40px;width:100%;padding:8px 10px;background:#fff;border:1px solid #b8c4d8;border-radius:6px;color:#172033;font:13px/1.3 Arial,sans-serif}
.finding-filters button{min-height:40px;padding:8px 12px;border:1px solid #b8c4d8;border-radius:6px;background:#fff;color:var(--blue);font-weight:700;cursor:pointer}
.finding-filters input:focus-visible,.finding-filters select:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.match-count{color:var(--muted);font-size:12px;margin:8px 0 0}
.no-matches{margin:0;padding:18px 20px;border-bottom:1px solid var(--line);color:var(--muted)}
.behavior-comparison{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:12px 16px;border-bottom:1px solid #dce5f2;background:#fff}
.behavior-comparison>div{min-width:0;padding:12px;border:1px solid var(--line);border-radius:7px}
.behavior-comparison .expected-block{background:#f7fbf8}
.behavior-comparison .observed-block{background:#f8fafc}
.behavior-comparison h5{margin:0 0 8px;font-size:12px;color:var(--navy);letter-spacing:.03em}
.behavior-comparison p{margin:0;font-size:14px;line-height:1.55;overflow-wrap:anywhere}
.behavior-comparison small{display:block;color:var(--muted);font-size:11px;margin-top:8px}
@media(max-width:700px){.retest-progress,.finding-tools{padding:12px}.behavior-comparison{grid-template-columns:1fr;padding:10px 12px}.finding-filters .search-label{flex-basis:100%}}
/* Reader-first typography and small contextual navigation. */
.hero{padding:16px 24px}.hero h1{font-size:17px;font-weight:700}
.map-report-head h2{font-size:26px;line-height:1.25}
.map-report-head>span,.source-label{font-size:11px}
.map-report-head p,.map-head p{font-size:13px}
.summary small{font-size:12px;line-height:1.35}.summary strong{font-size:24px}
.severity-strip{flex-wrap:wrap;justify-content:flex-start;column-gap:24px;row-gap:4px;font-size:12px}
.jump h2,.group h3{font-size:16px;letter-spacing:0}
.jump-grid a{font-size:13px;min-height:42px}.jump-grid a small{font-size:11px}
.map-head p{line-height:1.5}.map-toggle{font-size:12px}
.level{padding:18px 20px}.level+.level{padding-top:22px}
.source-label,.source-counts{font-size:12px}.filename{font-size:12px;overflow-wrap:anywhere}
.source-links a{font-size:13px;min-height:38px;display:flex;align-items:center;justify-content:center}
.level-badge{font-size:11px}.level-title strong{font-size:14px}
.issue,.devnote{margin-bottom:10px}
.ih{padding:15px 17px}.tags{flex-wrap:wrap;row-gap:6px}.tags>*{font-size:11px}
.issue h4,.devnote h4{font-size:17px;line-height:1.4}
.problem{font-size:14px;line-height:1.55;max-width:820px}
.issue-id{font-size:11px;overflow-wrap:anywhere}.detail-action{font-size:12px}
.explanation-block h5,.impact-block h5,.test-block h5,.expected-block h5,.test-result h5,.tester-workspace label,.technical>summary{font-size:12px}
.explanation-block p,.impact-block p,.expected-block p,.test-block li,.readiness-warning p,.result-guidance{font-size:14px;line-height:1.55;max-width:820px}
.test-block li{margin:8px 0}.test-block ol{padding-left:24px}
.row>b{font-size:12px}.row>div{font-size:14px;line-height:1.55;overflow-wrap:anywhere}
.technical-context,.evidence-item dd,.source-list code,.source-reason{font-size:13px;line-height:1.55}
.notes{font-size:14px}.result-buttons button{font-size:13px;min-height:40px}
.saved-local,.save-menu button,.save>button{font-size:12px}.save>button{min-height:38px}
.dev-evidence h5,.evidence-item dt{font-size:12px}
.lane-nav,.level-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:14px 0 6px}
.level-nav{padding:12px 20px;margin:0;border-bottom:1px solid var(--line)}
.level-nav>strong{font-size:12px;color:var(--muted);margin-right:4px}
.lane-nav a,.level-nav a{display:inline-flex;gap:8px;align-items:center;min-height:36px;padding:6px 11px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--blue);font-size:13px;font-weight:700;text-decoration:none}
.lane-nav a strong{color:var(--muted);font-size:12px}
.lane-nav a:hover,.level-nav a:hover{border-color:var(--blue);background:var(--active)}
.group,.level{scroll-margin-top:16px}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
@media(max-width:700px){
 .report{width:100%;margin:0;border:0;box-shadow:none}
 .hero{padding:14px 16px}.map-report-head{padding:16px 16px 8px}
 .map-report-head h2{font-size:23px}
 .summary{grid-template-columns:repeat(2,minmax(0,1fr))}
 .map-summary{grid-template-columns:repeat(3,minmax(0,1fr))}
 .summary div{padding:12px;min-width:0}
 .summary small{font-size:11px}
 .severity-strip{padding:12px 16px}
 .level{padding:12px}.level-nav{padding:10px 12px}
 .source-links{grid-template-columns:1fr}
 .jump{padding:14px 12px}
 .jump-grid{grid-template-columns:1fr;grid-template-rows:none!important;grid-auto-flow:row}
 .map-head{padding:14px;flex-wrap:wrap}
 .map-toggle{margin-left:0}
 .ih{padding:13px}
 .issue h4,.devnote h4{font-size:16px}
 .lane-nav,.level-nav{gap:6px}
 .evidence-item{grid-template-columns:1fr;gap:2px}
 .pics{grid-template-columns:1fr}
 .toolbar{padding:8px 12px}
}
`;

const JS=String.raw`
"use strict";
const REPORT = JSON.parse(document.getElementById("report-data").textContent);
const SNAP = document.getElementById("workspace-snapshot");
const scopeOf = report => JSON.stringify(report.games.flatMap(game =>
  game.levels.map(level => [level.source.projectId, level.source.artifactId,
    level.source.artifactFingerprint, level.source.version])
).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
const SCOPE = scopeOf(REPORT);
const COPY_ID = SNAP.dataset.copyId || "original";
const KEY = "m-bedrock-bug-tracker-workspace-v1:" + SCOPE + ":" + location.pathname + ":" + COPY_ID;
const BASE = REPORT.games.length === 1
  ? REPORT.games[0].name + "-" + (REPORT.games[0].levels.length === 1
    ? "v" + REPORT.games[0].levels[0].version : "Multi-Level")
  : "Combined";
const ISSUE_IDS = new Set(REPORT.games.flatMap(game => game.levels.flatMap(level =>
  level.issues.map(issue => issue.id))));
const NOTE_IDS = new Set(REPORT.games.flatMap(game => game.levels.flatMap(level =>
  level.devNotes.map(note => note.id))));
const IDS = new Set([...ISSUE_IDS, ...NOTE_IDS]);
const blank = () => ({ result: null, notes: "", attachments: [] });
function serializeWorkspace(value) {
  // Never permit an embedded tester string to terminate a script element.
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
function normalizeTesterState(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Tester workspace must be an object.");
  }
  const normalized = Object.create(null);
  for (const [id, entry] of Object.entries(value)) {
    if (!IDS.has(id) || !entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error("Unknown issue ID or invalid tester entry.");
    }
    const result = entry.result === undefined && entry.fixed === true
      ? "SUCCESS" : (entry.result === undefined ? null : entry.result);
    if (![null, "SUCCESS", "FAILED"].includes(result) || (NOTE_IDS.has(id) && result !== null)) {
      throw new Error("Invalid tester result.");
    }
    const notes = entry.notes === undefined ? "" : entry.notes;
    if (typeof notes !== "string") throw new Error("Invalid tester notes.");
    const attachments = entry.attachments === undefined ? [] : entry.attachments;
    if (!Array.isArray(attachments)) throw new Error("Invalid screenshot collection.");
    const safeAttachments = attachments.map(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)
        || typeof item.name !== "string" || typeof item.type !== "string"
        || typeof item.data !== "string" || item.data.length > 12000000
        || typeof (item.caption === undefined ? "" : item.caption) !== "string"
        || !["image/png", "image/jpeg", "image/webp"].includes(item.type)
        || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(item.data)
        || !item.data.startsWith("data:" + item.type + ";base64,")) {
        throw new Error("Invalid or oversized screenshot.");
      }
      return { name: item.name, type: item.type, caption: item.caption || "", data: item.data };
    });
    normalized[id] = { result, notes, attachments: safeAttachments };
  }
  return normalized;
}
let WS = Object.create(null);
let initialSaveMessage = "Not yet saved in this browser";
let storageWarning = false;
try {
  WS = normalizeTesterState(JSON.parse(SNAP.textContent || "{}"));
  if (Object.keys(WS).length > 0) initialSaveMessage = "Loaded from saved HTML";
} catch {
  initialSaveMessage = "Embedded tester data is invalid; use a trusted backup";
  storageWarning = true;
}
try {
  const cached = localStorage.getItem(KEY);
  if (cached !== null) {
    WS = normalizeTesterState(JSON.parse(cached));
    initialSaveMessage = "Restored browser draft";
    storageWarning = false;
  }
} catch {
  storageWarning = true;
  if (initialSaveMessage === "Not yet saved in this browser") {
    initialSaveMessage = "Browser storage unavailable; use Save as HTML";
  }
}
const savedLabel = document.querySelector(".saved-local");
if (savedLabel) {
  savedLabel.textContent = initialSaveMessage;
  if (storageWarning) savedLabel.dataset.persist = "error";
}
const markSaved = () => {
  if (savedLabel) {
    savedLabel.textContent = "Autosaved in browser — use Save as HTML to share";
    savedLabel.dataset.persist = "ok";
  }
};
const markSaveFailed = () => {
  if (savedLabel) {
    savedLabel.textContent = "Not saved in browser — use Save as HTML before closing";
    savedLabel.dataset.persist = "error";
  }
};
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(WS));
    markSaved();
    return true;
  } catch {
    markSaveFailed();
    return false;
  }
};
const state = id => {
  if (!Object.hasOwn(WS, id)) WS[id] = blank();
  return WS[id];
};
const refreshers = [];
const toast = message => {
  const target = document.getElementById("toast");
  target.textContent = message;
  target.classList.add("show");
  setTimeout(() => target.classList.remove("show"), 2600);
};
const lb = document.getElementById("lightbox");
lb.querySelector("button").onclick = () => lb.classList.remove("show");
lb.onclick = event => { if (event.target === lb) lb.classList.remove("show"); };
document.querySelectorAll(".issue:not(.devnote)").forEach(card => {
  const id = card.dataset.issueId;
  const s = state(id);
  const testReady = card.dataset.testReady === "true";
  const note = card.querySelector(".notes");
  const buttons = [...card.querySelectorAll("[data-result]")];
  const label = card.querySelector(".result-label");
  const input = card.querySelector(".files");
  const drop = card.querySelector(".drop");
  const pics = card.querySelector(".pics");
  const apply = () => {
    card.classList.toggle("success", testReady && s.result === "SUCCESS");
    card.classList.toggle("failed", testReady && s.result === "FAILED");
    buttons.forEach(button => button.classList.toggle("selected",
      testReady && button.dataset.result === s.result));
    label.textContent = !testReady
      ? (s.result ? "Earlier result retained; current retest is unavailable" : "")
      : s.result === "SUCCESS" ? "✓ PASSED" : s.result === "FAILED" ? "✕ FAILED" : "";
  };
  note.oninput = () => { s.notes = note.value; save(); };
  buttons.forEach(button => button.onclick = () => {
    if (!testReady) return;
    s.result = s.result === button.dataset.result ? null : button.dataset.result;
    save();
    apply();
    refreshPresentation();
  });
  const render = () => {
    pics.replaceChildren();
    s.attachments.forEach((item, index) => {
      const node = document.createElement("div");
      node.className = "pic";
      node.innerHTML = '<img alt="Evidence"><span></span><input placeholder="Optional caption"><button type="button">Remove</button>';
      node.querySelector("img").src = item.data;
      node.querySelector("span").textContent = item.name;
      const caption = node.querySelector("input");
      caption.value = item.caption || "";
      caption.oninput = () => { item.caption = caption.value; save(); };
      node.querySelector("img").onclick = () => {
        lb.querySelector("img").src = item.data;
        lb.classList.add("show");
      };
      node.querySelector("button").onclick = () => {
        s.attachments.splice(index, 1);
        save();
        render();
      };
      pics.appendChild(node);
    });
  };
  const add = files => [...files].forEach(file => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)
      || file.size > 8388608) {
      toast("Use PNG, JPEG or WebP up to 8 MB");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => toast("Could not read screenshot");
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      s.attachments.push({ name: file.name, type: file.type, caption: "", data: reader.result });
      const persisted = save();
      render();
      toast(persisted ? "Screenshot autosaved in browser"
        : "Screenshot held in memory; use Save as HTML or JSON");
    };
    reader.readAsDataURL(file);
  });
  input.onchange = () => { if (input.files) add(input.files); input.value = ""; };
  drop.ondragover = event => event.preventDefault();
  drop.ondrop = event => { event.preventDefault(); add(event.dataTransfer.files); };
  drop.onpaste = event => {
    const files = [...event.clipboardData.files];
    if (files.length) { event.preventDefault(); add(files); }
  };
  refreshers.push(() => { note.value = s.notes; apply(); render(); });
});
document.querySelectorAll(".devnote").forEach(card => {
  const s = state(card.dataset.issueId);
  const note = card.querySelector(".dev-notes");
  note.oninput = () => { s.notes = note.value; save(); };
  refreshers.push(() => { note.value = s.notes; });
});
refreshers.forEach(refresh => refresh());
const testerCards = [...document.querySelectorAll(".issue:not(.devnote)")];
const allCards = [...document.querySelectorAll(".issue")];
const searchInput = document.getElementById("findingSearch");
const severityInput = document.getElementById("severityFilter");
const resultInput = document.getElementById("resultFilter");
const refreshPresentation = () => {
  const ready = testerCards.filter(card => card.dataset.testReady === "true");
  const passed = ready.filter(card => state(card.dataset.issueId).result === "SUCCESS").length;
  const failed = ready.filter(card => state(card.dataset.issueId).result === "FAILED").length;
  document.getElementById("retestPassed").textContent = String(passed);
  document.getElementById("retestFailed").textContent = String(failed);
  document.getElementById("retestUntested").textContent = String(ready.length - passed - failed);
  document.getElementById("retestUnavailable").textContent = String(testerCards.length - ready.length);
  const query = searchInput.value.trim().toLocaleLowerCase();
  const severity = severityInput.value;
  const result = resultInput.value;
  const active = Boolean(query || severity !== "all" || result !== "all");
  let visible = 0;
  for (const card of allCards) {
    const developerNote = card.classList.contains("devnote");
    const haystack = [
      card.querySelector("h4")?.textContent || "",
      card.querySelector(".issue-id")?.textContent || "",
      card.querySelector(".problem")?.textContent || "",
    ].join(" ").toLocaleLowerCase();
    const readyForRetest = card.dataset.testReady === "true";
    const outcome = developerNote || !readyForRetest ? "unavailable"
      : state(card.dataset.issueId).result === "SUCCESS" ? "passed"
      : state(card.dataset.issueId).result === "FAILED" ? "failed"
      : "untested";
    const match = haystack.includes(query)
      && (severity === "all" || (!developerNote && card.classList.contains("severity-" + severity)))
      && (result === "all" || (!developerNote && result === outcome));
    card.hidden = !match;
    if (match) visible++;
  }
  document.querySelectorAll(".group").forEach(group => {
    group.hidden = ![...group.querySelectorAll(".issue")].some(card => !card.hidden);
  });
  document.querySelectorAll(".level").forEach(level => {
    level.hidden = ![...level.querySelectorAll(".group")].some(group => !group.hidden);
  });
  document.querySelectorAll(".game").forEach(game => {
    game.hidden = ![...game.querySelectorAll(".level")].some(level => !level.hidden);
    if (active && !game.hidden) game.querySelector(".map").open = true;
  });
  document.querySelectorAll(".lane-nav a,.level-nav a,.jump-grid a").forEach(link => {
    const target = document.getElementById(link.getAttribute("href").slice(1));
    link.hidden = !target || target.hidden;
  });
  document.getElementById("visibleFindings").textContent =
    "Showing " + visible + " of " + allCards.length + " entries";
  document.getElementById("noFilterMatches").hidden = visible !== 0;
};
searchInput.oninput = refreshPresentation;
severityInput.onchange = refreshPresentation;
resultInput.onchange = refreshPresentation;
document.getElementById("clearFilters").onclick = () => {
  searchInput.value = "";
  severityInput.value = "all";
  resultInput.value = "all";
  refreshPresentation();
  searchInput.focus();
};
refreshPresentation();
document.querySelectorAll(".jump-grid a").forEach(anchor => anchor.onclick = event => {
  event.preventDefault();
  document.querySelectorAll(".map").forEach(map => map.removeAttribute("open"));
  document.querySelectorAll(".jump-grid a").forEach(link => link.classList.remove("active"));
  anchor.classList.add("active");
  const target = document.querySelector(anchor.getAttribute("href"));
  if (target) {
    const map = target.querySelector(".map");
    if (map) map.setAttribute("open", "");
    target.scrollIntoView({ behavior: "smooth" });
  }
});
function download(name, contents, type) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([contents], { type }));
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const fileStem = BASE.replace(/[^a-z0-9._-]+/gi, "-");
document.getElementById("saveHtml").onclick = () => {
  const clone = document.documentElement.cloneNode(true);
  const snapshot = clone.querySelector("#workspace-snapshot");
  snapshot.dataset.copyId = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  snapshot.textContent = serializeWorkspace(WS);
  download(fileStem + "-Tester-Report.html", "<!doctype html>" + clone.outerHTML, "text/html");
  toast("HTML download started; check your browser downloads before sharing");
};
document.getElementById("saveJson").onclick = () => {
  download(fileStem + "-Tester-Workspace.json",
    JSON.stringify({ canonical: REPORT, testerState: WS }, null, 2), "application/json");
  toast("JSON download started");
};
const more = document.querySelector(".save");
const moreButton = document.getElementById("saveButton");
moreButton.onclick = () => {
  const open = more.classList.toggle("on");
  moreButton.setAttribute("aria-expanded", String(open));
};
document.getElementById("importJson").onclick = () => document.getElementById("importFile").click();
document.getElementById("importFile").onchange = event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => toast("Could not read selected JSON");
  reader.onload = () => {
    let imported;
    try {
      const payload = JSON.parse(reader.result);
      if (!payload || !payload.canonical
        || JSON.stringify(payload.canonical) !== JSON.stringify(REPORT)) {
        throw new Error("Different report");
      }
      imported = normalizeTesterState(payload.testerState);
    } catch {
      toast("Invalid or different-map Bug Tracker JSON");
      return;
    }
    if (!confirm("Replace current tester results, notes, and screenshots with this JSON?")) return;
    for (const id of IDS) {
      const target = state(id);
      const next = Object.hasOwn(imported, id) ? imported[id] : blank();
      target.result = next.result;
      target.notes = next.notes;
      target.attachments = next.attachments;
    }
    refreshers.forEach(refresh => refresh());
    refreshPresentation();
    const persisted = save();
    toast(persisted ? "Tester JSON loaded and autosaved"
      : "Tester JSON loaded in memory; use Save as HTML before closing");
    more.classList.remove("on");
    moreButton.setAttribute("aria-expanded", "false");
  };
  reader.readAsText(file);
};
document.getElementById("resetData").onclick = () => {
  if (!confirm("Reset all tester results, notes, and screenshots in this page?")) return;
  for (const id of IDS) {
    const target = state(id);
    target.result = null;
    target.notes = "";
    target.attachments = [];
  }
  refreshers.forEach(refresh => refresh());
  refreshPresentation();
  const persisted = save(); // Keep an explicit empty override so an embedded HTML snapshot cannot return.
  toast(persisted ? "Tester data reset and autosaved"
    : "Reset in memory only; use Save as HTML before closing");
  more.classList.remove("on");
  moreButton.setAttribute("aria-expanded", "false");
};
`;


export function renderBugTrackerHtml(document:BugTrackerDocument, media: readonly VerifiedDocumentMedia[] = [], excerpts: readonly ApprovedReportSourceExcerpt[] = []):string {
 validateBugTrackerDocument(document);
 if (document.games.some(g=>g.levels.some(l=>l.developer || l.issues.some(i=>i.developer)))) return renderDeveloperReader(document, media, excerpts);
 if (media.length || excerpts.length) throw new Error("Reader assets require an explicit developer report.");
 const all=document.games.flatMap(g=>g.levels.flatMap(l=>l.issues));
 const notes=document.games.flatMap(g=>g.levels.flatMap(l=>l.devNotes));
 const bugs=all.filter(i=>i.type==="BUG").length,dm=all.length-bugs;
 const count=(severity:string)=>all.filter(i=>i.severity===severity).length;
 const needs=all.filter(i=>i.verification==="NEEDS_VERIFY").length;
 const testReadyCount=all.filter(i=>trackerGuidedRetestReadiness(i).ready).length;
 // Missing guided instructions cannot identify provenance: tester reports
 // may lack a recorded procedure too. Never infer "source-only" here.
 const noGuidedProcedureCount=all.length-testReadyCount-needs;
 const combined=document.games.length>1;
 const payload=JSON.stringify(document).replaceAll("<","\\u003c");
 const toolbar='<div class="toolbar"><span class="saved-local" role="status" aria-live="polite">Not yet saved in this browser</span><button id="saveHtml" type="button" class="save-primary">Save as HTML</button><div class="save"><button id="saveButton" type="button" aria-expanded="false" aria-haspopup="true">More ▾</button><div class="save-menu"><button id="saveJson" type="button">Save JSON</button><button id="importJson" type="button">Load JSON</button><button id="resetData" type="button">Reset Tester Data</button><input id="importFile" type="file" accept=".json,application/json" hidden></div></div></div>';
 const severity='<div class="severity-strip"><span><b>Severity:</b> '+count("BLOCKER")+' Blocker · '+count("MAJOR")+' Major · '+count("MINOR")+' Minor</span><span>Needs Validation: '+needs+' · Retest Ready: '+testReadyCount+' · No Guided Procedure: '+noGuidedProcedureCount+'</span></div>';
 const retest='<section class="retest-progress" aria-label="After-fix retest results"><strong>After-Fix Retest Results</strong><div class="retest-counts"><span class="count-passed">Passed <b id="retestPassed">0</b></span><span class="count-failed">Failed <b id="retestFailed">0</b></span><span>Untested <b id="retestUntested">0</b></span><span>Not Retestable <b id="retestUnavailable">0</b></span></div><small>Tester results only · Not a canonical Fixed status · Unavailable findings remain in the report.</small></section>';
 const tools='<section class="finding-tools" aria-label="Find findings"><div class="finding-filters"><label class="search-label" for="findingSearch">Search findings<input id="findingSearch" type="search" placeholder="Title or issue ID" autocomplete="off"></label><label for="severityFilter">Severity<select id="severityFilter"><option value="all">All severities</option><option value="blocker">Blocker</option><option value="major">Major</option><option value="minor">Minor</option></select></label><label for="resultFilter">Retest result<select id="resultFilter"><option value="all">All results</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="untested">Untested</option><option value="unavailable">Not Retestable</option></select></label><button id="clearFilters" type="button">Clear filters</button></div><p class="match-count" id="visibleFindings" role="status" aria-live="polite"></p></section><p id="noFilterMatches" class="no-matches" hidden>No findings match the current search or filters.</p>';
 let body="";
 if(!combined){
   const game=document.games[0]!;
   const gameIssues=game.levels.flatMap(l=>l.issues);
   const gameNotes=game.levels.flatMap(l=>l.devNotes);
   const gameBugs=gameIssues.filter(i=>i.type==="BUG").length;
   const gameDesign=gameIssues.length-gameBugs;
   const versions=[...new Set(game.levels.map(l=>l.version))];
   const versionLabel=versions.length===1?"v"+versions[0]:plural(game.levels.length,"Level");
   const mapSummary=[["BUGS",gameBugs],["DESIGN MISMATCHES",gameDesign],["DEVELOPER NOTES",gameNotes.length]].map(x=>'<div><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join("");
   body='<section class="map-report-head"><span>MAP REPORT</span><h2>'+e(game.name)+'</h2><p>'+e(versionLabel)+'</p></section><section class="summary map-summary">'+mapSummary+'</section>'+severity+retest+tools+levelLinks(game.levels,"map-level")+game.levels.map((l,i)=>levelHtml(l,"map-level-"+(i+1))).join("");
 }else{
   const summary=[["FINDINGS",all.length],["BUGS",bugs],["DESIGN",dm],["DEV NOTES",notes.length]].map(x=>'<div><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join("");
   const rows=Math.ceil(document.games.length/2);
   const jump=document.games.map((g,i)=>{const findings=g.levels.flatMap(l=>l.issues).length;return '<a href="#game-'+(i+1)+'" data-map-link="'+(i+1)+'"><span>'+String(i+1).padStart(2,"0")+'</span><b>'+e(g.name)+'</b><small>'+findings+'</small></a>';}).join("");
   const games=document.games.map((g,gi)=>{const x=g.levels.flatMap(l=>l.issues),n=g.levels.flatMap(l=>l.devNotes),gb=x.filter(i=>i.type==="BUG").length,gd=x.length-gb;return '<section class="game" id="game-'+(gi+1)+'"><details class="map"><summary class="map-head"><b>'+String(gi+1).padStart(2,"0")+'</b><div><h2>'+e(g.name)+'</h2><p>'+plural(x.length,"Finding")+' · '+plural(gb,"Bug")+' · '+plural(gd,"Design Mismatch","Design Mismatches")+' · '+plural(n.length,"Developer Note")+'</p></div><span class="map-toggle"><span class="map-open">Expand Map ↓</span><span class="map-close">Collapse Map ↑</span></span></summary>'+levelLinks(g.levels,"game-"+(gi+1)+"-level")+g.levels.map((l,i)=>levelHtml(l,"game-"+(gi+1)+"-level-"+(i+1))).join("")+'</details></section>';}).join("");
   body='<section class="summary">'+summary+'</section>'+severity+retest+tools+'<section class="jump"><h2>Maps</h2><div class="jump-grid" style="grid-template-rows:repeat('+rows+',auto)">'+jump+'</div></section>'+games;
 }
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bug Tracker Report</title><style>'+CSS+'</style></head><body><main class="report"><header class="hero"><h1>Bug Tracker Report</h1></header>'+toolbar+body+'</main><script id="workspace-snapshot" type="application/json">{}</script><script id="report-data" type="application/json">'+payload+'</script><div class="toast" id="toast"></div><div class="lightbox" id="lightbox"><button type="button">Close</button><img alt="Evidence preview"></div><script>'+JS+'</script></body></html>';
}


// Developer reader presentation is a branch of the existing renderer, not a
// second report or retest workflow. Publication remains held in export.ts.
const READER_ICONS = {
  bug: '<path d="m8 2 1.9 1.9M16 2l-1.9 1.9M9 7V6a3 3 0 0 1 6 0v1M12 11v9M6 13H2m20 0h-4M3 6l3.4 3.4M21 6l-3.4 3.4M3 20l3.4-3.4M21 20l-3.4-3.4"/><rect x="6" y="7" width="12" height="15" rx="6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  gamepad: '<rect x="2" y="6" width="20" height="12" rx="5"/><path d="M6 12h6M9 9v6M16 11h.01M19 14h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M10 2h4l.6 2.5 2 .9 2.3-1.2 2.8 2.8-1.2 2.3.9 2 2.5.7v4l-2.5.6-.9 2 1.2 2.3-2.8 2.8-2.3-1.2-2 .9L14 22h-4l-.6-2.5-2-.9-2.3 1.2-2.8-2.8 1.2-2.3-.9-2L0 12v-2l2.5-.6.9-2L2.2 5.1 5 2.3l2.3 1.2 2-.9Z" transform="translate(1 1) scale(.92)"/>',
  bot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M2 12v4m20-4v4M9 12h.01M15 12h.01M9 16h6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  blocker: '<path d="m7 2 10 0 5 5v10l-5 5H7l-5-5V7Z"/><path d="M12 8v5m0 3h.01"/>',
  major: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
  minor: '<circle cx="12" cy="12" r="10"/><path d="M12 11v5m0-8h.01"/>',
  clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 11h6m-6 4h6"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  expand: '<path d="M15 3h6v6m0-6-7 7M9 21H3v-6m0 6 7-7"/>',
} as const;

function readerIcon(name: keyof typeof READER_ICONS, cls = "section-icon"): string {
  return '<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+READER_ICONS[name]+'</svg>';
}
const readerAnchor = (id: string) => "qa-"+Buffer.from(id, "utf8").toString("hex");
const readerGroupAnchor = (section: string, key: string) => "group-"+Buffer.from(section+":"+key, "utf8").toString("hex");
const readerSeverity = { BLOCKER: "Blocker", MAJOR: "Major", MINOR: "Minor" } as const;
const readerAlias = (i: TrackerIssue) => i.developer?.qaNumber === undefined ? i.id : "QA-"+String(i.developer.qaNumber).padStart(2,"0");
const readerCategory = (i: TrackerIssue) => i.developer?.displayCategory === "code" ? "Code" : "Visual & Audio";
const readerText = (v: string) => e(v);
const readerList = (items: readonly string[]) => '<ul>'+items.map(x=>'<li>'+e(x)+'</li>').join("")+'</ul>';
const readerRow = (label: string, value: string) => value ? '<tr><th scope="row">'+e(label)+'</th><td>'+value+'</td></tr>' : "";
function readerTable(title: string, tone: string, rows: string): string {
  return rows ? '<section class="reader-table '+tone+'"><h5>'+e(title)+'</h5><table><tbody>'+rows+'</tbody></table></section>' : "";
}
function readerCategoryMeta(i: TrackerIssue): string {
  return '<span class="category">'+readerIcon(i.developer?.displayCategory==="code"?"code":"image")+' '+e(readerCategory(i))+'</span>';
}
function readerMeta(i: TrackerIssue): string {
  return '<span class="reader-meta"><span class="qa-id">'+e(readerAlias(i))+'</span><span class="'+i.severity.toLowerCase()+'">'+readerSeverity[i.severity]+'</span>'+readerCategoryMeta(i)+'</span>';
}
function readerEvidence(i: TrackerIssue, entries: readonly VerifiedDocumentMedia[], origin: "tester"|"ai"): string {
  const d = i.developer!;
  const owned = d.findingEvidence?.filter(x=>x.origin===origin) ?? [];
  // Shared evidence appears only in the Human pane; it retains both origins.
  const selected = (d.media ?? []).filter(m=>owned.some(x=>x.evidenceIds.includes(m.evidenceId)) &&
    (origin==="tester" || !d.findingEvidence?.some(x=>x.origin==="tester" && x.evidenceIds.includes(m.evidenceId))));
  const html = selected.map(m=>{
    const asset = entries.find(x=>x.issueId===i.id && x.reference.evidenceId===m.evidenceId);
    const mime = asset ? evidenceMediaTypeFromPrefix(m, asset.bytes.subarray(0,16)) : undefined;
    if (!asset || asset.reference.path!==m.path || asset.reference.sha256!==m.sha256 || asset.reference.kind!==m.kind || asset.reference.title!==m.title || asset.reference.caption!==m.caption ||
      !asset.bytes.length || asset.bytes.length>INLINE_EVIDENCE_MAX_BYTES ||
      createHash("sha256").update(asset.bytes).digest("hex")!==m.sha256 || !mime) {
      throw new Error("Verified original evidence bytes are required: "+i.id+" / "+m.evidenceId);
    }
    const attribution = d.findingEvidence!.filter(x=>x.evidenceIds.includes(m.evidenceId)).map(x=>x.origin==="tester"?"Human Playtest":"AI Map Checker");
    const title = e(m.title);
    const caption = e(m.caption);
    const description = '<strong class="media-title">'+title+'</strong><p class="media-caption">'+caption+'</p><small>'+e([...new Set(attribution)].join(" / "))+'</small>';
    const identity = ' data-evidence-id="'+e(m.evidenceId)+'"';
    if (m.kind==="image") {
      return '<div class="media-entry image-entry"'+identity+'><button type="button" class="media-thumb" aria-label="View full image: '+title+'"><img src="data:'+mime+';base64,'+asset.bytes.toString("base64")+'" alt="'+title+'"></button><div>'+description+'<button type="button" class="view-image">'+readerIcon("expand")+' View Full Image</button></div></div>';
    }
    if (m.kind==="video") return '<div class="media-entry"'+identity+'>'+description+'<video controls preload="metadata" src="data:'+mime+';base64,'+asset.bytes.toString("base64")+'"></video></div>';
    const log = new TextDecoder("utf-8", {fatal:true}).decode(asset.bytes);
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(log)) throw new Error("Evidence log is not plain text: "+i.id+" / "+m.evidenceId);
    return '<div class="media-entry"'+identity+'>'+description+'<details><summary>View Log</summary><pre>'+e(log)+'</pre></details></div>';
  }).join("");
  return html ? '<div class="media-set">'+html+'</div>' : "";
}
function readerFindings(i: TrackerIssue, origin: "tester"|"ai"): string {
  const facts = i.developer!.findingEvidence?.filter(x=>x.origin===origin) ?? [];
  return facts.map(x=>{
    const basis = x.basis==="tester-reproduction" ? "Human-reported playtest" :
      x.basis==="runtime-observation" ? "Recorded runtime observation" : "Authored contract violation (source inspection)";
    return '<p>'+e(x.statement)+' <small class="quiet">('+basis+')</small></p>';
  }).join("");
}
function readerImplementation(i: TrackerIssue, excerpts: ReadonlyMap<string, ApprovedReportSourceExcerpt>): string {
  return (i.relevantCode ?? []).map((x, index)=>{
    const s = x.source;
    const location = s ? s.relativePath+
      (s.range?.lineStart===undefined?"":":"+s.range.lineStart+(s.range.lineEnd===undefined?"":"–"+s.range.lineEnd))+
      (s.jsonPointer===undefined?"":" · "+s.jsonPointer) : x.file;
    const excerpt = excerpts.get(JSON.stringify([i.id,index]));
    const code = excerpt ? '<button type="button" class="view-code" data-code-ref="'+index+'">'+readerIcon("code")+' View Code</button>'+
      '<pre class="source-excerpt">'+excerpt.lines.map((line,n)=>'<span class="source-line"><span class="line-number">'+(excerpt.firstLine+n)+'</span><code>'+e(line)+'</code></span>').join("")+'</pre>' :
      '<small class="quiet">'+(s?.range?.lineStart!==undefined?"Source excerpt not retrieved.":"Recorded locator only; no exact line range.")+'</small>';
    return '<div class="code-entry" data-source-ref-index="'+index+'"><p><code class="code-location">'+e(location)+'</code><br><span class="code-reason">'+e(x.reason)+'</span></p>'+code+'</div>';
  }).join("");
}
function readerIssue(i: TrackerIssue, media: readonly VerifiedDocumentMedia[], excerpts: ReadonlyMap<string, ApprovedReportSourceExcerpt>): string {
  const d = i.developer!;
  const human = d.foundBy==="tester" || !!d.findingEvidence?.some(x=>x.origin==="tester");
  const ai = d.foundBy==="ai" || !!d.findingEvidence?.some(x=>x.origin==="ai");
  const text = (v: string|undefined) => v?.trim() ? readerText(v) : "";
  const common = readerRow("Issue",text(i.issue))+readerRow("Impact",text(i.impact));
  // The report-level result is not interchangeable with attributed findings.
  // If the same recorded text is already present, keep its attribution once.
  const testerFindings = readerFindings(i,"tester");
  const observedInTesterFindings = d.findingEvidence?.some(x=>x.origin==="tester" && x.statement===i.observed);
  const humanObserved = testerFindings
    ? (observedInTesterFindings ? "" : '<p>'+text(i.observed)+'</p>')+testerFindings
    : text(i.observed);
  const basis = d.reproductionProvenance?.gameplayBasis;
  const basisLabel = basis==="tester-gameplay" ? "Tester-reported path" :
    basis==="authored-gameplay" ? "Source-derived path" :
    basis==="runtime-gameplay" ? "Runtime-evidenced path" : "Path origin not recorded";
  const trigger = i.reproduction.length ? readerRow("Recorded Trigger",
    '<small class="quiet">'+basisLabel+'; not a retest result.</small><ol class="recorded-trigger">'+
    i.reproduction.map(step=>'<li>'+e(step)+'</li>').join("")+'</ol>') : "";
  // Do not attribute an AI/source-derived or unattributed path to the human
  // in a mixed-origin issue. Retain the recorded path exactly once.
  const humanTrigger = human && (!ai || basis==="tester-gameplay") ? trigger : "";
  const aiTrigger = ai && !humanTrigger ? trigger : "";
  const expected = readerTable("Expected Behavior","expected",readerRow("Required Behavior",text(i.expected)));
  const preserve = readerTable("Must Preserve","preserve",(i.mustPreserve ?? []).map(x=>'<tr><td>'+e(x)+'</td></tr>').join(""));
  const technical = readerTable("Technical Findings","technical",
    readerRow("Analysis",text(i.technicalAnalysis).replace(/\r\n|\r|\n/g,"<br>"))+readerRow("Why This Is a Bug",text(i.whyThisIsBug))+
    (human&&ai?aiTrigger:"")+
    (ai?readerRow("Evidence Basis",readerFindings(i,"ai")):"")+
    (human&&ai?readerRow("Evidence",readerEvidence(i,media,"ai")):""));
  const implementation = readerTable("Relevant Implementation","implementation",readerRow("Source",readerImplementation(i,excerpts)));
  const fix = readerTable("Recommended Fix","fix",readerRow("Required Change",text(i.resolution)));
  const humanBody = human ? readerTable("Problem Details","problem",common+humanTrigger+
    readerRow(human&&ai?"Recorded Result":"Observed",humanObserved)+
    readerRow("Evidence",readerEvidence(i,media,"tester")))+expected+preserve+
    (!ai?technical+implementation+fix:"") : "";
  const aiBody = ai ? (!human?readerTable("Problem Details","problem",common+aiTrigger+readerRow("Recorded Result",text(i.observed))+
    readerRow("Evidence",readerEvidence(i,media,"ai")))+expected:"")+
    technical+implementation+fix+(!human?preserve:"") : "";
  const anchor = readerAnchor(i.id);

  const pane = (label: string, icon: keyof typeof READER_ICONS, body: string) =>
    '<section class="pane"><h5 class="pane-heading">'+readerIcon(icon)+' '+e(label)+'</h5><div class="pane-body">'+body+'</div></section>';
  const panes = [
    ...(human?[pane("Human Playtest","gamepad",humanBody)]:[]),
    ...(ai?[pane("AI Findings","bot",aiBody)]:[]),
  ];
  return '<article class="reader-issue" id="'+anchor+'" data-issue-id="'+e(i.id)+'"><details open class="qa"><summary class="qa-heading">'+readerIcon("chevron","fold-icon")+'<span>'+readerMeta(i)+'<strong class="qa-title">'+e(i.title)+'</strong></span></summary><div class="reader-panes'+(panes.length===2?" paired":"")+'">'+panes.join("")+'</div></details></article>';
}
function renderDeveloperReader(document: BugTrackerDocument, media: readonly VerifiedDocumentMedia[], excerpts: readonly ApprovedReportSourceExcerpt[]): string {
  const game = document.games[0], level = game?.levels[0], d = level?.developer;
  if (document.games.length!==1 || game?.levels.length!==1 || !level || !d || level.devNotes.length ||
      !d.artifact) {
    throw new Error("Developer reader requires one selected map and one bound approved bug population.");
  }
  assertDeveloperArtifactBinding(d.artifact,level.source);
  const byId = new Map(level.issues.map(i=>[i.id,i]));
  const aliases = new Set<string>();
  for (const i of level.issues) {
    const x = i.developer;
    if (i.type!=="BUG" || !x?.placement || (x.displayCategory!=="code"&&x.displayCategory!=="visual-audio") ||
      (x.foundBy!=="tester"&&x.foundBy!=="ai") || aliases.has(readerAlias(i))) throw new Error("Incomplete or conflicting developer issue context: "+i.id);
    aliases.add(readerAlias(i));
    if (i.relevantCode?.some(c=>c.source && c.source.artifactId!==d.artifact!.artifactId)) throw new Error("Developer source reference differs from selected artifact.");
    if (x.findingEvidence?.some(f=>!((f.origin==="tester"&&f.basis==="tester-reproduction") ||
        (f.origin==="ai"&&(f.basis==="authored-contract-violation"||f.basis==="runtime-observation"))))) throw new Error("Invalid developer evidence attribution.");
    for (const m of x.media ?? []) if (!x.findingEvidence?.some(f=>f.evidenceIds.includes(m.evidenceId))) throw new Error("Unattributed developer media.");
  }
  const seen = new Set<string>();
  const groupKeys = new Set<string>();
  for (const g of d.groups) {
    const groupKey=g.section+":"+g.key;
    if ((g.section!=="flow"&&g.section!=="systems") || groupKeys.has(groupKey) || !g.issueIds.length) throw new Error("Invalid developer navigation group.");
    groupKeys.add(groupKey);
    for (const id of g.issueIds) {
      const p=byId.get(id)?.developer?.placement;
      if (seen.has(id) || !p || p.section!==g.section || p.key!==g.key || p.label!==g.label || p.order!==g.order) throw new Error("Developer navigation does not match the approved issue placement.");
      seen.add(id);
    }
  }
  const code=level.issues.filter(i=>i.developer?.displayCategory==="code").length;
  if (seen.size!==byId.size || d.categories.code!==code || d.categories.visualAudio!==byId.size-code || d.categories.unclassified!==0) throw new Error("Developer navigation or category totals do not match the approved issues.");
  const declaredMedia=level.issues.flatMap(i=>(i.developer?.media??[]).map(m=>({issueId:i.id,reference:m})));
  if (media.length!==declaredMedia.length || declaredMedia.some(x=>media.filter(y=>y.issueId===x.issueId && y.reference.evidenceId===x.reference.evidenceId).length!==1)) {
    throw new Error("Developer evidence byte set does not match the approved media references.");
  }
  const codeByRef = new Map<string, ApprovedReportSourceExcerpt>();
  let excerptBytes = 0;
  for (const excerpt of excerpts) {
    const key = JSON.stringify([excerpt.issueId,excerpt.referenceIndex]);
    const source = byId.get(excerpt.issueId)?.relevantCode?.[excerpt.referenceIndex]?.source;
    const first = source?.range?.lineStart;
    const last = source?.range?.lineEnd ?? first;
    if (codeByRef.has(key) || !source || source.artifactId !== d.artifact.artifactId ||
        source.artifactId !== excerpt.source.artifactId || source.relativePath !== excerpt.source.relativePath ||
        source.jsonPointer !== excerpt.source.jsonPointer ||
        source.range?.lineStart !== excerpt.source.range?.lineStart ||
        source.range?.lineEnd !== excerpt.source.range?.lineEnd ||
        source.range?.columnStart !== excerpt.source.range?.columnStart ||
        source.range?.columnEnd !== excerpt.source.range?.columnEnd ||
        first === undefined || last === undefined || !Number.isSafeInteger(first) || !Number.isSafeInteger(last) ||
        first < 1 || excerpt.firstLine !== first || last < first || last-first+1 > 120 ||
        excerpt.lines.length !== last-first+1 ||
        !excerpt.lines.every(line=>typeof line==="string"&&!/[\r\n\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(line)) ||
        !/^[a-f0-9]{64}$/.test(excerpt.fileSha256)) {
      throw new Error("Developer source excerpt does not match its recorded reference.");
    }
    assertDocumentReportFingerprint(excerpt.artifactFingerprint,level.source.artifactFingerprint,"Developer code excerpt");
    const size=Buffer.byteLength(excerpt.lines.join("\n"),"utf8");
    excerptBytes+=size;
    if (size>64*1024 || excerptBytes>2*1024*1024) throw new Error("Developer source excerpt exceeds presentation budget.");
    codeByRef.set(key,excerpt);
  }
  const sectionInfo = [{key:"flow",label:"Gameplay",icon:"gamepad"},{key:"systems",label:"Systems",icon:"settings"}] as const;
  const nav = '<details class="nav-group nav-bug-list" open><summary title="Bug List">'+readerIcon("chevron","fold-icon")+readerIcon("bug")+'<span class="nav-label">02. Bug List</span></summary><div class="nav-branches"><a class="nav-list-overview" href="#bug-list">Section overview</a>'+sectionInfo.map(s=>{
    const groups=d.groups.filter(g=>g.section===s.key);
    if (!groups.length) return "";
    return '<details class="nav-category" open><summary>'+readerIcon("chevron","fold-icon")+readerIcon(s.icon)+e(s.label)+'</summary><ul>'+groups.map(g=>'<li><div class="nav-sub"><div class="nav-area"><a href="#'+readerGroupAnchor(g.section,g.key)+'"><span class="nav-area-name">'+e(g.label)+'</span></a></div><ul>'+g.issueIds.map((id,index)=>{
      const i=byId.get(id)!;
      return '<li><a class="nav-issue-link" href="#'+readerAnchor(id)+'" aria-label="'+e(readerAlias(i)+": "+i.title)+'"><span class="nav-issue-number" aria-hidden="true">'+(index+1)+'.</span><span class="nav-issue-title">'+e(i.title)+'</span></a></li>';
    }).join("")+'</ul></div></li>').join("")+'</ul></details>';
  }).join("")+'</div></details>';
  const heading = (id:string,label:string,icon:keyof typeof READER_ICONS) => '<h2 class="chapter-head" id="'+id+'">'+readerIcon(icon)+e(label)+'</h2>';
  const t=d.testing;
  const testingHuman=t?.human?readerRow("Test Date",t.human.date?e(t.human.date):"")+readerRow("Players",t.human.players===undefined?"":String(t.human.players))+readerRow("Scope",e(t.human.scope)):"";
  const aiMethod=t?.ai?.method==="source-inspection"?"Source inspection":t?.ai?.method==="runtime-observation"?"Recorded runtime observation":"Source inspection and recorded runtime observation";
  const testingAI=t?.ai?readerRow("Method",aiMethod)+readerRow("Scope",e(t.ai.scope))+readerRow("Limitation",t.ai.limitation?e(t.ai.limitation):""):"";

  const severityOrder = ["BLOCKER","MAJOR","MINOR"] as const;
  const count = (severity: TrackerIssue["severity"]) => level.issues.filter(i=>i.severity===severity).length;
  const separator = '<span class="count-sep" aria-hidden="true">|</span>';
  const totals = '<div class="summary-totals"><div class="summary-top"><div class="reader-total">'+readerIcon("clipboard")+'<strong>Total Issues</strong>'+separator+'<b>'+byId.size+'</b></div>'+severityOrder.map(s=>'<div class="severity-stat '+s.toLowerCase()+'"><span>'+readerSeverity[s]+'</span>'+separator+'<b>'+count(s)+'</b></div>').join("")+'</div><div class="categories"><div>'+readerIcon("code")+' <span>Code</span>'+separator+'<b>'+plural(d.categories.code,"Issue")+'</b></div><div>'+readerIcon("image")+' <span>Visual &amp; Audio</span>'+separator+'<b>'+plural(d.categories.visualAudio,"Issue")+'</b></div></div></div>';
  const summaryLists = severityOrder.map(s=>{
    const issues=level.issues.filter(i=>i.severity===s);
    if (!issues.length) return "";
    return '<table class="severity-table summary-list '+s.toLowerCase()+'"><colgroup><col class="summary-label-col"><col></colgroup><thead><tr class="severity-heading"><th colspan="2">'+readerSeverity[s]+' | '+plural(issues.length,"Issue")+'</th></tr></thead>'+issues.map(i=>'<tbody class="summary-entry"><tr class="summary-entry-heading"><td colspan="2"><div class="summary-entry-title"><div class="reader-meta"><span class="qa-id">'+e(readerAlias(i))+'</span>'+readerCategoryMeta(i)+'<span>'+e(i.developer!.placement!.label)+'</span></div><a class="summary-title" href="#'+readerAnchor(i.id)+'">'+e(i.title)+'</a></div></td></tr><tr class="summary-text-row"><th scope="row">Issue:</th><td><p class="summary-description">'+e(i.issue)+'</p></td></tr>'+(i.impact?.trim()?'<tr class="summary-text-row"><th scope="row">Impact:</th><td><p>'+e(i.impact)+'</p></td></tr>':"")+'</tbody>').join("")+'</table>';
  }).join("");
  const summary='<div class="reader-summary">'+totals+summaryLists+'</div>';
  const overview='<section class="sheet">'+heading("overview","01. Overview","file")+'<h3>Report Summary</h3>'+summary+(!byId.size?'<p class="quiet">No open approved bugs in this report. This does not establish that the map passed testing.</p>':"")+'<h3>Testing Information</h3><div class="testing-pair">'+
    '<section><h4>'+readerIcon("gamepad")+' Human Playtest</h4>'+(testingHuman?'<table><tbody>'+testingHuman+'</tbody></table>':'<p class="quiet">Testing scope not recorded.</p>')+'</section>'+
    '<section><h4>'+readerIcon("bot")+' AI Map Checker</h4>'+(testingAI?'<table><tbody>'+testingAI+'</tbody></table>':'<p class="quiet">Testing scope not recorded.</p>')+'</section></div><footer>Overview | Page 1 / 2</footer></section>';
  const sections='<section class="sheet">'+heading("bug-list","02. Bug List","bug")+sectionInfo.map(s=>{
    const groups=d.groups.filter(g=>g.section===s.key);
    return '<h3 class="bug-category-heading" id="'+s.key+'">'+readerIcon(s.icon)+e(s.label)+'</h3>'+(groups.length?groups.map(g=>'<section class="reader-group" id="'+readerGroupAnchor(g.section,g.key)+'"><h4>'+e(g.label)+' <small>| '+plural(g.issueIds.length,"Issue")+'</small></h4>'+g.issueIds.map(id=>readerIssue(byId.get(id)!,media,codeByRef)).join("")+'</section>').join(""):'<p class="quiet">No open approved issues in this section.</p>');
  }).join("")+'<footer>Bug List | Page 2 / 2</footer></section>';
  const payload=JSON.stringify(document).replaceAll("<","\\u003c");
  const sidebar='<nav class="sidebar" id="bug-report-sidebar" aria-label="Bug Report navigation"><p class="sidebar-label">Bug Report</p><div class="sidebar-title">'+e(game.name)+'</div><div class="version"><span class="version-tag">Map Version: '+e(level.version)+'</span></div><div class="nav-group"><a class="nav-overview" href="#overview" title="Overview">'+readerIcon("file")+'<span class="nav-label">01. Overview</span></a></div>'+nav+'</nav>';
  const mast='<header class="mast"><p class="sidebar-label">Bug Report</p><h1>'+e(game.name)+'</h1><p><strong>Map Version:</strong> '+e(level.version)+'</p>'+(d.baseVersion&&d.baseVersion!==level.version?'<p><strong>Base Version:</strong> '+e(d.baseVersion)+'</p>':"")+(d.testedVersion&&d.testedVersion!==level.version?'<p><strong>Tested Version:</strong> '+e(d.testedVersion)+'</p>':"")+'</header>';
  const dialog='<dialog id="reader-viewer" aria-labelledby="viewer-title"><div class="viewer-head"><div><h2 id="viewer-title"></h2><p id="viewer-meta"></p></div><button type="button" id="viewer-close">Close</button></div><img id="viewer-image" alt=""><p id="viewer-caption"></p><div id="viewer-nav" hidden><button type="button" id="viewer-prev">Previous</button><span id="viewer-position" aria-live="polite"></span><button type="button" id="viewer-next">Next</button></div></dialog>';
  const codeDialog='<dialog id="reader-code-viewer" aria-labelledby="code-viewer-title"><div class="viewer-head"><div><h2 id="code-viewer-title"></h2><p id="code-viewer-meta"></p></div><button type="button" id="code-viewer-close">Close</button></div><div id="code-viewer-content"></div><p id="code-viewer-reason"></p></dialog>';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(game.name)+' — Bug Report</title><script id="report-data" type="application/json">'+payload+'</script><style>' + readFileSync(new URL("../../../document/kits/prd-creator/renderer/static/reader-base.css", import.meta.url), "utf8") + readFileSync(new URL("../../../document/kits/prd-creator/renderer/static/reader-palette.css", import.meta.url), "utf8") + READER_CSS +'</style></head><body class="developer-reader"><button class="reader-nav-toggle" type="button" aria-expanded="true" aria-controls="bug-report-sidebar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 9h4M13 13h4"/></svg><span>Collapse contents</span></button>'+sidebar+'<main class="main">'+mast+overview+sections+'</main>'+dialog+codeDialog+'<script>'+READER_JS+'</script></body></html>';
}

// Sidebar tokens and component patterns from the approved Map Details
// reference; compact QA tables and reader-specific responsive overrides.
const READER_CSS = `
html{scroll-behavior:auto;scroll-padding-top:22px}body{background:var(--canvas)}a{text-underline-offset:3px}button:focus-visible{outline:2px solid var(--blue);outline-offset:3px}button,summary{font:inherit;color:inherit}button{cursor:pointer;background:#fff;border:1px solid var(--line);border-radius:4px;padding:6px 9px}p{margin:0 0 8px}ul{padding-left:20px;margin:4px 0 8px}small,.quiet{color:var(--muted);font-size:12px}code,pre{font:12px/1.5 ui-monospace,Consolas,monospace;overflow-wrap:anywhere;white-space:pre-wrap}
.sidebar{overflow-y:auto;background:var(--sidebar-bg);padding:26px 14px 25px;z-index:5}
.nav-group summary::-webkit-details-marker,.qa>summary::-webkit-details-marker{display:none}
.nav-overview .section-icon{grid-column:2}.nav-overview .nav-label{grid-column:3}
.sidebar .section-icon{width:16px;height:16px;stroke-width:1.7}.sidebar .fold-icon{width:12px;height:12px;flex:0 0 12px;stroke-width:1.7}
.nav-branches{margin:4px 0 5px 8px}.nav-list-overview{display:block;margin-bottom:4px;padding:6px 7px;font-size:13px}.nav-category+.nav-category{margin-top:12px}.nav-category>summary{min-height:34px;background:#e9eff3;font-size:13px}
.nav-group ul{list-style:none;padding:0;margin:0}.nav-category>ul{margin:5px 0 0 13px}.nav-category>ul>li+li{margin-top:9px}
.nav-group a{text-decoration:none;overflow-wrap:anywhere;cursor:pointer;transition:none}.nav-area>a{display:block;padding:5px 7px 4px;font-size:13px;font-weight:650;line-height:1.4;color:var(--navy)}
.nav-sub>ul>li+li{margin-top:2px}.nav-sub>ul a.nav-issue-link{display:grid;grid-template-columns:minmax(16px,max-content) minmax(0,1fr);gap:5px;padding:6px 7px;min-height:30px;font-size:13px;line-height:1.45;font-weight:400;color:#455660}
.nav-issue-number{font-variant-numeric:tabular-nums;color:#596873;font-weight:400}.nav-issue-title{min-width:0;overflow-wrap:anywhere}
.nav-sub>ul a.nav-issue-link[aria-current="location"]{color:var(--navy)}.nav-issue-link[aria-current="location"] .nav-issue-number{color:var(--navy)}
.section-icon{width:18px;height:18px;flex:none;color:var(--blue);vertical-align:middle}.fold-icon{width:14px;height:14px;flex:0 0 14px;color:var(--blue)}
.main{margin-left:var(--sidebar);padding:var(--space-24) 26px 55px;min-width:0}.chapter-head{display:flex;align-items:center;gap:10px;border-bottom:2px solid var(--navy);padding-bottom:9px;margin:0 0 16px;color:var(--navy);font-size:22px}.chapter-head .section-icon{width:23px;height:23px;color:var(--navy)}h3{font-size:16px;color:#286480;margin:16px 0 9px}h4{color:var(--navy);font-size:15px;margin:0 0 8px}
table{table-layout:auto;margin:0}th,td{border:1px solid var(--line)}tbody th{width:112px;background:#f4f6f7;color:var(--ink);font-weight:600;text-align:left}.reader-summary{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.summary-totals{border:1px solid var(--line);border-left:3px solid var(--navy);background:#fff}
.summary-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;background:#f4f6f7}
.reader-total{grid-column:1/-1;border-bottom:1px solid var(--line)}.reader-total+.severity-stat{border-left:0}
.reader-total,.severity-stat{display:flex;align-items:center;align-content:center;flex-wrap:wrap;gap:8px;min-width:0;padding:12px 14px;line-height:1.4;font-weight:600}.severity-stat{border-left:1px solid var(--line)}.reader-total b,.severity-stat b{font-size:14px;font-weight:700}.count-sep{color:#87939b;font-weight:400}
.categories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--line)}.categories>div{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 14px}.categories>div+div{border-left:1px solid var(--line)}.categories b{font-size:14px;font-weight:600}
.blocker{--tone:#a13a3a;--tint:#f7eded;color:var(--tone)}.major{--tone:#875818;--tint:#faf5eb;color:var(--tone)}.minor{--tone:#596873;--tint:#f0f3f5;color:var(--tone)}
.summary-list{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;border:1px solid var(--line);border-left:3px solid var(--tone);color:var(--ink);background:#fff}.summary-label-col{width:72px}
.summary-list th,.summary-list td{border:0;text-align:left;vertical-align:top;background:#fff}.summary-list .severity-heading th{background:var(--tint);color:var(--tone);padding:8px 12px;border-bottom:1px solid var(--line);font-size:15px;line-height:1.35;font-weight:700}
.summary-entry-heading td{padding:10px 12px 0}.summary-entry+.summary-entry .summary-entry-heading td{border-top:1px solid #c7d0d6;padding-top:16px}
.summary-entry-title{border-bottom:1px solid var(--line);padding-bottom:6px;margin-bottom:5px}.summary-title{display:block;color:var(--navy);text-decoration:none;margin:4px 0 0;font-size:16px;line-height:1.35;font-weight:600}.summary-title:hover{text-decoration:underline}
.summary-list .summary-text-row th{padding:3px 6px 3px 12px;width:auto;font-size:14px;font-weight:650;line-height:1.5}.summary-list .summary-text-row td{padding:3px 12px 3px 10px;border-left:1px solid var(--line);font-size:14px;line-height:1.5}.summary-text-row p{margin:0}.summary-text-row:last-child th,.summary-text-row:last-child td{padding-bottom:14px}
.testing-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.testing-pair>section{min-width:0;border:1px solid var(--line);border-left:3px solid #286480;background:#fff}.testing-pair>section>h4{display:flex;align-items:center;gap:8px;margin:0;padding:10px 12px;background:#e4edf3;color:var(--navy);font-size:15px;font-weight:700;line-height:1.4}.testing-pair th,.testing-pair td{border:0;border-top:1px solid var(--line);padding:10px 12px;line-height:1.5}.testing-pair th{width:112px;border-right:1px solid var(--line)}.testing-pair>section>.quiet{padding:10px 12px;margin:0}
.bug-category-heading{display:flex;align-items:center;gap:8px;font-size:18px;font-weight:700;color:var(--navy);margin:0 0 12px;padding:0 0 7px;border-bottom:1px solid #b9c7d0}.reader-group+.bug-category-heading,.sheet>.quiet+.bug-category-heading{margin-top:30px}
.reader-group{margin:0;min-width:0}.reader-group+.reader-group{margin-top:24px}.reader-group>h4{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px;margin:0;padding:10px 14px;background:#e4edf3;border-left:4px solid #286480;color:var(--navy);font-size:17px;font-weight:700;line-height:1.4}.reader-group>h4 small{font-size:12px;font-weight:400;color:#526375}
.reader-issue{--qa-fill:#fff;--qa-accent:transparent;position:relative;min-width:0;border-left:4px solid var(--qa-accent);margin:0;padding:0 0 14px;scroll-margin-top:8px;background:var(--qa-fill);transition:none}.reader-issue+.reader-issue{margin-top:16px;border-top:1px solid #aebdc7}.reader-issue.is-active{--qa-fill:#f0f6fa;--qa-accent:#286480}
.qa>summary{display:flex;align-items:flex-start;gap:8px;list-style:none}.qa>summary>.fold-icon{margin-top:4px}.qa>summary.qa-heading{position:sticky;top:0;z-index:2;background:var(--qa-fill);padding:10px 14px;border-bottom:1px solid var(--line);min-width:0}.qa:not([open])>summary.qa-heading{position:static}.qa-heading>span{min-width:0;overflow-wrap:anywhere}.qa-title{display:block;font-size:16px;line-height:1.35;font-weight:600;color:#286480;margin-top:4px}
.reader-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px;color:var(--muted);font-size:13px;line-height:1.4}.reader-meta>span+span{border-left:1px solid var(--line);padding-left:8px}.reader-meta .qa-id{font-size:14px;font-weight:600;color:var(--navy)}.reader-meta .category{display:inline-flex;align-items:center;gap:4px;font-weight:500;color:#286480}.reader-meta .section-icon{width:15px;height:15px}.reader-meta .blocker,.reader-meta .major,.reader-meta .minor{font-weight:600}
.reader-panes{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin:12px 0 0;padding:0 14px}.reader-panes.paired{grid-template-columns:repeat(2,minmax(0,1fr))}.pane,.pane-body{min-width:0}.pane+.pane{border-left:1px solid #b9c7d0;padding-left:14px}.pane-heading{display:flex;align-items:center;gap:7px;font-weight:650;color:var(--navy);border-bottom:1px solid #b9c7d0;padding:5px 0 8px;margin:0 0 10px;font-size:14px;line-height:1.55}
.reader-table{margin:0 0 14px;border-left:3px solid var(--tone)}.reader-table h5{font-size:14px;margin:0;padding:9px 11px;background:var(--tint);color:var(--ink);font-weight:650;border-top:1px solid var(--line);border-right:1px solid var(--line)}.reader-table th{width:112px}.paired .reader-table th{width:92px}.reader-table td>:last-child{margin-bottom:0}.recorded-trigger{margin:5px 0 0;padding-left:20px}.recorded-trigger li+li{margin-top:3px}.problem{--tone:#a13a3a;--tint:#f7eded}.expected{--tone:#35789a;--tint:#e9f0f5}.technical{--tone:#75638c;--tint:#f0edf5}.implementation{--tone:#597486;--tint:#eaf0f3}.fix{--tone:#336f5d;--tint:#e9f2ed}.preserve{--tone:#875818;--tint:#faf5eb}.reader-table th,.reader-table td{border-left:0}
.reader-issue.is-active .qa-heading{border-bottom-color:#b5ccdc}.reader-issue.is-active .qa-title{color:var(--navy)}.reader-issue.is-active .reader-table th,.reader-issue.is-active .reader-table td,.reader-issue.is-active .view-image,.reader-issue.is-active .view-code{background:var(--qa-fill)}
.media-entry{padding:8px 0;overflow-wrap:anywhere}.media-entry+.media-entry{border-top:1px solid var(--line)}.image-entry{display:flex;align-items:flex-start;flex-wrap:wrap;gap:10px}.image-entry>div{flex:1 1 100px} .media-thumb{padding:0;border:0;max-width:160px;background:none}.media-thumb img{display:block;width:100%;max-width:160px;height:auto;object-fit:contain}.media-caption{margin:4px 0}.view-image{display:none;align-items:center;gap:5px;margin-top:7px}.reader-viewers .view-image{display:flex}.view-image .section-icon{width:15px;height:15px}.media-entry video{display:block;max-width:100%;height:auto}.media-entry pre{max-height:360px;overflow:auto}
dialog{max-width:min(1000px,95vw);width:max-content;max-height:94vh;border:1px solid var(--line);border-radius:5px;padding:20px;color:var(--ink);background:var(--paper)}dialog::backdrop{background:#172b4d99}.viewer-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}.viewer-head h2{font-size:19px;color:var(--navy);margin:0 0 5px}#viewer-image{display:block;max-width:100%;max-height:65vh;object-fit:contain;margin:10px auto;cursor:pointer}#viewer-nav{display:flex;align-items:center;justify-content:center;gap:12px}[hidden]{display:none!important}
.code-entry+.code-entry{margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}.view-code{display:none;align-items:center;gap:5px}.reader-viewers .view-code{display:flex}@media screen{.reader-viewers .code-entry>.source-excerpt{display:none}}.source-excerpt{margin:12px 0;max-width:100%;max-height:65vh;overflow:auto;white-space:pre;background:#f7f9fa;border:1px solid var(--line);padding:8px 0}.source-line{display:flex;min-width:max-content;padding:1px 12px;gap:14px;background:#fbf4e8;border-left:3px solid #875818}.line-number{min-width:4ch;text-align:right;color:var(--muted);user-select:none}.source-line code{white-space:pre;overflow-wrap:normal}.code-entry small{display:block}.view-code .section-icon{width:15px;height:15px}
@media print{.view-code{display:none!important}.code-entry>.source-excerpt{display:block;max-height:none;overflow:visible}.source-line{min-width:0}.source-line code{white-space:pre-wrap;overflow-wrap:anywhere}}
@media(max-width:1100px){.reader-panes.paired{grid-template-columns:minmax(0,1fr)}.pane+.pane{border-left:0;padding-left:0}}
@media(max-width:900px){:root{--sidebar:220px}.main{padding:var(--space-16)}.sheet,.mast{padding:20px}.testing-pair{grid-template-columns:1fr}}
@media(max-width:720px){.summary-top{grid-template-columns:repeat(2,minmax(0,1fr))}.summary-top>.severity-stat:last-child{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}.reader-total,.severity-stat{padding:9px 10px;gap:5px}.testing-pair th{width:100px}}
@media(max-width:680px){.sidebar{position:relative}.reader-enhanced .qa>summary.qa-heading{top:48px}.main{margin:0;padding:var(--space-12) var(--space-8) 30px}.sheet,.mast{padding:18px 12px}.reader-table th,.paired .reader-table th{width:85px}th,td{padding:8px 7px}.summary-label-col{width:68px}.summary-list .summary-text-row th{padding-left:10px;padding-right:5px}.summary-list .summary-text-row td{padding-left:7px;padding-right:10px}.reader-issue .reader-panes{padding:0 8px}}
@media(max-width:480px){.categories{grid-template-columns:minmax(0,1fr)}.categories>div+div{border-left:0;border-top:1px solid var(--line)}}
/* Screen typography and QA-specific semantic colors. */
@media screen{
  .sheet>h3:not(.bug-category-heading){font-size:18px}
  .testing-pair>section>h4{font-size:16px}
  .chapter-head .section-icon{width:22px;height:22px}
  .qa>summary>.fold-icon{width:12px;height:12px;flex-basis:12px}
  button:not(.media-thumb),.summary-totals,.summary-list,.summary-list th,.summary-list td,.testing-pair>section{background:var(--paper)}
  .nav-category>summary,tbody th,.summary-top{background:var(--soft)}
  .nav-sub>ul a.nav-issue-link:not([aria-current="location"]),.nav-issue-number,.count-sep,.reader-group>h4 small{color:var(--muted)}
  h3,.qa-title,.reader-meta .category{color:var(--blue)}
  .testing-pair>section,.reader-group>h4{border-left-color:var(--blue)}
  .testing-pair>section>h4,.reader-group>h4{background:var(--active-nav)}
  .summary-entry+.summary-entry .summary-entry-heading td,.bug-category-heading,.reader-issue+.reader-issue,.pane+.pane,.pane-heading,.reader-issue.is-active .qa-heading{border-color:var(--line)}
  .blocker,.problem{--tone:#f0a6a6;--tint:#39262b}
  .major,.preserve{--tone:#e9c28a;--tint:#382e22}
  .minor{--tone:var(--muted);--tint:var(--soft)}
  .expected{--tone:var(--blue);--tint:var(--active-nav)}
  .technical{--tone:#cbb5e9;--tint:#302a3c}
  .implementation{--tone:#a6c2d3;--tint:#28353e}
  .fix{--tone:#9bd4ba;--tint:#23372f}
  .reader-issue{--qa-fill:var(--paper)}
  .reader-issue.is-active{--qa-fill:var(--soft);--qa-accent:var(--blue)}
  .source-excerpt{background:var(--sidebar-bg)}
  .source-line{background:#382e22;border-left-color:#e9c28a}
  dialog::backdrop{background:#11161ccc}
}
@media print{@page{size:A4;margin:14mm}body{background:white}dialog,.view-image{display:none!important}.main{margin:0;padding:0}.sheet,.mast{max-width:none;padding:0 0 14px;border:0;box-shadow:none;margin:0}.reader-panes.paired{grid-template-columns:minmax(0,1fr)}.pane+.pane{border:0;padding:0}.reader-issue .reader-panes{padding:0}.qa>summary.qa-heading{position:static;background:#fff!important;border-bottom-color:var(--line)!important;padding:10px 0}.reader-issue,.reader-issue.is-active{background:#fff!important;border-left:0!important}.reader-issue.is-active .reader-table td{background:#fff!important}.reader-issue.is-active .reader-table th{background:#f4f6f7!important}.qa:not([open])>.reader-panes{display:grid!important}h4,h5,.summary-list thead{break-after:avoid}.media-entry,.summary-entry{break-inside:avoid}.fold-icon{display:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;
const READER_JS = String.raw`
(() => {

  const nav=document.querySelector(".sidebar");
  const toggle=document.querySelector(".reader-nav-toggle"),mobile=window.matchMedia("(max-width:680px)");
let compact=false,mobileOpen=false;
function syncNav(){
  const narrow=mobile.matches,expanded=narrow?mobileOpen:!compact;
  document.documentElement.classList.toggle("reader-compact",!narrow&&compact);
  nav.classList.toggle("is-open",narrow&&mobileOpen);
  nav.inert=narrow&&!mobileOpen;
  const label=narrow?(expanded?"Hide contents":"Contents"):(expanded?"Collapse contents":"Expand contents");
  toggle.setAttribute("aria-expanded",String(expanded));toggle.setAttribute("aria-label",label);toggle.title=label;toggle.querySelector("span").textContent=label;
}
function closeMobile(){if(!mobile.matches||!mobileOpen)return false;mobileOpen=false;syncNav();return true;}
toggle.addEventListener("click",()=>{
  if(mobile.matches){
    mobileOpen=!mobileOpen;syncNav();
    if(mobileOpen)nav.querySelector("a[href],summary")?.focus();
  }else{compact=!compact;syncNav();}
});
mobile.addEventListener("change",()=>{
  const focusWasInside=nav.contains(document.activeElement);
  mobileOpen=false;syncNav();
  if(mobile.matches&&focusWasInside)toggle.focus();
});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&closeMobile())toggle.focus();});
nav.querySelectorAll(".nav-group>summary").forEach(summary=>summary.addEventListener("click",event=>{
  if(mobile.matches||!compact)return;event.preventDefault();compact=false;summary.parentElement.open=true;syncNav();
}));
document.documentElement.classList.add("reader-enhanced");syncNav();
  const links=[...nav.querySelectorAll("a[href^='#']")];
  const qaBlocks=[...document.querySelectorAll(".reader-issue")];
  const overview=document.getElementById("overview").closest(".sheet");
  const anchors=[{element:overview,hash:"#overview"},{element:document.getElementById("bug-list"),hash:"#bug-list"},...Array.from(document.querySelectorAll(".reader-group")).flatMap(group=>{
    const issues=[...group.querySelectorAll(".reader-issue")];
    return issues.length?[{element:group,hash:"#"+issues[0].id},...issues.slice(1).map(issue=>({element:issue,hash:"#"+issue.id}))]:[];
  })];
  let activeHash=null,readingHash="#overview",pendingFrame=0;
  let selectedPosition=null;
  function applyNavigation(hash){
    if(hash===activeHash)return;
    activeHash=hash;
    const active=links.find(a=>a.getAttribute("href")===hash);
    links.forEach(a=>a.removeAttribute("aria-current"));
    qaBlocks.forEach(a=>a.classList.toggle("is-active","#"+a.id===hash));
    if(!active)return;
    active.setAttribute("aria-current","location");
    for(let p=active.parentElement;p&&p!==nav;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;
    if(!mobile.matches&&!compact){
      const r=active.getBoundingClientRect(),sr=nav.getBoundingClientRect();
      if(r.top<sr.top+8)nav.scrollTop+=r.top-sr.top-8;
      else if(r.bottom>sr.bottom-8)nav.scrollTop+=r.bottom-sr.bottom+8;
    }
  }
  function readingPosition(){
    pendingFrame=0;
    if(document.querySelector("dialog[open]"))return;
    if(selectedPosition!==null&&Math.abs(window.scrollY-selectedPosition)<1){
      applyNavigation(readingHash);return;
    }
    selectedPosition=null;
    const line=mobile.matches?80:Math.min(105,window.innerHeight*.2);
    let hash="#overview";
    for(const anchor of anchors){
      if(anchor.element.getBoundingClientRect().top>line)break;
      hash=anchor.hash;
    }
    const last=qaBlocks[qaBlocks.length-1];
    if(last&&window.scrollY>0&&window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2){
      const rect=last.getBoundingClientRect();
      if(rect.bottom>0&&rect.top<window.innerHeight)hash="#"+last.id;
    }
    readingHash=hash;applyNavigation(readingHash);
  }
  function queueReading(){if(!pendingFrame)pendingFrame=requestAnimationFrame(readingPosition);}
  function followScroll(){
    if(selectedPosition!==null&&Math.abs(window.scrollY-selectedPosition)>=1)selectedPosition=null;
    queueReading();
  }
  function selectHash(hash,move,focus){
    const target=document.getElementById(hash.slice(1));
    if(!target)return;
    const closed=closeMobile();
    const issue=target.matches(".reader-issue")?target:target.matches(".reader-group")?target.querySelector(".reader-issue"):null;
    if(issue){const qa=issue.querySelector("details.qa");qa.open=true;if(focus||closed)qa.querySelector("summary").focus({preventScroll:true});}
    else if(focus||closed){target.setAttribute("tabindex","-1");target.focus({preventScroll:true});}
    readingHash=issue?"#"+issue.id:hash;
    applyNavigation(readingHash);
    if(move)target.scrollIntoView({block:"start",behavior:"auto"});
    selectedPosition=window.scrollY;
    queueReading();
  }
  document.addEventListener("click",event=>{
    const a=event.target instanceof Element?event.target.closest('.sidebar a[href^="#"],a.summary-title[href^="#"]'):null;
    if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const hash=a.getAttribute("href");
    if(!document.getElementById(hash.slice(1)))return;
    event.preventDefault();
    if(location.hash!==hash)history.pushState(null,"",hash);
    selectHash(hash,true,event.detail===0);
  });
  window.addEventListener("hashchange",()=>selectHash(location.hash||"#overview",true,false));
  window.addEventListener("scroll",followScroll,{passive:true});
  window.addEventListener("resize",()=>{selectedPosition=null;followScroll();},{passive:true});
  document.addEventListener("toggle",event=>{if(event.target.matches("details.qa"))followScroll();},true);
  window.addEventListener("load",queueReading);
  if(location.hash)selectHash(location.hash,true,false);else queueReading();
  const dialog=document.getElementById("reader-viewer");
  const image=document.getElementById("viewer-image");
  const navBar=document.getElementById("viewer-nav");
  const prev=document.getElementById("viewer-prev"),next=document.getElementById("viewer-next");
  let entries=[],index=0,trigger=null;
  function showImage(){
    const entry=entries[index],source=entry.querySelector("img");
    image.src=source.src;image.alt=source.alt;
    document.getElementById("viewer-title").textContent=entry.querySelector(".media-title").textContent;
    document.getElementById("viewer-caption").textContent=entry.querySelector(".media-caption").textContent;
    document.getElementById("viewer-meta").textContent=[...entry.closest(".reader-issue").querySelectorAll(".reader-meta>span")].map(x=>x.textContent.trim()).join(" | ");
    navBar.hidden=entries.length<2;
    document.getElementById("viewer-position").textContent=(index+1)+" / "+entries.length;
    prev.disabled=index===0;next.disabled=index===entries.length-1;
  }
  document.querySelectorAll(".media-thumb,.view-image").forEach(button=>button.addEventListener("click",()=>{
    const entry=button.closest(".image-entry");
    entries=[...entry.closest(".reader-issue").querySelectorAll(".image-entry")];index=entries.indexOf(entry);trigger=button;
    showImage();dialog.showModal();
  }));
  prev.addEventListener("click",()=>{if(index>0){index--;showImage();}});
  next.addEventListener("click",()=>{if(index+1<entries.length){index++;showImage();}});
  document.getElementById("viewer-close").addEventListener("click",()=>dialog.close());
  image.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{image.removeAttribute("src");trigger?.focus();});
  const codeDialog=document.getElementById("reader-code-viewer");
  const codeContent=document.getElementById("code-viewer-content");
  let codeTrigger=null;
  document.querySelectorAll(".view-code").forEach(button=>button.addEventListener("click",()=>{
    const entry=button.closest(".code-entry");
    document.getElementById("code-viewer-title").textContent=entry.querySelector(".code-location").textContent;
    document.getElementById("code-viewer-meta").textContent=[...entry.closest(".reader-issue").querySelectorAll(".reader-meta>span")].map(x=>x.textContent.trim()).join(" | ");
    document.getElementById("code-viewer-reason").textContent=entry.querySelector(".code-reason").textContent;
    codeContent.replaceChildren(entry.querySelector(".source-excerpt").cloneNode(true));
    codeTrigger=button;codeDialog.showModal();
  }));
  document.getElementById("code-viewer-close").addEventListener("click",()=>codeDialog.close());
  codeDialog.addEventListener("close",()=>{codeContent.replaceChildren();codeTrigger?.focus();});
  for(const modal of [dialog,codeDialog]){
    modal.addEventListener("click",event=>{
      if(event.target!==modal)return;
      const rect=modal.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)modal.close();
    });
    modal.addEventListener("close",()=>queueReading());
  }
  if(typeof dialog.showModal==="function"&&typeof codeDialog.showModal==="function")document.documentElement.classList.add("reader-viewers");
  let printClosed=null;
  window.addEventListener("beforeprint",()=>{if(printClosed!==null)return;printClosed=[...document.querySelectorAll("main details:not([open])")];printClosed.forEach(x=>x.open=true);});
  window.addEventListener("afterprint",()=>{if(printClosed===null)return;printClosed.forEach(x=>x.open=false);printClosed=null;});
})();
`;
