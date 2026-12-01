import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './app/Layout'
import { ModalLayout } from './app/ModalLayout'
import { HomeScreen } from './screens/HomeScreen'
import { PeopleScreen } from './screens/PeopleScreen'
import { GroupsScreen } from './screens/GroupsScreen'
import { PersonScreen } from './screens/PersonScreen'
import { PersonEditScreen } from './screens/PersonEditScreen'
import { HouseholdScreen } from './screens/HouseholdScreen'
import { CircleScreen } from './screens/CircleScreen'
import { CaptureScreen } from './screens/CaptureScreen'
import { RelationshipEditScreen } from './screens/RelationshipEditScreen'
import { GroupEditScreen } from './screens/GroupEditScreen'
import { VisitsScreen } from './screens/VisitsScreen'
import { VisitPrepScreen } from './screens/VisitPrepScreen'
import { VisitEditScreen } from './screens/VisitEditScreen'
import { PracticeScreen } from './screens/PracticeScreen'
import { TreeScreen } from './screens/TreeScreen'
import { GraphScreen } from './screens/GraphScreen'
import { SettingsScreen } from './screens/SettingsScreen'

export function App() {
  return (
    <Routes>
      {/* Tabbed screens (bottom nav visible). */}
      <Route element={<Layout />}>
        <Route index element={<HomeScreen />} />
        <Route path="people" element={<PeopleScreen />} />
        <Route path="groups" element={<GroupsScreen />} />
        <Route path="p/:id" element={<PersonScreen />} />
        <Route path="household/:id" element={<HouseholdScreen />} />
        <Route path="circle/:id" element={<CircleScreen />} />
        <Route path="visits" element={<VisitsScreen />} />
        <Route path="visit/:id" element={<VisitPrepScreen />} />
      </Route>

      {/* Full-screen flows (no bottom nav). */}
      <Route element={<ModalLayout />}>
        <Route path="add" element={<PersonEditScreen />} />
        <Route path="p/:id/edit" element={<PersonEditScreen />} />
        <Route path="p/:id/relationships" element={<RelationshipEditScreen />} />
        <Route path="capture" element={<CaptureScreen />} />
        <Route path="practice" element={<PracticeScreen />} />
        <Route path="tree/:id" element={<TreeScreen />} />
        <Route path="graph" element={<GraphScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="visit/new" element={<VisitEditScreen />} />
        <Route path="visit/:id/edit" element={<VisitEditScreen />} />
        <Route path="household/new" element={<GroupEditScreen kind="household" />} />
        <Route path="household/:id/edit" element={<GroupEditScreen kind="household" />} />
        <Route path="circle/new" element={<GroupEditScreen kind="circle" />} />
        <Route path="circle/:id/edit" element={<GroupEditScreen kind="circle" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
