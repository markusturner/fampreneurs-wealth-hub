import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { onboardingCompletion } from '@/lib/onboarding-status'

export function useOnboardingStatus() {
  const { user } = useAuth()
  const [completed, setCompleted] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    if (!user) {
      setCompleted(null)
      setLoading(false)
      return
    }

    setCompleted(null)
    setLoading(true)

    const check = async () => {
      const { data, error } = await supabase
        .from('onboarding_responses')
        .select('id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!active) return
      if (error) {
        console.error('Error checking onboarding status:', error)
      }
      setCompleted(onboardingCompletion(data, error))
      setLoading(false)
    }
    check()
    return () => { active = false }
  }, [user?.id])

  return { completed, loading }
}
