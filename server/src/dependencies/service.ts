import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { db } from '../db.js'
import { competitionAnswerFile, isFileCompetition, submissionsOpen, type Competition, type Submission } from '@shared/competitions'
import { DEPENDENCY_ERROR_KEYS, DEPENDENCY_LIMITS, dependencyActive, type AdminDependencyOverview, type DependencyBundle, type DependencyOverview, type EnvironmentRevision } from '@shared/dependencies'
import { getCompetition, getEntrant, joinedAt, listEntrantSubmissions, acceptSubmission, attemptsLeft, intakePlan, leftToday } from '../competitions/store.js'
import { pastGrace } from '../competitions/results.js'
import { competitionBackend, competitionRunner } from '../competitions/runner-port.js'
import '../competitions/broker-runner.js'
import { prepareDependencies, cleanupPreparationResources } from './preparation.js'
import { prepareBrokerDependencies } from './broker-preparation.js'
import { DependencyPreparationError, dependencyLogEntry } from './preparation-contract.js'
import type { PreparationRequest, PreparationResult } from './preparation-contract.js'
import { ensureCompetitionRevision } from './revisions.js'
import { dependencyMessage } from './messages.js'
import * as store from './store.js'
import * as files from './files.js'
import { reserveWork, workBudgetSnapshot } from '../ops/work-budget.js'
import { competitionCapabilities, assertCompetitionCapability, type CompetitionNeeds } from '../competitions/capabilities.js'

const events=new EventEmitter()
events.setMaxListeners(0)
const controllers=new Map<string,AbortController>()
let timer:ReturnType<typeof setInterval>|null=null
let active:Promise<void>|null=null
let starting:Promise<boolean>|null=null
let stopping=false
let lastGC=0
let lastGCAttempt=0
const diagnostics={preparationFailures:0,cleanupFailures:0,published:0,waitingForResources:false}
/**
 * The preparations holding a memory reservation right now, for the owner's
 * «Работают сейчас» (routes/admin-running.ts): from the moment the lease is
 * taken to its release. Kept beside `controllers` rather than derived from
 * it: a claimed bundle still waiting for memory holds nothing.
 */
const PREPARATION_MB=1664
const preparing=new Map<string,{competitionId:string;startedAt:number}>()
export function runningPreparations():{id:string;competitionId:string;startedAt:number;memoryMb:number}[]{
 return [...preparing].map(([id,p])=>({id,...p,memoryMb:PREPARATION_MB}))
}
export function dependencyPreparationDiagnostics(){return {...diagnostics,active:controllers.size,running:timer!==null,starting:starting!==null,lastGCAt:lastGC||null}}
const emit=(id:string):void=>{events.emit(id)}
export function watchBundle(id:string,callback:()=>void):()=>void { events.on(id,callback);return()=>events.off(id,callback) }
export function hasJoined(c:string,e:string):boolean { return joinedAt(c,e)!==null||listEntrantSubmissions(c,e).length>0 }
function retainedRevision(c:Competition):EnvironmentRevision|null {
 const revision=store.competitionRevision(c.id)
 return revision?.environmentName===c.environment?revision:null
}
/**
 * The competition's pinned base, pinned now if it is not yet, once the
 * executor can run it. `needs` is what the caller is about to run: the doors
 * that run the notebook (the upload, the baseline check) pass its card
 * (capabilities.ts · notebookNeeds) and are refused here too when no card is
 * given; preparing a package set and saving a draft run no notebook and ask
 * for none. Asked with the card, a GPU competition without one refused the
 * preparation its own panel offered (preparation.available), in the words
 * "this competition needs a GPU".
 */
export async function executionRevision(c:Competition,needs:CompetitionNeeds={}):Promise<EnvironmentRevision|null>{
 const retained=retainedRevision(c)
 await assertCompetitionCapability('execution',c.environment,competitionBackend()==='broker'?undefined:retained?.imageDigest,needs)
 if(competitionBackend()==='test')return retained
 return ensureCompetitionRevision(c)
}
/**
 * Whether the base may be pinned for the panels: the executor works, or works
 * and only the card is missing (`gpu_unavailable` comes last, on a runtime
 * that is otherwise up) — the base is the same with a card or without, and a
 * participant must be able to prepare packages before the owner gives one.
 */
