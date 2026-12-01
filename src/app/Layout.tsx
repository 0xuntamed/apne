import { motion, useReducedMotion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from '@/components/BottomNav'

/** Shell for the main tabbed screens (keeps the bottom nav visible). */
export function Layout() {
  const { pathname } = useLocation()
  const reduce = useReducedMotion()

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-24">
      <motion.div
        key={pathname}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <Outlet />
      </motion.div>
      <BottomNav />
    </div>
  )
}
