import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import * as jsx from 'react/jsx-runtime'
import { ReportText } from '../client/ReportText'
import { panelSize } from '../client/ReportPanel'
import { ApprovalBar, ReviewDock, NoticeStatus, approvalQueue } from '../client/Decisions'
import type { BoardRun, BoardTask } from '../client/board-store'
import { SwarmTab } from '../client/SwarmTab'

const run: BoardRun = {id:'r', title:'Original project', status:'running', taskIds:['plan','build','review'], spec:'', createdAt:1,updatedAt:2,
 dispatch:{sessionId:'old',cwd:'/same'},noticeTargetState:'archived'}
const task: BoardTask = {runId:run.id,id:'review',subject:'Check startup',status:'reviewing',humanReview:true,reviewGate:'human',attempts:1,updatedAt:2,
 role:'reviewer',description:'Check carefully',reviewEpisode:'episode-1',attemptId:'attempt-1',artifactDigest:'digest',
 chef:{planId:'sample',revision:1},summary:'## Report title\n\n**Checked**\n\n| Item | Result |\n|---|---|\n| \u0060start\u0060 | pass |\n\n1. detail\n2. detail'}
const render=renderToStaticMarkup
describe('review experience',()=>{
 it('renders every row and list item through the shipped DSH module wrapper', () => {
   // Exercise the packaged JavaScript. Adding indentation inside multiline
   // template literals in the module wrapper breaks Markdown line splitting.
   let View: typeof SwarmTab | undefined
   const slots = {
     inject: (name: string, mount: () => void) => { if (name === 'conversation.view') mount() },
     register: (_: unknown, view: typeof SwarmTab) => { View = view },
   }
   const window = { __ModuleLoader__: {
     load({factory}: {factory: (require: (name: string) => unknown) => {apply(ctx: { slots: typeof slots }): void}}) {
       factory(name => {
         if (name === 'react') return React
         if (name === 'react/jsx-runtime') return jsx
         throw new Error('Unexpected browser import ' + name)
       }).apply({slots})
     },
   } }
   runInNewContext(readFileSync(new URL('../lib/client.js',import.meta.url), 'utf8'), { window, URL, TextEncoder, TextDecoder, console })
   const Dashboard = View!
   const multi = {...task, summary: ['| Task | Result |','|---|---|','| Launch | OK |','| Tests | 29/29 |','| Browser | 18/18 |','| Replay | OK |','| Input | Valid |','','- First point','- Second point'].join('\n')}
   const html = render(<Dashboard initialView="overview" initialBoard={{seq:5,service:'chef',version:'test',at:3,runs:[run],tasks:[multi],roles:{}}} initialSelectedTask={multi} />)
   expect(html.match(/<tr>/g)).toHaveLength(6)
   expect(html).toContain('<td>18/18</td>')
   expect(html).toContain('<li>Second point</li>')
 })
 it('formats structured results and keeps untrusted output inert',()=>{
   const html=render(<ReportText text={task.summary!+'\n\n<button>Approve</button>\n\n![img](https://invalid.test/x) [x](javascript:foo)'} />)
   for(const text of ['<table>','<th scope="col">Item','<strong>Checked</strong>','<code>start</code>','<ol','&lt;button&gt;'])expect(html).toContain(text)
   expect(html).not.toMatch(/<(button|a |img|script|iframe)/)
 })
 it('flags archived and large shortened reports without inventing missing findings',()=>{
   for(const size of [2000,32768])expect(render(<ReportText text={'a'.repeat(size)+'…'}/>)).toContain('ends early')
   expect(render(<ReportText text={'b'.repeat(2700)}/>)).not.toContain('ends early')
 })
 it('allows custom widths and reserves usable space for the main pane',()=>{
   expect(panelSize(2261,null).width).toBe(800)
   expect(panelSize(1500,734).width).toBe(734)
   expect(panelSize(1500,320).width).toBe(380)
   expect(panelSize(960,4900,true).width).toBe(460)
   expect(panelSize(940,2030).width).toBe(570)
 })
 it('filters closed runs, hidden workspaces and agent reviews while including launches',()=>{
   const items=approvalQueue([run,{...run,id:'past',status:'completed'},{...run,id:'new',status:'planning'}],
    [task,{...task,id:'auto',humanReview:false,reviewGate:'agent'},{...task,runId:'hidden'},{...task,runId:'past'}])
   expect(items.map(x=>x.run.id)).toEqual(['r','new'])
   const banner=render(<ApprovalBar pending={items} onOpen={()=>{}}/>)
   expect(banner).toContain('Review &amp; decide')
   expect(banner).toContain('1 / 2')
   expect(banner).not.toContain('>Approve<')
 })
 it.each(['overview','board','flow'] as const)('puts one guarded decision before the scrolling %s report',initialView=>{
   const html=render(<SwarmTab initialView={initialView} initialBoard={{seq:5,service:'chef',version:'0.2.6',at:3,runs:[run],tasks:[task],roles:{}}} initialSelectedTask={task} />)
   expect(html).toContain('role="separator"')
   expect(html.match(/>Approve</g)).toHaveLength(1)
   expect(html.indexOf('>Approve<')).toBeLessThan(html.indexOf('dsh-chef-report-scroll'))
   expect(html).toMatch(/<table>.*Check carefully/s)
 })
 it('refuses approvals while catching up and does not send updates across workspaces',()=>{
   const props={run,task,sessionId:'other',send:()=>{},blocked:true}
   expect(render(<ReviewDock {...props} cwd="/same" />)).toMatch(/disabled="">Approve<.*type="checkbox"/s)
   expect(render(<ReviewDock {...props} cwd="/other" />)).not.toContain('checkbox')
 })
 it('offers recovery for archived targets and hides the action on acknowledged receipt',()=>{
   const complete={...run,status:'completed',completedAt:42}
   const props={sessionId:'new',send:()=>{},blocked:false,cwd:'/same'}
   expect(render(<NoticeStatus {...props} run={complete}/>)).toContain('Send result to this chat')
   expect(render(<NoticeStatus {...props} run={run}/>)).toContain('Get updates here')
   expect(render(<NoticeStatus {...props} run={{...complete,notice:{state:'delivered',outcome:'completed',sessionId:'new',at:43}}}/>)).not.toContain('<button')
 })
})
