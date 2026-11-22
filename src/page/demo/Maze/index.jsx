import { Button, Space } from 'antd'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import './Maze.css'

const mazeIndex = [
  { title: '深度优先、递归求解', path: '1' },
  { title: '非递归、栈、深度优先', path: '2' },
]

function Maze() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="maze-page">
      <div className="maze-button-group">
        <Space.Compact>
          {mazeIndex.map((item) => {
            const isActive = location.pathname === `/demo/maze/${item.path}`
            return (
              <Button
                key={item.path}
                type={isActive ? 'primary' : 'default'}
                disabled={isActive}
                size="small"
                onClick={() => navigate(`/demo/maze/${item.path}`)}
              >
                {item.title}
              </Button>
            )
          })}
        </Space.Compact>
      </div>

      {/* 29 格 × 30px 有 870px 宽，窄屏时让地图自己横向滚动，别把整页撑坏 */}
      <div className="maze-map-scroll">
        <Outlet />
      </div>
    </div>
  )
}

export default Maze
