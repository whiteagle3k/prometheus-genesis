import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const read=path=>JSON.parse(readFileSync(path,'utf8'))
const unique=(path,value)=>writeFileSync(path,JSON.stringify(value)+'\n',{flag:'wx'})
export function infer(root,day,questions,live){
  const filename=join(root,'queries','day'+day)
  if(existsSync(filename+'.json')) assert.deepEqual(read(filename+'.json'),questions)
  else unique(filename+'.json',questions)
  const answers=[]
  for(let i=0;i<questions.length;i+=1000){
    const part=questions.slice(i,i+1000)
    const receipt=filename+'-'+i+'.receipt'
    if(!existsSync(receipt)){
      assert.ok(live && process.env.EVOSIM_GEMINI_KEY,'Live inference off')
      execFileSync(process.env.EVOSIM_DECISION_PYTHON,['-B','experiments/decision-panel.py',receipt],
        {input:JSON.stringify(part),timeout:120000,stdio:['pipe','inherit','inherit']})
    }
    // A missing second line is an uncertain dispatch. Never repeat it.
    const lines=readFileSync(receipt,'utf8').trim().split('\n')
    assert.equal(lines.length,2,'Uncertain attempt')
    const result=JSON.parse(lines[1])
    assert.equal(result.count,part.length)
    assert.equal(result.model,'gemini-decision-2')
    if(!result.answers){
      console.error('Unavailable panel',day,i,result.status,result.error)
      answers.push(...part.map(()=>null))
    } else {
      assert.equal(result.answers.length,part.length)
      answers.push(...result.answers)
    }
  }
  return answers
}
