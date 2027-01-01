import {useCallback, useState} from 'react'
import SetupForm from './components/SetupForm'
import ChatWindow from './components/ChatWindow'
import FeedbackForm from './components/FeedbackForm'

/**
 * Top-level state machine:
 *   null session  →  SetupForm  (collect pet info + opening question)
 *   active session →  ChatWindow (chat with the vet bot)
 *
 * The feedback form is a modal either screen can open. It isn't tied to a session.
 */
export default function App() {
    const [session, setSession] = useState(null)
    const [feedbackOpen, setFeedbackOpen] = useState(false)
    const openFeedback = useCallback(() => setFeedbackOpen(true), [])
    const closeFeedback = useCallback(() => setFeedbackOpen(false), [])

    return (
        <>
            {session ? (
                <ChatWindow session={session} onNewChat={() => setSession(null)} onFeedback={openFeedback} />
            ) : (
                <SetupForm onStart={setSession} onFeedback={openFeedback} />
            )}
            {feedbackOpen && <FeedbackForm userId={session?.userId} onClose={closeFeedback} />}
        </>
    )
}
