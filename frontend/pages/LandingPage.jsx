import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Users,
  ShieldCheck,
  MessageSquare,
  Calendar,
  GraduationCap,
} from 'lucide-react'
import { Button } from '../components/ui/Button'

export function LandingPage() {
  const navigate = useNavigate()

  const features = [
    {
      icon: Users,
      title: 'Peer Learning Sessions',
      desc: 'Connect with peers for collaborative study.',
    },
    {
      icon: BookOpen,
      title: 'Academic Resource Library',
      desc: 'Access verified notes and past papers.',
    },
    {
      icon: Users,
      title: 'Collaborative Classrooms',
      desc: 'Join virtual spaces for module discussions.',
    },
    {
      icon: MessageSquare,
      title: 'Module Forums & Q&A',
      desc: 'Ask questions and get answers from the community.',
    },
    {
      icon: Calendar,
      title: 'Tutor Booking & Payments',
      desc: 'Schedule sessions with verified tutors.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Academic Content',
      desc: 'Quality assured by reps and lecturers.',
    },
  ]

  const stats = [
    {
      label: 'Students',
      value: '2,400+',
    },
    {
      label: 'Resources',
      value: '1,200+',
    },
    {
      label: 'Tutors',
      value: '180+',
    },
    {
      label: 'Classrooms',
      value: '320+',
    },
    {
      label: 'Sessions',
      value: '5,600+',
    },
  ]

  const testimonials = [
    {
      quote:
        'StepUp completely transformed how I study. The resource library is incredible!',
      name: 'Kavya P.',
      role: '1st Year CS, University of Colombo',
    },
    {
      quote:
        'Found my study group through Collaborative Classrooms and aced my finals!',
      name: 'Roshan M.',
      role: '2nd Year Engineering, University of Moratuwa',
    },
    {
      quote:
        'The tutor booking system is seamless. Got help exactly when I needed it.',
      name: 'Amara S.',
      role: '1st Year IT, SLIIT',
    },
  ]

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 font-sans text-gray-900 dark:text-white">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-primary-600" />
            <span className="text-xl font-bold font-display text-gray-900 dark:text-white">
              StepUp
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a
              href="#"
              className="text-sm font-medium hover:text-primary-600 transition-colors"
            >
              Home
            </a>
            <a
              href="#features"
              className="text-sm font-medium hover:text-primary-600 transition-colors"
            >
              Features
            </a>
            <a
              href="#about"
              className="text-sm font-medium hover:text-primary-600 transition-colors"
            >
              About
            </a>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button onClick={() => navigate('/register')}>Sign Up</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.h1
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className="text-5xl md:text-7xl font-extrabold font-display tracking-tight mb-6"
          >
            Elevate Your Journey, <br />
            <span className="text-primary-600">One Step at a Time.</span>
          </motion.h1>
          <motion.p
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.1,
            }}
            className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-10"
          >
            The Collaborative Academic Growth Ecosystem for Sri Lankan
            University Students. Join thousands of peers learning together.
          </motion.p>
          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.2,
            }}
            className="flex justify-center gap-4"
          >
            <Button
              size="lg"
              className="h-14 px-8 text-lg"
              onClick={() => navigate('/register')}
            >
              Get Started
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="h-14 px-8 text-lg"
              onClick={() => navigate('/login')}
            >
              Login
            </Button>
          </motion.div>
        </div>

        {/* Background Elements */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-30 pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary-400/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent-400/20 rounded-full blur-3xl animate-pulse delay-1000" />
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-primary-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 text-center">
            {stats.map((stat, idx) => (
              <motion.div
                key={idx}
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  delay: idx * 0.1,
                }}
              >
                <div className="text-3xl md:text-4xl font-bold font-display mb-1">
                  {stat.value}
                </div>
                <div className="text-primary-100 text-sm font-medium uppercase tracking-wider">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-gray-50 dark:bg-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
              Everything You Need to Excel
            </h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              A comprehensive platform designed to support your academic journey
              from every angle.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  delay: idx * 0.1,
                }}
                whileHover={{
                  y: -5,
                }}
                className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
              >
                <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/20 rounded-xl flex items-center justify-center text-primary-600 mb-6">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold font-display mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
              Get Started in 4 Simple Steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-8 left-0 w-full h-0.5 bg-gray-200 dark:bg-gray-700 -z-10" />
            {[
              {
                title: 'Register & Set Role',
                desc: 'Sign up as a student, tutor, or representative.',
              },
              {
                title: 'Explore Resources',
                desc: 'Access verified notes and join classrooms.',
              },
              {
                title: 'Collaborate',
                desc: 'Book sessions and discuss in forums.',
              },
              {
                title: 'Grow Academically',
                desc: 'Track your progress and elevate your grades.',
              },
            ].map((step, idx) => (
              <motion.div
                key={idx}
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  delay: idx * 0.2,
                }}
                className="bg-white dark:bg-gray-900 pt-4"
              >
                <div className="w-16 h-16 bg-primary-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-6 border-4 border-white dark:border-gray-900">
                  {idx + 1}
                </div>
                <h3 className="text-lg font-bold text-center mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-center text-sm">
                  {step.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="about" className="py-24 bg-gray-50 dark:bg-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
              What Students Are Saying
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t, idx) => (
              <motion.div
                key={idx}
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  delay: idx * 0.1,
                }}
                className="bg-white dark:bg-gray-800 p-8 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-amber-400 text-lg">
                      ★
                    </span>
                  ))}
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-6 italic">
                  "{t.quote}"
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-700 dark:text-primary-300 font-bold text-sm">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">
                      {t.name}
                    </p>
                    <p className="text-xs text-gray-500">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-primary-600 text-white text-center">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-6">
            Ready to Elevate Your Journey?
          </h2>
          <p className="text-xl text-primary-100 mb-10">
            Join thousands of Sri Lankan students already using StepUp.
          </p>
          <Button
            size="lg"
            variant="secondary"
            className="h-14 px-10 text-lg text-primary-700"
            onClick={() => navigate('/register')}
          >
            Join StepUp Today
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-8 w-8 text-white" />
              <span className="text-xl font-bold font-display text-white">
                StepUp
              </span>
            </div>
            <div className="flex gap-8 text-sm">
              <a href="#" className="hover:text-white transition-colors">
                Home
              </a>
              <a
                href="#features"
                className="hover:text-white transition-colors"
              >
                Features
              </a>
              <a href="#about" className="hover:text-white transition-colors">
                About
              </a>
              <button
                onClick={() => navigate('/login')}
                className="hover:text-white transition-colors"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="hover:text-white transition-colors"
              >
                Sign Up
              </button>
            </div>
            <div className="text-sm">
              &copy; 2025 StepUp. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
