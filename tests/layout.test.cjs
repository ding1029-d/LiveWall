const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ui = fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8')
const code = ui.slice(ui.indexOf('function packFlow('),ui.indexOf('function measuredSizes('))
const pack = vm.runInNewContext(code + '\npackFlow')
function layout(sizes, width=1400) {
  const tiles = sizes.map(([w,h])=>({w,h}))
  const height = pack(tiles,width,8)
  for (const [i,t] of tiles.entries()) {
    assert.deepEqual([t.w,t.h],sizes[i])
    assert.ok(t.x>=0 && t.y>=0 && t.x+t.w<=width && t.y+t.h<=height)
    for (const b of tiles.slice(0,i)) {
      assert.ok(t.x+t.w<=b.x || b.x+b.w<=t.x || t.y+t.h<=b.y || b.y+b.h<=t.y)
    }
  }
  return tiles.map(t=>[t.x,t.y])
}
test('an exact fit uses a single vertical stack',()=>{
  assert.deepEqual(layout([[270,600],[550,200],[210,175],[240,225]]),
    [[0,0],[278,0],[278,200],[278,375]])
})
test('one extra pixel starts a top-aligned column or a new row',()=>{
  const sizes=[[270,600],[550,200],[210,175],[240,226]]
  assert.deepEqual(layout(sizes)[3],[836,0])
  assert.deepEqual(layout(sizes,900)[3],[0,608])
})
test('1 to 16 windows retain their sizes without overlapping',()=>{
  for(let n=1;n<=16;n++) for(const width of [540,960,1440,1920]){
    layout(Array.from({length:n},(_,i)=>[194+(i*137)%340,119+(i*73)%580]),width)
  }
})
