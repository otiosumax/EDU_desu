import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { FORBIDDEN_EVENT } from '../api/client'

/**
 * 403 — это не потеря сессии: выходим на объясняющий экран, кеш и cookie остаются.
 */
export function ForbiddenBridge() {
  const navigate = useNavigate()

  useEffect(() => {
    const onForbidden = () => navigate('/denied')
    window.addEventListener(FORBIDDEN_EVENT, onForbidden)
    return () => window.removeEventListener(FORBIDDEN_EVENT, onForbidden)
  }, [navigate])

  return null
}
