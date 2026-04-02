import React, { useState, useEffect } from 'react'
import { JitsiMeeting } from '@jitsi/react-sdk'
import { X, Video, Users, Calendar } from 'lucide-react'
import { Button } from '../ui/Button'

export function VideoCall({ 
  session, 
  userName, 
  onClose 
}) {
  if (!session) return null

  // Generate unique room name from session ID
  const roomName = `stepup-session-${session.id}`

  return (
    <div className="fixed inset-0 z-50 bg-black">
      
      {/* Top Header Bar */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-gray-900/95 to-transparent backdrop-blur-sm p-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          
          {/* Session Info */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Video className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg">
                {session.title}
              </h3>
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {session.date} at {session.time}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {session.duration} min
                </span>
              </div>
            </div>
          </div>
          
          {/* Leave Button */}
          <Button
            onClick={onClose}
            variant="ghost"
            className="text-white hover:bg-white/10 border border-white/20"
          >
            <X className="h-5 w-5 mr-2" />
            Leave Meeting
          </Button>
        </div>
      </div>

      {/* Jitsi Video Container */}
      <div className="w-full h-full">
        <JitsiMeeting
          domain="meet.jit.si"
          roomName={roomName}
          configOverwrite={{
            startWithAudioMuted: false,
            startWithVideoMuted: false,
            disableModeratorIndicator: false,
            enableWelcomePage: false,
            prejoinPageEnabled: false,
            disableInviteFunctions: true,
            hideConferenceSubject: false,
            subject: session.title
          }}
          interfaceConfigOverwrite={{
            DISABLE_JOIN_LEAVE_NOTIFICATIONS: false,
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            TOOLBAR_BUTTONS: [
              'microphone',
              'camera',
              'closedcaptions',
              'desktop',
              'fullscreen',
              'fodeviceselection',
              'hangup',
              'chat',
              'recording',
              'livestreaming',
              'etherpad',
              'sharedvideo',
              'settings',
              'raisehand',
              'videoquality',
              'filmstrip',
              'feedback',
              'stats',
              'shortcuts',
              'tileview',
              'videobackgroundblur',
              'download',
              'help',
              'mute-everyone'
            ]
          }}
          userInfo={{
            displayName: userName,
            email: ''
          }}
          onApiReady={(externalApi) => {
            console.log('Jitsi video call ready:', roomName)
          }}
          getIFrameRef={(iframeRef) => {
            if (iframeRef) {
              iframeRef.style.height = '100%'
              iframeRef.style.width = '100%'
            }
          }}
        />
      </div>
    </div>
  )
}
