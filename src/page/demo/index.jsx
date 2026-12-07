import { useState, useEffect, useRef, useCallback } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Button, Divider } from 'antd'
import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import { shuffle } from 'lodash'
import './DemoIndex.css'

const demoIndexData = [
  { title: '百度地图搜索/定位', path: 'baiduMap-search-locate' },
  { title: '水滴', path: 'water' },
  { title: '批量创建计划', path: 'batch-create-plan' },
  { title: '3D地球', path: '3d-earth' },
  { title: '分组排序', path: 'group-order' },
  { title: '第三方接口测试', path: 'test-api' },
  { title: '父子组件通信', path: 'father-son-component' },
  { title: '兄弟组件通信', path: 'brother-component' },
  { title: '迷宫', path: 'maze' },
  { title: 'CF轮回抽奖', path: 'cf-samsara' },
]

function DemoIndex() {
  const navigate = useNavigate()
  const location = useLocation()
  const tabRowRef = useRef(null)
  const [demoIndex, setDemoIndex] = useState([])
  const [showArrows, setShowArrows] = useState(false)

  useEffect(() => {
    setDemoIndex(shuffle(demoIndexData))
  }, [])

  // 有子路由的 demo（如迷宫）停在 /demo/maze/1 上，只比全等就永远不会高亮
  const isActivePath = (path) => {
    const base = `/demo/${path}`
    return location.pathname === base || location.pathname.startsWith(`${base}/`)
  }

  // /demo/cf-samsara?showLayman=1 时隐掉标题分隔线和导航条；用 visibility 不用 display，
  // 是为了保留原有占位，页面布局不跟着往上跳
  const isLayman = location.pathname === '/demo/cf-samsara' && new URLSearchParams(location.search).get('showLayman') === '1'
  const hideStyle = { visibility: isLayman ? 'hidden' : '' }

  const checkOverflow = useCallback(() => {
    const tabRow = tabRowRef.current
    if (!tabRow) return
    setShowArrows(tabRow.scrollWidth > tabRow.clientWidth)
  }, [])

  useEffect(() => {
    if (demoIndex.length === 0) return
    checkOverflow()
    window.addEventListener('resize', checkOverflow)
    return () => window.removeEventListener('resize', checkOverflow)
  }, [demoIndex, checkOverflow])

  const scrollLeft = () => {
    const tabRow = tabRowRef.current
    if (!tabRow) return
    const buttons = tabRow.querySelectorAll('.ant-btn')
    const currentScroll = tabRow.scrollLeft
    let targetButton = null
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i]
      if (btn.offsetLeft < currentScroll) {
        targetButton = btn
      } else {
        break
      }
    }
    if (targetButton) {
      tabRow.scrollTo({ left: targetButton.offsetLeft - 20, behavior: 'smooth' })
    } else {
      tabRow.scrollTo({ left: 0, behavior: 'smooth' })
    }
  }

  const scrollRight = () => {
    const tabRow = tabRowRef.current
    if (!tabRow) return
    const buttons = tabRow.querySelectorAll('.ant-btn')
    const currentScroll = tabRow.scrollLeft
    const rightEdge = currentScroll + tabRow.clientWidth
    let scrollAmount = tabRow.scrollWidth
    for (const btn of buttons) {
      if (btn.offsetLeft + btn.offsetWidth > rightEdge) {
        scrollAmount = btn.offsetLeft - 20
        break
      }
    }
    tabRow.scrollTo({
      left: Math.min(scrollAmount, tabRow.scrollWidth - tabRow.clientWidth),
      behavior: 'smooth',
    })
  }

  return (
    <div>
      <Divider style={hideStyle}>DEMO</Divider>
      <div className="tab-container" style={hideStyle}>
        {showArrows && (
          <div className="arrow-left" onClick={scrollLeft}>
            <LeftOutlined />
          </div>
        )}
        <div className="tab-row" ref={tabRowRef}>
          <Button.Group>
            {demoIndex.map((item) => {
              const isActive = isActivePath(item.path)
              return (
                <Button
                  key={item.path}
                  type={isActive ? 'primary' : 'default'}
                  disabled={isActive}
                  size="large"
                  onClick={() => navigate(`/demo/${item.path}`)}
                >
                  {item.title}
                </Button>
              )
            })}
          </Button.Group>
        </div>
        {showArrows && (
          <div className="arrow-right" onClick={scrollRight}>
            <RightOutlined />
          </div>
        )}
      </div>
      <Outlet />
    </div>
  )
}

export default DemoIndex
