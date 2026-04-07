import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { JitsiMeeting } from '@jitsi/react-sdk'
import { X, Video, Users, Calendar } from 'lucide-react'

export function VideoCall({ session, userName, onClose }) {
  if (!session) return null

  const roomName = useMemo(() => `stepup-session-${String(session.id).replace(/[^a-zA-Z0-9_-]/g, '-')}`, [session.id])
  const [retryCount, setRetryCount] = useState(0)
  const [retryNotice, setRetryNotice] = useState('')

  const apiRef = useRef(null)
  const joinedRef = useRef(false)
  const manualLeaveRef = useRef(false)
  const retryTimerRef = useRef(null)
  const handledFailureRef = useRef(false)

  const clearRetryTimer = () => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }

  useEffect(() => () => clearRetryTimer(), [])

  const forceRetry = useCallback(() => {
    if (handledFailureRef.current || manualLeaveRef.current) return

    if (retryCount >= 2) {
      setRetryNotice('Unable to connect after multiple attempts. Please try again.')
      return
    }

    handledFailureRef.current = true
    setRetryNotice('Connection interrupted. Reconnecting...')
    clearRetryTimer()
    retryTimerRef.current = setTimeout(() => {
      joinedRef.current = false
      handledFailureRef.current = false
      setRetryCount((prev) => prev + 1)
    }, 1200)
  }, [retryCount])

  const handleLeaveMeeting = useCallback(() => {
    manualLeaveRef.current = true
    clearRetryTimer()
    try {
      apiRef.current?.executeCommand?.('hangup')
    } catch {
      // No-op: unmount will still dispose the iframe.
    }
    onClose()
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-gray-900/95 to-transparent backdrop-blur-sm p-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Video className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg">{session.title}</h3>
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(session.date).toLocaleDateString()} at {session.time}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {session.duration} min
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLeaveMeeting}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
            Leave Meeting
          </button>
        </div>
      </div>

      <div className="w-full h-full">
        <JitsiMeeting
          key={`${roomName}-${retryCount}`}
          domain="meet.jit.si"
          roomName={roomName}
          configOverwrite={{
            startWithAudioMuted: false,
            startWithVideoMuted: false,
            disableModeratorIndicator: false,
            enableWelcomePage: false,
            prejoinPageEnabled: false,
            prejoinConfig: {
              enabled: false,
            },
            disableInviteFunctions: true,
            hideConferenceSubject: false,
            subject: session.title,
          }}
          interfaceConfigOverwrite={{
            DISABLE_JOIN_LEAVE_NOTIFICATIONS: false,
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            TOOLBAR_BUTTONS: [
              'microphone',
              'camera',
              'desktop',
              'fullscreen',
              'hangup',
              'chat',
              'raisehand',
              'settings',
              'tileview',
              'videoquality',
            ],
          }}
          userInfo={{
            displayName: userName,
            email: '',
          }}
          onApiReady={(externalApi) => {
            apiRef.current = externalApi
            console.log('Jitsi ready:', roomName)

            externalApi.addListener?.('videoConferenceJoined', () => {
              joinedRef.current = true
              handledFailureRef.current = false
              setRetryNotice('')
              clearRetryTimer()
            })

            externalApi.addListener?.('videoConferenceLeft', () => {
              if (!manualLeaveRef.current) {
                forceRetry()
              }
            })

            externalApi.addListener?.('errorOccurred', (event) => {
              const errorName = String(event?.name || '')
              const errorType = String(event?.type || '')
              if (errorName.includes('conference.connectionError') || errorType.includes('CONNECTION')) {
                forceRetry()
              }
            })
          }}
          onReadyToClose={() => {
            if (manualLeaveRef.current) {
              onClose()
              return
            }
            if (!joinedRef.current) {
              forceRetry()
            }
          }}
          getIFrameRef={(iframeRef) => {
            if (iframeRef) {
              iframeRef.style.height = '100%'
              iframeRef.style.width = '100%'
            }
          }}
        />
        {retryNotice && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-yellow-600/90 text-white text-sm px-4 py-2 rounded-lg shadow-lg">
            {retryNotice}
          </div>
        )}
      </div>
    </div>
  )
}
