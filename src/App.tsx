import { Suspense, lazy, type ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Page } from './components/Page'
import { NowScreen } from './screens/NowScreen'

function lazyScreen<K extends string, P = Record<string, never>>(
  load: () => Promise<Record<K, ComponentType<P>>>,
  name: K,
) {
  return lazy(() => load().then((m) => ({ default: m[name] })))
}

const EveryoneScreen = lazyScreen(() => import('./screens/EveryoneScreen'), 'EveryoneScreen')
const PersonScreen = lazyScreen(() => import('./screens/PersonScreen'), 'PersonScreen')
const PersonEditScreen = lazyScreen(() => import('./screens/PersonEditScreen'), 'PersonEditScreen')
const RelationshipEditScreen = lazyScreen(
  () => import('./screens/RelationshipEditScreen'),
  'RelationshipEditScreen',
)
const GroupEditScreen = lazyScreen(() => import('./screens/GroupEditScreen'), 'GroupEditScreen')
const NewsScreen = lazyScreen(() => import('./screens/NewsScreen'), 'NewsScreen')
const VisitsScreen = lazyScreen(() => import('./screens/VisitsScreen'), 'VisitsScreen')
const VisitScreen = lazyScreen(() => import('./screens/VisitScreen'), 'VisitScreen')
const VisitEditScreen = lazyScreen(() => import('./screens/VisitEditScreen'), 'VisitEditScreen')
const TreeScreen = lazyScreen(() => import('./screens/TreeScreen'), 'TreeScreen')
const SettingsScreen = lazyScreen(() => import('./screens/SettingsScreen'), 'SettingsScreen')

export function App() {
  return (
    <Suspense fallback={<Page />}>
      <Routes>
        <Route index element={<NowScreen />} />

        <Route path="everyone" element={<EveryoneScreen />} />
        <Route path="add" element={<PersonEditScreen />} />
        <Route path="p/:id" element={<PersonScreen />} />
        <Route path="p/:id/edit" element={<PersonEditScreen />} />
        <Route path="p/:id/relationships" element={<RelationshipEditScreen />} />
        <Route path="tree/:id" element={<TreeScreen />} />
        <Route path="household/new" element={<GroupEditScreen key="h" kind="household" />} />
        <Route path="household/:id/edit" element={<GroupEditScreen key="h" kind="household" />} />
        <Route path="circle/new" element={<GroupEditScreen key="c" kind="circle" />} />
        <Route path="circle/:id/edit" element={<GroupEditScreen key="c" kind="circle" />} />

        <Route path="news" element={<NewsScreen />} />
        <Route path="visits" element={<VisitsScreen />} />
        <Route path="visit/new" element={<VisitEditScreen />} />
        <Route path="visit/:id" element={<VisitScreen />} />
        <Route path="visit/:id/home" element={<VisitScreen step="home" />} />
        <Route path="visit/:id/edit" element={<VisitEditScreen />} />
        <Route path="settings" element={<SettingsScreen />} />

        {/* Addresses from the earlier version, for bookmarks. */}
        <Route path="people" element={<Navigate to="/everyone" replace />} />
        <Route path="groups" element={<Navigate to="/everyone" replace />} />
        <Route path="capture" element={<Navigate to="/news" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
