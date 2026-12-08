import {test,expect,type Page} from '@playwright/test'
import {newQuestion,type QuizQuestion} from '../../shared/quizzes'
import {SETUP_TOKEN} from './fixture'

/** A saved quiz of `count` playable single-answer questions; its id. */
async function quizWith(page:Page,title:string,count:number):Promise<string>{
 expect((await page.request.post('/api/admin/signin/token',{data:{token:SETUP_TOKEN}})).ok()).toBe(true)
 const made=await page.request.post('/api/admin/quizzes',{data:{title}})
 expect(made.ok()).toBe(true)
 const quiz=(await made.json()) as {id:string;revision:number;title:string;description:string;courseId:string|null;settings:unknown}
 const questions:QuizQuestion[]=Array.from({length:count},(_,index)=>{
  const question=newQuestion('single')
  question.prompt=`Question number ${index+1}, long enough to wrap onto a second line of the list`
  question.options=question.options.map((option,at)=>({...option,text:`Answer ${at+1}`}))
  return question
 })
 const saved=await page.request.put(`/api/admin/quizzes/${quiz.id}`,{data:{revision:quiz.revision,title:quiz.title,description:quiz.description,courseId:quiz.courseId,settings:quiz.settings,questions}})
 expect(saved.ok()).toBe(true)
 return quiz.id
}

// 0.32.1: a quiz longer than the screen spilled its question list out of the
// left column, and the add button under the list was drawn over a row.
test('a long quiz keeps its question list above the add button',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:900})
 const id=await quizWith(page,'Long list',40)
 await page.goto(`/admin/quizzes/${id}`)
 const list=page.getByRole('list',{name:'Questions',exact:true})
 await expect(list.getByRole('listitem')).toHaveCount(40)
 const add=page.getByRole('button',{name:'Question',exact:true})
 await expect(add).toBeVisible()

 // The list ends above the add button, whatever is scrolled into it.
 const listBox=(await list.boundingBox())!
 const addBox=(await add.boundingBox())!
 expect(listBox.y+listBox.height).toBeLessThanOrEqual(addBox.y)
 // The add button stays on the first screen, and the last question is reached by scrolling the list.
 expect(addBox.y+addBox.height).toBeLessThanOrEqual(900)
 const last=list.getByRole('listitem').last()
 await last.scrollIntoViewIfNeeded()
 const lastBox=(await last.boundingBox())!
 expect(lastBox.y+lastBox.height).toBeLessThanOrEqual(addBox.y+1)
 await page.screenshot({path:testInfo.outputPath('quiz-editor-long-list.png')})
})

test('a click on the lobby QR code copies the link with the PIN',async({page,context},testInfo)=>{
 await context.grantPermissions(['clipboard-read','clipboard-write'])
 await page.setViewportSize({width:1440,height:900})
 const id=await quizWith(page,'Lobby link',2)
 const run=await page.request.post(`/api/admin/quizzes/${id}/runs`)
 expect(run.ok()).toBe(true)
 const {runId,pin}=(await run.json()) as {runId:string;pin:string}
 await page.goto(`/q/host/${encodeURIComponent(runId)}`)

 const code=page.getByRole('button',{name:/^Copy the link to the game: /})
 await expect(code).toBeVisible()
 await code.click()
 await expect(page.getByRole('status').filter({hasText:'link copied'})).toBeVisible()
 const copied=await page.evaluate(()=>navigator.clipboard.readText())
 expect(copied).toMatch(new RegExp(`^https?://[^/]+/q/${pin}$`))
 // The copy is the very address the code carries, and the button gave the focus back to the stage.
 await expect(code).toHaveAccessibleName(`Copy the link to the game: ${copied}`)
 await expect(code).not.toBeFocused()
 await page.screenshot({path:testInfo.outputPath('quiz-lobby-copied.png')})

 // The player's page opened by that link goes straight to the name, no PIN to type. Only
 // the path is followed: a repository .env outranks the fixture's PUBLIC_URL (config.ts),
 // and on a developer's machine the host in the link can be a live instance.
 await page.goto(new URL(copied).pathname)
 await expect(page.getByText('The PIN came with the link — nothing to type',{exact:true})).toBeVisible()
 await expect(page.getByLabel('Your name')).toBeVisible()
 await page.screenshot({path:testInfo.outputPath('quiz-player-from-link.png')})
})