const basePinnable=(execution:{available:boolean;code:string}):boolean=>execution.available||execution.code==='gpu_unavailable'
export async function dependencyOverview(c:Competition,eid:string):Promise<DependencyOverview>{
 const fileMode=isFileCompetition(c)
 const retained=retainedRevision(c)
 const capabilities=await competitionCapabilities(c.environment,competitionBackend()==='broker'?undefined:retained?.imageDigest,fileMode?{}:{gpu:c.limits.gpu===true})
 const revision=basePinnable(capabilities.execution)?await executionRevision(c).catch(()=>retained):retained
 const policy=store.policyOf(c.id)
 return {capabilities,policy:fileMode?{...policy,enabled:false}:policy,revision,draft:store.draftOf(c.id,eid),bundles:fileMode?[]:store.listBundles(c.id,eid),joined:hasJoined(c.id,eid),quota:store.preparationQuota(eid),memoryMb:c.limits.memoryMb}
}
export async function adminDependencyOverview(c:Competition):Promise<AdminDependencyOverview>{
 const retained=retainedRevision(c)
 const capabilities=await competitionCapabilities(c.environment,competitionBackend()==='broker'?undefined:retained?.imageDigest,{gpu:c.limits.gpu===true})
 const revision=basePinnable(capabilities.execution)?await executionRevision(c).catch(()=>retained):retained
 return {capabilities,policy:store.policyOf(c.id),revision,bundles:store.listBundles(c.id).map(b=>({...b,entrantName:getEntrant(b.entrantId)?.name??'—'}))}
}
export function ownBundle(c:string,eid:string,bid:string):DependencyBundle{
 const b=store.getBundle(bid)
 if(!b||b.competitionId!==c||b.entrantId!==eid)throw new store.DependencyStoreError('dependency_owner',404)
 return b
}
export async function prepareBundle(c:Competition,eid:string,text:string):Promise<DependencyBundle>{
 if(isFileCompetition(c))throw new store.DependencyStoreError('dependency_disabled',403)
 if(!hasJoined(c.id,eid))throw new store.DependencyStoreError('dependency_join',403)
 if(!store.policyOf(c.id).enabled)throw new store.DependencyStoreError('dependency_disabled',403)
 // A URL or a pip option is refused at once, before the runtime probes below can answer something else first.
 store.checkRequirementSources(store.checkRequirements(text))
 await assertCompetitionCapability('preparation',c.environment,competitionBackend()==='broker'?undefined:store.competitionRevision(c.id)?.imageDigest)
 const revision=await executionRevision(c)
 if(!revision)throw new store.DependencyStoreError('dependency_image',503)
 if(competitionBackend()!=='test')await startDependencyPump()
 const free=files.freeDependencyBytes()
 if(free!==null&&free<files.preparationPeakBytes(store.policyOf(c.id).maxDownloadBytes)+workBudgetSnapshot().diskBytes)throw new store.DependencyStoreError('disk_full',507)
 const b=store.createBundle(c.id,eid,revision.id,text)
 wakeDependencyPump()
 return b
}
export async function cancelPreparation(id:string):Promise<DependencyBundle|null>{
 const result=store.cancelBundle(id)
 controllers.get(id)?.abort()
 emit(id)
 return result
}
export function publicExecution(submission:Submission,environmentName:string):Submission {
 return {...submission,execution:store.submissionEnvironment(submission.id,environmentName)}
}
/**
 * SQL acceptance and the environment binding either both commit, or neither
 * does.
 *
 * `startedAt` is when the upload's request arrived: the deadline is judged by
 * it, and the body must still arrive within the grace (competitions/results.ts).
 * A person's submission that is still waiting is replaced by this one, and
 * the day's quota is counted as if it already were — the replaced one never
 * runs and does not count (store.ts · intakePlan).
 *
 * LATENESS IS DECIDED HERE, ONCE, inside the transaction that accepts: by the
 * moment the upload began, against the competition as it is now. An upload
 * begun on time whose body came after the grace is late when late intake is
 * open, and refused when it is not; so is one begun before "Finish now" and
 * finished after it. Every later reader takes the stored flag and never
 * recomputes it (Submission.late); only the teacher moving the deadline later
 * clears it (store.ts · forgiveLateSubmissions).
 */
