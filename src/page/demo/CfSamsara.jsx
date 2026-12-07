import { useState } from 'react'
import { Button, Modal } from 'antd'
import { useTimers } from '../../hooks/useTimers'
import './CfSamsara.css'

/*
 * CF轮回式抽奖：外圈 12 格奖池 + 中央 2×2 抽奖区。
 * 规则照抄那类活动的四条硬约束：抽中即从池子里摘掉（不重复）、总次数封顶、
 * 两个王者格各有一组候选且开抽前必须选完、每一抽的钥匙消耗按斐波那契递增（越往后越贵，逼出购买环节）。
 * 奖品名、概率都是编的，配图直接热链 CF 官网道具图。
 *
 * vue3 用 reactive 就地改格子；React 里 cells 是不可变状态，抽中/自选都走 setCells 换新数组，
 * 但每次只换一个元素，其余元素引用不动。
 */

const TOTAL = 12
// 端游「王者的轮回」12 抽的真实消耗档位：后一抽等于前两抽之和，全清共 608 把
const COST_LADDER = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233]
const START_KEYS = 0

// 两个自选格各自一组候选，互不重叠；下标和 RING 末尾两格一一对应。
// 权重挂在组上而不是候选上：这一格的中奖概率是定死的，选择哪个只换名字和图。
const TOP_GROUPS = [
  {
    name: '王者武器',
    weight: 2,
    options: [
      { id: 'C0748', name: '王者之心', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C0748.png' },
      { id: 'C1446', name: '王者之翼', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C1446.png' },
      { id: 'C0886', name: '王者之魄', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C0886.png' },
      { id: 'C5291', name: '王者之势', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C5291.png' },
      { id: 'C1050', name: '王者之怒', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C1050.png' },
      { id: 'C9976', name: '王者之决', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C9976.png' },
    ],
  },
  {
    name: '传说武器',
    weight: 1,
    options: [
      { id: 'C6481', name: '传说灵眸', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C6481.png' },
      { id: 'W9024', name: '传说圣耀', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/W9024.png' },
      { id: 'C8506', name: '传说圣灵', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C8506.png' },
      { id: 'C6480', name: '传说幽瞳', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C6480.png' },
      { id: 'W9026', name: '传说炽阳', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/W9026.png' },
      { id: 'C9289', name: '传说暗裔', img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C9289.png' },
    ],
  },
]

// weight 是该档位的相对权重，抽时按剩余奖品重新归一。
// 条数必须等于 RING.length - 2（顶级格另算），少一条 buildCells 就会读到 undefined
const PRIZE_SEED = [
  { id: 'polc19', name: '属性变更券×5', weight: 300, img: 'https://game.gtimg.cn/images/actdaoju/cp/a20261113sylyqmcf/polc19.png' },
  { id: 'polc16', name: '交易专用钥匙×5', weight: 300, img: 'https://game.gtimg.cn/images/actdaoju/cp/a20261113sylyqmcf/polc16.png' },
  { id: 'C0939', name: '毛瑟-天秤座', weight: 30, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C0939.png' },
  { id: 'C0881', name: 'M240B-苍雷', weight: 30, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C0881.png' },
  { id: 'C1188', name: '沙鹰-天神', weight: 10, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C1188.png' },
  { id: 'C0548', name: '屠龙', weight: 8, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C0548.png' },
  { id: 'C1283', name: 'AN94-超新星', weight: 6, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C1283.png' },
  { id: 'C2093', name: 'AWM-裁决', weight: 4, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C2093.png' },
  { id: 'C9482', name: 'Scar Light-白虎', weight: 2, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C9482.png' },
  { id: 'C3351', name: 'M200-幻神', weight: 1.5, img: 'https://mcdn.gtimg.com/bbcdn/cf/serial/C3351.png' },
]

// 12 个格子按顺时针编号，中央 2×2 留给抽奖区，所以环序不能按行优先排
const RING = [
  [0, 0], [0, 1], [0, 2], [0, 3],
  [1, 3], [2, 3], [3, 3],
  [3, 2], [3, 1], [3, 0],
  [2, 0], [1, 0],
]

const buildCells = () => {
  const list = []
  for (let i = 0; i < RING.length; i++) {
    const [r, c] = RING[i]
    // 最后两格是自选格：概率一开始就定死，只是还没决定放哪个奖品
    if (i >= RING.length - 2) {
      const group = TOP_GROUPS[i - (RING.length - 2)]
      list.push({
        id: 'top-slot-' + i, row: r, col: c,
        name: group.name, groupName: group.name,
        weight: group.weight, img: null,
        selectable: true, pickId: null, options: group.options,
        drawn: false,
      })
    } else {
      const seed = PRIZE_SEED[i]
      list.push({
        id: seed.id, row: r, col: c,
        name: seed.name, weight: seed.weight, img: seed.img,
        selectable: false, pickId: null, drawn: false,
      })
    }
  }
  return list
}

// 消耗表：第 n 抽、本抽消耗、累计消耗
const buildCostRows = () => {
  let acc = 0
  return COST_LADDER.map((c, i) => { acc += c; return { draw: i + 1, cost: c, total: acc } })
}

/*
 * 提示统一走 Modal.info，返回 Promise；链式提示靠它等到上一个弹框关掉再弹，
 * 否则两个静态弹框会同时挂在 body 上互相叠着。
 */
const tip = (msg, title) =>
  new Promise((resolve) => {
    Modal.info({
      title,
      content: msg,
      okText: '确定',
      afterClose: resolve,
    })
  })

function CfSamsara() {
  const [cells, setCells] = useState(buildCells)
  const [keys, setKeys] = useState(START_KEYS)
  // 只统计购买花掉的 QB，抽奖本身扣的是钥匙不再计一次
  const [spentQB, setSpentQB] = useState(0)
  const [busy, setBusy] = useState(false)
  const [sweepIndex, setSweepIndex] = useState(-1)
  const [lastWonId, setLastWonId] = useState('')
  // 按 URL 记挂掉的图：格子和选奖品弹框共用同一批地址，一处失败两处都不占位
  const [badPics, setBadPics] = useState(() => new Set())
  const [infoVisible, setInfoVisible] = useState(false)
  const [infoMode, setInfoMode] = useState('cost')
  const [pickVisible, setPickVisible] = useState(false)
  const [pickCellId, setPickCellId] = useState(null)

  const { later } = useTimers()

  const remainCount = cells.filter((c) => !c.drawn).length
  const finished = remainCount === 0
  // 已抽出的个数就是本抽的下标，消耗直接由 cells 派生，刷新重开时会自动回到第一档
  const drawCount = TOTAL - remainCount
  const costNow = COST_LADDER[drawCount]
  const pickedAll = cells.every((c) => !c.selectable || !!c.pickId)
  // 钥匙不足不算「不能点」，只算「点了要提示」，所以不进这里的禁用条件
  const readyToDraw = pickedAll && !busy && !finished

  // 用 id 派生当前自选格，而不是把对象存进 state：选完奖品后对象会被换成新的
  const pickCell = cells.find((c) => c.id === pickCellId) || null

  const oddsText = (cell) => {
    const pool = cells.filter((c) => !c.drawn)
    const total = pool.reduce((sum, c) => sum + c.weight, 0)
    if (!total || cell.drawn) return '0%'
    const self = pool.find((c) => c.id === cell.id)
    return self ? ((self.weight / total) * 100).toFixed(1) + '%' : '0%'
  }

  const pickWinner = () => {
    const pool = cells.filter((c) => !c.drawn)
    const total = pool.reduce((sum, c) => sum + c.weight, 0)
    let roll = Math.random() * total
    for (const cell of pool) {
      roll -= cell.weight
      if (roll <= 0) return cell
    }
    return pool[pool.length - 1]
  }

  /**
   * 顶级格选奖品：把选中项的字段写回格子本身，概率不动（权重是格的，不是奖品的）。
   * 这样概率、停格动画、中奖提示都只读 cells 一份数据，不用再做一层视图拷贝。
   */
  const applyPick = (cellId, optId) => {
    setCells((prev) =>
      prev.map((c) => {
        if (c.id !== cellId) return c
        const opt = c.options.find((o) => o.id === optId)
        if (!opt) return c
        return { ...c, pickId: opt.id, name: opt.name, img: opt.img }
      }),
    )
  }

  const openPick = (cell) => {
    setPickCellId(cell.id)
    setPickVisible(true)
  }

  const choose = (opt) => {
    applyPick(pickCellId, opt.id)
    setPickVisible(false)
  }

  /**
   * 跑马灯：从上一次停下的格子接着转，随机连转 1～4 圈落到目标格，
   * 前面匀速，最后随机 5～8 步逐级拉开间隔做「减速停格」。
   * 最后一次 tick 落在 step === steps 上，所以 steps 直接取「圈数 × 整圈 + 起点的环距」，
   * 多算一格灯就会停在中奖格的下一格。
   */
  const sweepTo = (targetIndex, done) => {
    const laps = 1 + Math.floor(Math.random() * 4)
    const from = sweepIndex < 0 ? 0 : sweepIndex
    const dist = (targetIndex - from + RING.length) % RING.length
    const steps = RING.length * laps + dist
    // 刹车距离也随机，但兜一道：圈少时别把整趟都变成减速
    const brake = Math.min(5 + Math.floor(Math.random() * 4), steps - 3)
    let step = 0
    const tick = () => {
      setSweepIndex((from + step) % RING.length)
      step++
      if (step > steps) {
        done()
        return
      }
      const left = steps - step
      later(tick, left > brake ? 50 : 50 + (brake - left) * 45)
    }
    tick()
  }

  const draw = () => {
    if (!readyToDraw) return
    if (keys < costNow) {
      tip(`钥匙不足，本抽需要 ${costNow} 把，还差 ${costNow - keys} 把`, '钥匙不足')
      return
    }
    setBusy(true)
    // 上一轮的中奖高亮一开抽就收掉：留着的话转圈期间它会一直是金色，看不出已经出池
    setLastWonId('')
    setKeys((k) => k - costNow)
    const winner = pickWinner()
    sweepTo(cells.indexOf(winner), () => {
      // 转圈期间 busy 挡着，cells 不会变，所以这一份快照既用于落子也用于判断是否抽完
      const nextCells = cells.map((c) => (c.id === winner.id ? { ...c, drawn: true } : c))
      setCells(nextCells)
      setLastWonId(winner.id)
      // 停格后半秒再弹框，busy 这段时间不落下来，免得连点把中奖框盖掉
      later(() => {
        setBusy(false)
        // 收尾提示等中奖框关掉再弹
        tip(`抽中「${winner.name}」`, '恭喜中奖').then(() => {
          if (nextCells.every((c) => c.drawn)) {
            tip(`本轮 ${TOTAL} 个奖品已全部抽完，刷新页面重开一轮`, '本轮已抽完')
          }
        })
      }, 500)
    })
  }

  /** QB 买钥匙：10 QB 一把，100 QB 十一把（多送一把） */
  const buyKeys = (qb, count) => {
    setKeys((k) => k + count)
    setSpentQB((s) => s + qb)
    tip(`花费 ${qb} QB 购买 ${count} 把钥匙`, '购买成功')
  }

  /* 两个说明弹窗共用一个 Modal，靠 infoMode 切换内容 */
  const openInfo = (mode) => {
    setInfoMode(mode)
    setInfoVisible(true)
  }

  const oddsRows = cells.map((c) => ({
    id: c.id, name: c.name,
    weight: c.weight, drawn: c.drawn, odds: oddsText(c),
  }))

  return (
    <div className="cf-samsara">
      <div className="hud">
        <Button className="cf-samsara-buy" onClick={() => buyKeys(10, 1)}>花费 10 QB 购买 1 把钥匙</Button>
        <Button className="cf-samsara-buy" onClick={() => buyKeys(100, 11)}>花费 100 QB 购买 11 把钥匙</Button>
        <div className="info-bar">
          <Button size="small" className="cf-samsara-info-btn" onClick={() => openInfo('cost')}>每抽钥匙消耗</Button>
          <Button size="small" className="cf-samsara-info-btn" onClick={() => openInfo('odds')}>当前中奖概率</Button>
        </div>
      </div>

      <div className="stage">
        <div className="grid">
          {cells.map((cell, i) => (
            <div
              key={cell.id}
              className={[
                'cell',
                sweepIndex === i ? 'is-active' : '',
                cell.drawn && lastWonId === cell.id ? 'is-win' : '',
                cell.drawn && lastWonId !== cell.id ? 'is-drawn' : '',
              ].filter(Boolean).join(' ')}
              style={{ gridRow: String(cell.row + 1), gridColumn: String(cell.col + 1) }}
            >
              <div className="cell-inner">
                {/* 图挂了（404／断网）就整块不占位，只留名字和概率 */}
                {cell.img && !badPics.has(cell.img) && (
                  <img
                    className="pic"
                    src={cell.img}
                    alt={cell.name}
                    loading="lazy"
                    onError={() => setBadPics((prev) => new Set(prev).add(cell.img))}
                  />
                )}
                <div className="name">{cell.name}</div>
                <div className="meta">
                  {/* 出池后概率恒为 0，这一行直接换成角标，省得绝对定位压住别的内容 */}
                  {cell.drawn ? <span className="stamp">已抽中</span> : <span className="odds">{oddsText(cell)}</span>}
                  {/* 顶级格开抽前必须从弹框里选一个，抽中后锁死；和概率同行排，避免盖住概率 */}
                  {cell.selectable && !cell.drawn && (
                    <button className="picker" disabled={busy} onClick={() => openPick(cell)}>
                      {cell.pickId ? '更换' : '选择'}
                    </button>
                  )}
                </div>
              </div>
              {cell.drawn && lastWonId === cell.id && <div className="burst" />}
            </div>
          ))}

          <div className="core">
            {/* 抽完之后按钮本身已经写明状态，这行就不再占位重复一遍 */}
            {!finished && (
              <div className="cost">
                第 <span className="cost-num">{drawCount + 1}</span> 抽，消耗钥匙 <span className="cost-num">{costNow}</span> 把
              </div>
            )}
            <button className="draw-btn" disabled={!readyToDraw} onClick={draw}>
              {busy ? '抽奖中…' : finished ? '本轮已抽完' : pickedAll ? '点击抽奖' : '请先自选武器'}
            </button>
            <div className="keys">
              <span className="keys-label">剩余钥匙</span>
              <span className="keys-num">{keys}</span>
              <span className="keys-unit">把</span>
            </div>
            <div className="spent">
              <span className="spent-label">已花费</span>
              <span className="spent-num">{spentQB}</span>
              <span className="spent-unit">QB</span>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={infoVisible}
        title={infoMode === 'cost' ? '每抽钥匙消耗' : '当前中奖概率'}
        width={420}
        style={{ maxWidth: '92vw' }}
        rootClassName="cf-samsara-modal"
        onOk={() => setInfoVisible(false)}
        onCancel={() => setInfoVisible(false)}
      >
        {infoMode === 'cost' ? (
          <>
            <p className="info-note">钥匙消耗按斐波那契递增,后一抽等于前两抽之和。</p>
            <table className="info-table">
              <thead>
                <tr><th>抽数</th><th className="num">本抽消耗</th><th className="num">累计</th></tr>
              </thead>
              <tbody>
                {buildCostRows().map((r) => (
                  <tr key={r.draw}>
                    <td>第 {r.draw} 抽</td>
                    <td className="num">{r.cost} 把</td>
                    <td className="num">{r.total} 把</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <>
            <p className="info-note">概率按当前剩余奖池实时归一,抽中即出池。</p>
            <table className="info-table">
              <thead>
                <tr><th>奖品</th><th className="num">权重</th><th className="num">本抽概率</th></tr>
              </thead>
              <tbody>
                {oddsRows.map((r) => (
                  <tr key={r.id} className={r.drawn ? 'is-drawn' : undefined}>
                    <td>{r.name}</td>
                    <td className="num">{r.weight}</td>
                    <td className="num">{r.odds}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Modal>

      <Modal
        open={pickVisible}
        title={pickCell?.groupName}
        width={420}
        style={{ maxWidth: '92vw' }}
        rootClassName="cf-samsara-modal"
        onOk={() => setPickVisible(false)}
        onCancel={() => setPickVisible(false)}
      >
        <p className="info-note">这一格的中奖概率固定为 {pickCell ? oddsText(pickCell) : ''},选择哪个奖品都不改概率。</p>
        <div className="pick-list">
          {pickCell?.options.map((opt) => (
            <button
              key={opt.id}
              className={'pick-item' + (opt.id === pickCell?.pickId ? ' is-current' : '')}
              onClick={() => choose(opt)}
            >
              {!badPics.has(opt.img) && (
                <img
                  className="pic"
                  src={opt.img}
                  alt={opt.name}
                  onError={() => setBadPics((prev) => new Set(prev).add(opt.img))}
                />
              )}
              <span className="pick-name">{opt.name}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

export default CfSamsara
