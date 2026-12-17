import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SkillUpdates } from '../src/updates/manager.js'
import { release, releaseTime } from '../src/updates/release.js'
import type { Remote, RemoteResult, UpdateState } from '../src/updates/types.js'

const id = 'tdd'
const base = release.find(r => r.id === id)!
const day = 86400_000
const body = (commit: string) => Buffer.from('---\nname: tdd\n---\nversion ' + commit)
function change(version: string): Remote {
  const commit = version.repeat(40)
  const bytes = body(commit)
  const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
  return { id, commit, url: base.url.replace(base.commit,commit), files: [{path:'SKILL.md',sha,size:bytes.length}] }
}
let home: string, file: string, root: string
let upstream: RemoteResult
let guard: string | Set<string>
let onDownload: () => void
let names: Set<string>
let manager: SkillUpdates
const download = vi.fn(async (remote: Remote) => {
  onDownload()
  return new Map([['SKILL.md',body(remote.commit)]])
})
const check = vi.fn(async () => release.map(r => r.id === id ? upstream : r))
const load = () => new SkillUpdates(root, () => guard, { check, download, home, registered: async () => names })
const row = (state: UpdateState) => state.items.find(i=>i.id===id)!
const revision = async () => (await manager.read()).revision
const scan = async () => manager.mutate({action:'check',revision: await revision()})
const apply = (s: UpdateState) => manager.mutate({action:'apply',id,revision:s.revision,expected:row(s).status,commit:row(s).commit})
const auto = async (s: UpdateState) => manager.mutate({action:'auto',enabled:true,id,revision:s.revision,commit:row(s).commit})
const install = async () => apply(await scan())
beforeEach(() => {
  vi.clearAllMocks()
  home=mkdtempSync(join(tmpdir(),'chef-manager-'))
  file=join(home,'skills',id,'SKILL.md')
  root=join(home,'storages','chef')
  upstream=change('a')
  guard=new Set()
  names=new Set()
  onDownload=()=>{}
  manager=load()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  rmSync(home,{force:true,recursive:true})
})
describe('host-owned updates', () => {
  it('offers a pinned seed without networking, and never writes on a catalog read', async () => {
    const s=await manager.read()
    expect(s.items).toHaveLength(45)
    expect(s.intervalDays).toBe(7)
    expect(s.lastCheck).toBeUndefined()
    expect(s.items.some(i=>i.auto)).toBe(false)
    expect(row(s).changed).toContain('+ SKILL.md')
    expect(existsSync(root)).toBe(false)
    expect(check).not.toHaveBeenCalled()
  })
  it('persists opt-in, advances a verified copy and restores with automation off', async () => {
    const initial=await install()
    expect(row(initial)).toMatchObject({status:'current',canAuto:true,canRollback:false})
    upstream=change('b')
    expect(row(await scan())).toMatchObject({status:'update',changed:['~ SKILL.md']})
    expect(download).toHaveBeenCalledTimes(1)
    await apply(await manager.read())
    await auto(await manager.read())
    manager=load()
    upstream=change('c')
    const fresh=await scan()
    expect(row(fresh)).toMatchObject({auto:true,status:'current',canRollback:true})
    expect(readFileSync(file)).toEqual(body('c'.repeat(40)))
    const restored=await manager.mutate({action:'rollback',id,revision:fresh.revision})
    expect(readFileSync(file)).toEqual(body('b'.repeat(40)))
    expect(row(restored)).toMatchObject({status:'update',auto:false,canRollback:false})
    expect(row(await scan()).status).toBe('update')
  })
  it('refuses local drift even if auto was already active',async()=>{
    await auto(await install())
    upstream=change('b')
    writeFileSync(file,'edited')
    const s=await scan()
    expect(row(s)).toMatchObject({status:'changed',canApply:false,canRollback:false})
    expect(download).toHaveBeenCalledTimes(1)
    expect(readFileSync(file,'utf8')).toBe('edited')
    await manager.mutate({action:'auto',revision:s.revision,id,enabled:false})
    expect(row(await manager.read()).auto).toBe(false)
  })
  it('checks draft, active-run and owner protection at publication time',async()=>{
    await install()
    upstream=change('b')
    const s=await scan()
    onDownload=()=>{guard=new Set([id])}
    await expect(apply(s)).rejects.toThrow()
    expect(row(await manager.read()).canApply).toBe(false)
    guard='Active run'
    await expect(apply(s)).rejects.toThrow()
    guard=new Set()
    const owner=new AbortController()
    onDownload=()=>owner.abort()
    await expect(manager.mutate({action:'apply',revision:s.revision,id,commit:row(s).commit,expected:'update'},()=>{},owner.signal)).rejects.toThrow()
    expect(readFileSync(file)).toEqual(body('a'.repeat(40)))
  })
  it('prevents install if DSH has a different provider, even one appearing mid-download',async()=>{
    const s=await scan()
    onDownload=()=>names.add(id)
    await expect(apply(s)).rejects.toThrow()
    expect(row(await manager.read()).status).toBe('blocked')
    expect(existsSync(file)).toBe(false)
  })
  it('retains a known-good baseline after failures and never fetches failed skills',async()=>{
    await auto(await install())
    upstream={id,error:'rate limited'}
    const failed=await scan()
    expect(row(failed)).toMatchObject({status:'unknown',canApply:false,commit:'a'.repeat(40)})
    expect(failed.nextCheck).toBe(failed.lastCheck!+day/4)
    const again=await scan()
    expect(again.nextCheck).toBe(again.lastCheck!+7*day)
    upstream=change('b')
    expect(row(await scan()).status).toBe('current')
    expect(readFileSync(file)).toEqual(body('b'.repeat(40)))
  })
  it('defers automation for protected drafts and never restores a deliberately removed copy',async()=>{
    await auto(await install())
    upstream=change('b')
    guard=new Set([id])
    expect(row(await scan())).toMatchObject({status:'update',canApply:false})
    guard=new Set()
    rmSync(join(home,'skills',id),{recursive:true})
    expect(row(await scan()).status).toBe('missing')
    expect(download).toHaveBeenCalledTimes(1)
    expect(existsSync(file)).toBe(false)
  })
  it('rejects stale revisions, status swaps, forged commits, extra keys and untrusted sources',async()=>{
    const s=await scan()
    const request={id,action:'apply',revision:s.revision,expected:'missing',commit:row(s).commit}
    for(const delta of [{revision:0},{expected:'update'},{commit:'d'.repeat(40)},{url:'https://example.invalid'},{id:'../escape'},{id:'review'}])
      await expect(manager.mutate({...request,...delta})).rejects.toThrow()
    for(const intervalDays of [null,-1,31,7.5,'7'])
      await expect(manager.mutate({action:'schedule',revision:s.revision,intervalDays})).rejects.toThrow()
    expect(download).not.toHaveBeenCalled()
  })
  it('serializes concurrent changes',async()=>{
    const one=manager.mutate({action:'check',revision:0})
    await expect(manager.mutate({action:'schedule',revision:0,intervalDays:1})).rejects.toThrow()
    await one
  })
  it('defaults to weekly and catches up once after sleep, then shuts down cleanly',async()=>{
    vi.stubEnv('DSH_CHEF_NO_BACKGROUND','0')
    vi.useFakeTimers()
    vi.setSystemTime(releaseTime)
    const stop=manager.start()
    await vi.advanceTimersByTimeAsync(7*day-1)
    expect(check).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(check).toHaveBeenCalledTimes(1)
    stop()
    vi.setSystemTime(releaseTime+30*day)
    manager=load()
    const end=manager.start()
    await vi.advanceTimersByTimeAsync(30_000)
    expect(check).toHaveBeenCalledTimes(2)
    end()
    await vi.advanceTimersByTimeAsync(45*day)
    expect(check).toHaveBeenCalledTimes(2)
  })
  it('honors Off across reboots and does not overflow long intervals',async()=>{
    vi.stubEnv('DSH_CHEF_NO_BACKGROUND','0')
    vi.useFakeTimers()
    vi.setSystemTime(releaseTime)
    await manager.mutate({action:'schedule',revision:0,intervalDays:0})
    manager=load()
    const stop=manager.start()
    await vi.advanceTimersByTimeAsync(12*day)
    expect(check).not.toHaveBeenCalled()
    await manager.mutate({action:'schedule',revision:1,intervalDays:30})
    await vi.advanceTimersByTimeAsync(18*day)
    expect(check).toHaveBeenCalledTimes(1)
    stop()
  })
  it.each(['commit','duplicate','nested','size','retry','automatic'])('pauses on malformed persisted %s',async corruption=>{
    await scan()
    const path=join(root,'updates.json')
    const saved=JSON.parse(readFileSync(path,'utf8'))
    const entry=saved.entries[Object.keys(saved.entries)[0]]
    const files=entry.remote.files
    switch(corruption){
      case 'commit':entry.remote.commit=[entry.remote.commit];break
      case 'duplicate':files.push(files[0]);break
      case 'nested':files.push({...files[0],path:'nested/SKILL.md'});break
      case 'size':files[0].size=128*1024*1024;break
      case 'retry':saved.retry='false';break
      case 'automatic':entry.auto=true;delete entry.baseline;break
    }
    writeFileSync(path,JSON.stringify(saved))
    manager=load()
    expect((await manager.read()).items.length).toBe(0)
    await expect(scan()).rejects.toThrow()
    expect(check).toHaveBeenCalledTimes(1)
  })
  it('stops when storage is damaged',async()=>{
    await scan()
    writeFileSync(join(root,'updates.json'),'{}')
    manager=load()
    expect((await manager.read()).items).toEqual([])
    await expect(scan()).rejects.toThrow()
    expect(check).toHaveBeenCalledTimes(1)
  })
})