export const acceptPinnedSubmission=db.transaction((c:Competition,eid:string,fileName:string,bytes:number,revision:EnvironmentRevision|null,bundleId:string|null,options:{baseline?:boolean;startedAt?:number}={}):Submission&{replaced:Submission|null}=>{
 const current=getCompetition(c.id)
 if(!current||current.environment!==c.environment||isFileCompetition(current)!==isFileCompetition(c)||competitionAnswerFile(current)!==competitionAnswerFile(c))throw new store.DependencyStoreError('dependency_revision')
 const fileMode=isFileCompetition(current)
 if(fileMode&&bundleId)throw new store.DependencyStoreError('dependency_disabled',403)
 let replaced:Submission|null=null
 let late=false
 const now=Date.now()
 if(!options.baseline){
  const startedAt=options.startedAt??now
  const intake=submissionsOpen(current,startedAt)
  late=intake==='late'||(intake==='open'&&pastGrace(current,now)&&submissionsOpen(current,now)==='late')
  if(!late&&(intake!=='open'||pastGrace(current,now)))throw new store.DependencyStoreError('dependency_closed',403)
  const plan=intakePlan(c.id,eid,late)
  if(plan==='in_flight')throw new store.DependencyStoreError('dependency_submission_active')
  if(plan==='on_time_waiting')throw new store.DependencyStoreError('dependency_submission_on_time')
  replaced=plan.replaces
  const left=leftToday(current,eid,now,replaced?.id??null);if(left!==null&&left<=0)throw new store.DependencyStoreError('dependency_submission_quota',429)
  const attempts=attemptsLeft(current,eid,now)
  // The words, with the ceiling's number, are the upload door's (routes/competitions.ts · INTAKE_REFUSALS).
  if(attempts!==null&&attempts<=0)throw new store.DependencyStoreError('dependency_submission_attempts',429)
  options={...options,startedAt}
 }
 if(revision&&store.competitionRevision(c.id)?.id!==revision.id)throw new store.DependencyStoreError('dependency_revision')
 if(!fileMode)store.assertUsableBundle(c.id,eid,revision?.id??'',bundleId)
 const submission=acceptSubmission({competitionId:c.id,entrantId:eid,fileName,bytes,replaces:replaced?.id??null,late,sentAt:options.startedAt??now,kind:fileMode?'metric':'notebook'})
 store.bindSubmission(submission.id,revision?.id??null,bundleId,revision===null)
 return {...publicExecution(submission,c.environment),replaced}
})
function sanitizedLog(line:string,stage:string):string {
 return line.split(stage).join('[work]').replace(/https?:\/\/\S+/g,'[registry URL]').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').slice(0,1000)
}
export async function processNextPreparation(prepare:(request:PreparationRequest)=>Promise<PreparationResult>=competitionBackend()==='broker'?prepareBrokerDependencies:prepareDependencies):Promise<boolean>{
 if(!(await competitionCapabilities()).preparation.available)return false
 const bundle=store.claimNextBundle();if(!bundle)return false
 const controller=new AbortController();controllers.set(bundle.id,controller)
 let stage:string|null=null
 let release:(()=>void)|null=null
 try{
  const revision=store.getRevision(bundle.revisionId)
  if(!revision)throw new store.DependencyStoreError('dependency_image',503)
  const free=files.freeDependencyBytes(),limits=store.bundleLimits(bundle.id)
  const diskBytes=files.preparationPeakBytes(limits.maxDownloadBytes)
  if(free!==null&&free<diskBytes)throw new store.DependencyStoreError('disk_full',507)
  const {availableMb}=await competitionRunner().capacity()
  release=reserveWork({id:'prepare:'+bundle.id,kind:'preparation',memoryMb:PREPARATION_MB,diskBytes},{availableMemoryMb:availableMb,availableDiskBytes:free})
  diagnostics.waitingForResources=!release
  if(!release){store.deferClaim(bundle.id);return false}
  preparing.set(bundle.id,{competitionId:bundle.competitionId,startedAt:Date.now()})
  stage=files.freshStaging(bundle.id)
  const result=await prepare({id:bundle.id,imageDigest:revision.imageDigest,requirementsText:bundle.requirementsText,basePackages:revision.packages,workDir:stage,...limits,wallSeconds:DEPENDENCY_LIMITS.wallSeconds,signal:controller.signal,onProgress(update){
   // Our own steps are codes, kept only when they are ours; raw text (Docker's
   // output) loses the staging path and registry URLs before anyone reads it.
   const log=typeof update.log==='string'?sanitizedLog(update.log,stage!):dependencyLogEntry(update.log)
   store.updateProgress(bundle.id,{...update,log});emit(bundle.id)
  }})
  if(controller.signal.aborted||!dependencyActive(store.getBundle(bundle.id)?.state??'cancelled'))return true
  if(result.downloadBytes>limits.maxDownloadBytes)throw new DependencyPreparationError('download_limit','Package downloads exceed their stored limit',undefined,{params:{bytes:result.downloadBytes,limitBytes:limits.maxDownloadBytes}})
  if(result.installedBytes>limits.maxInstalledBytes)throw new DependencyPreparationError('installed_limit','Installed packages exceed their stored limit',undefined,{params:{bytes:result.installedBytes,limitBytes:limits.maxInstalledBytes}})
  await files.publishBundle(bundle.id,result)
  if(!store.completeBundle(bundle.id,result))files.removeBundleFiles(bundle.id)
  else diagnostics.published=Math.min(Number.MAX_SAFE_INTEGER,diagnostics.published+1)
 }catch(error){
  diagnostics.preparationFailures=Math.min(Number.MAX_SAFE_INTEGER,diagnostics.preparationFailures+1)
  const errno=error&&typeof error==='object'&&'code' in error?String(error.code):''
  const code=stopping?'worker_restarted':error instanceof store.DependencyStoreError||error instanceof DependencyPreparationError?error.code:['ENOSPC','EDQUOT'].includes(errno)?'disk_full':'preparation_failed'
  const params=!stopping&&error instanceof DependencyPreparationError?error.params:undefined
  const message=dependencyMessage(code,params,bundle.requirementsText)
  // A failure with a text of its own is explained there, with its numbers and in the
  // reader's language; only one without leaves its raw message in the technical log.
  if(error instanceof Error&&stage&&!Object.hasOwn(DEPENDENCY_ERROR_KEYS,code))store.updateProgress(bundle.id,{state:'verifying',log:sanitizedLog(error.message,stage)})
  store.failBundle(bundle.id,code,message,error instanceof DependencyPreparationError?error.line:undefined,params)
 }finally{
  release?.()
  preparing.delete(bundle.id)
  controllers.delete(bundle.id)
  if(stage)try{files.removeStaging(bundle.id)}catch(error){diagnostics.cleanupFailures=Math.min(Number.MAX_SAFE_INTEGER,diagnostics.cleanupFailures+1);console.error('[dependencies] staging cleanup failed',error)}
  emit(bundle.id)
 }
 return true
}
function collect():void{
 if(Date.now()-lastGC<3600000||Date.now()-lastGCAttempt<60000)return
 lastGCAttempt=Date.now()
 for(const key of store.unusedBundles(Date.now()-DEPENDENCY_LIMITS.retainedUnusedDays*86400000)){
  if(store.removeUnusedBundle(key))files.removeBundleFiles(key)
 }
 for(const hash of store.orphanArtifacts()){files.removeArtifactFile(hash);store.removeOrphanArtifact(hash)}
 files.reconcileBundles(store.knownBundleIds())
 files.reconcileArtifacts(store.knownArtifactHashes())
 // Old partial staging is not a durable bundle and is never mounted for execution.
 const root=path.join(files.dependencyRoot,'staging')
 for(const key of fs.readdirSync(root)){
  if(!/^[a-f0-9]{32}$/.test(key))continue
  const b=store.getBundle(key)
  if(b&&dependencyActive(b.state))continue
  if(fs.lstatSync(path.join(root,key)).mtimeMs<Date.now()-86400000)files.removeStaging(key)
 }
 lastGC=Date.now()
}
export function wakeDependencyPump():void{
 if(!timer||active||stopping)return
 active=processNextPreparation().then(()=>undefined).catch(error=>console.error('[dependencies] preparation failed',error)).finally(()=>{active=null;if(!stopping)try{collect()}catch(error){diagnostics.cleanupFailures=Math.min(Number.MAX_SAFE_INTEGER,diagnostics.cleanupFailures+1);console.error('[dependencies] cleanup failed',error)}})
}
export async function startDependencyPump():Promise<boolean>{
 if(timer)return true
 if(starting)return starting
 starting=(async()=>{
  stopping=false
  if(!(await competitionCapabilities()).preparation.available)return false
  if(competitionBackend()==='docker')await cleanupPreparationResources()
  if(stopping)return false
  store.recoverPreparations()
  files.ensureDependencyStorage()
  timer=setInterval(wakeDependencyPump,1000)
  timer.unref()
  wakeDependencyPump()
  return true
 })()
 try{return await starting}finally{starting=null}
}
export async function stopDependencyPump():Promise<void>{
 stopping=true
 if(timer)clearInterval(timer)
 timer=null
 for(const controller of controllers.values())controller.abort()
 await starting?.catch(()=>undefined)
 await active
}
