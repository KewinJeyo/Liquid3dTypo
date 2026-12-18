import { useCallback, useEffect, useState } from 'react'
import { HeroLanding } from './components/HeroLanding'
import { StudioPage } from './components/StudioPage'

function getPageFromLocation() {
  return window.location.pathname === '/studio' ? 'studio' : 'home'
}

function App() {
  const [currentPage, setCurrentPage] = useState(getPageFromLocation)

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPage(getPageFromLocation())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigateTo = useCallback((page) => {
    const nextPath = page === 'studio' ? '/studio' : '/'
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath)
    }
    setCurrentPage(page)
  }, [])

  if (currentPage === 'studio') {
    return <StudioPage onBackHome={() => navigateTo('home')} />
  }

  return <HeroLanding onOpenStudio={() => navigateTo('studio')} />
}

export default App
