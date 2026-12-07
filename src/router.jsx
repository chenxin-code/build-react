import { Navigate } from 'react-router-dom'
import DemoIndex from './page/demo/index'
import BaiduMapSearchLocate from './page/demo/BaiduMapSearchLocate'
import Water from './page/demo/Water'
import BatchCreatePlan from './page/demo/BatchCreatePlan'
import Earth3D from './page/demo/Earth3D'
import GroupOrder from './page/demo/GroupOrder'
import TestApi from './page/demo/TestApi'
import FatherSonComponent from './page/demo/FatherSonComponent'
import BrotherComponent from './page/demo/BrotherComponent'
import Maze from './page/demo/Maze'
import Maze1 from './page/demo/Maze/Maze1'
import Maze2 from './page/demo/Maze/Maze2'
import CfSamsara from './page/demo/CfSamsara'
import NotFound from './page/NotFound'

const routes = [
  {
    path: '/',
    element: <Navigate to="/demo" replace />,
  },
  {
    path: '/404',
    element: <NotFound />,
  },
  {
    path: '/demo',
    element: <DemoIndex />,
    children: [
      {
        path: 'baiduMap-search-locate',
        element: <BaiduMapSearchLocate />,
      },
      {
        path: 'water',
        element: <Water />,
      },
      {
        path: 'batch-create-plan',
        element: <BatchCreatePlan />,
      },
      {
        path: '3d-earth',
        element: <Earth3D />,
      },
      {
        path: 'group-order',
        element: <GroupOrder />,
      },
      {
        path: 'test-api',
        element: <TestApi />,
      },
      {
        path: 'father-son-component',
        element: <FatherSonComponent />,
      },
      {
        path: 'brother-component',
        element: <BrotherComponent />,
      },
      {
        path: 'maze',
        element: <Maze />,
        // build-vue2 那边没配默认子路由，点「迷宫」会先进空白页，这里补上
        children: [
          {
            index: true,
            element: <Navigate to="1" replace />,
          },
          {
            path: '1',
            element: <Maze1 />,
          },
          {
            path: '2',
            element: <Maze2 />,
          },
        ],
      },
      {
        path: 'cf-samsara',
        element: <CfSamsara />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/404" replace />,
  },
]

export default routes
