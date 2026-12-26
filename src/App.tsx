import { lazy, Suspense, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { CourseHeader } from './components/CourseHeader'
import CourseHome from './pages/CourseHome'
import VisualLibraryPage from './pages/VisualLibraryPage'
import StudyReviewPage from './pages/StudyReviewPage'
import { useStudyProgress } from './hooks/useStudyProgress'
import './course.css'
import './site.css'
import './components/practice.css'

import './components/learning.css'
const AssemblyLab = lazy(() => import('./pages/AssemblyLab'))
const ProgramLab = lazy(() => import('./pages/ProgramLab'))
const FsmStudio = lazy(() => import('./pages/FsmStudio'))
const Workbench = lazy(() => import('./pages/Workbench'))
const TrailPage = lazy(() => import('./pages/TrailPage'))
const ExamPage = lazy(() => import('./pages/ExamPage'))
const PracticePage = lazy(() => import('./pages/PracticePage'))
const GuideChapterPage = lazy(() => import('./pages/GuideChapterPage'))

export default function App() {
  const { progress, toggleSection, visit, reset, temporary, record } =
    useStudyProgress()
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <CourseHeader />
      {temporary && (
        <p className="wrap" role="status">
          浏览器存储不可用，学习记录仅在当前页面有效。
        </p>
      )}
      <Suspense
        fallback={<div className="course-loading">正在打开完整教材…</div>}
      >
        <Routes>
          <Route path="/" element={<CourseHome progress={progress} />} />
          <Route
            path="/chapter/:id"
            element={
              <GuideChapterPage
                completedSections={progress.completedSections}
                onToggleSection={toggleSection}
                onVisit={visit}
                progress={progress}
                record={record}
              />
            }
          />
          <Route
            path="/practice"
            element={<PracticePage progress={progress} record={record} />}
          />
          <Route path="/circuit" element={<Workbench />} />
          <Route path="/assemble" element={<AssemblyLab />} />
          <Route path="/program" element={<ProgramLab />} />
          <Route path="/fsm" element={<FsmStudio />} />
          <Route path="/map" element={<TrailPage progress={progress} />} />
          <Route
            path="/exam/:scope"
            element={<ExamPage progress={progress} record={record} />}
          />
          <Route path="/library" element={<VisualLibraryPage />} />
          <Route
            path="/review"
            element={<StudyReviewPage progress={progress} onReset={reset} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
