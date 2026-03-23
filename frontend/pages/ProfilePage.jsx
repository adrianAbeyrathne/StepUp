import { useAuth } from '../context/AuthContext'
import { StudentProfile } from './profiles/StudentProfile'
import { TutorProfile } from './profiles/TutorProfile'
import { AdminProfile } from './profiles/AdminProfile'

/**
 * ProfilePage
 * Routes to role-specific profile pages
 * - Students → StudentProfile
 * - Tutors → TutorProfile
 * - Admins → AdminProfile
 * - Other roles → StudentProfile (default)
 */
export function ProfilePage() {
  const { currentUser } = useAuth()

  // Route to appropriate profile based on user role
  switch (currentUser.role) {
    case 'student':
      return <StudentProfile />
    case 'tutor':
      return <TutorProfile />
    case 'admin':
      return <AdminProfile />
    default:
      // Default to student profile for other roles (e.g., representative)
      return <StudentProfile />
  }
}
