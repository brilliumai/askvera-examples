import {useEffect, useState} from 'react'
import {submitFeedback} from '../api'

/** Must match a ticket category managed in AskVERA; unknown values fall back to "General Feedback" */
const CATEGORIES = ['General Feedback', 'Bug Report', 'Feature Request']
/** Matches the AskVERA API's message limit */
const MAX_MESSAGE = 5000

/**
 * Standalone "Send feedback" form in a modal. It isn't tied to a chat session:
 * AskVERA opens a support ticket and returns its number.
 * Pass `userId` when the user is known so the ticket links to their profile.
 */
export default function FeedbackForm({userId, onClose}) {
    const [form, setForm] = useState({category: CATEGORIES[0], message: '', contactName: '', contactEmail: ''})
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [ticket, setTicket] = useState(null)

    const set = (key) => (e) => setForm((f) => ({...f, [key]: e.target.value}))

    // Close on Escape
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [onClose])

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!form.message.trim() || submitting) return
        setSubmitting(true)
        setError(null)
        try {
            setTicket(
                await submitFeedback({
                    userId,
                    category: form.category,
                    message: form.message.trim(),
                    contactName: form.contactName.trim(),
                    contactEmail: form.contactEmail.trim(),
                }),
            )
        } catch (err) {
            setError(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
                <div className="modal-header">
                    <h2 id="feedback-title">Send feedback</h2>
                    <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
                        ×
                    </button>
                </div>

                {ticket ? (
                    <div className="feedback-done" role="status">
                        <p>Thanks! We've received your feedback.</p>
                        <p className="feedback-ticket">Ticket #{ticket.ticketNumber}</p>
                        <button className="btn-submit" type="button" onClick={onClose}>
                            Done
                        </button>
                    </div>
                ) : (
                    <form className="setup-form" onSubmit={handleSubmit}>
                        <div className="field">
                            <label htmlFor="feedbackCategory">Category</label>
                            <select id="feedbackCategory" value={form.category} onChange={set('category')}>
                                {CATEGORIES.map((c) => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div className="field">
                            <label htmlFor="feedbackMessage">Message</label>
                            <textarea
                                id="feedbackMessage"
                                value={form.message}
                                onChange={set('message')}
                                maxLength={MAX_MESSAGE}
                                rows={4}
                                required
                                autoFocus
                            />
                        </div>
                        <div className="field-row">
                            <div className="field">
                                <label htmlFor="feedbackName">Name (optional)</label>
                                <input
                                    id="feedbackName"
                                    type="text"
                                    value={form.contactName}
                                    onChange={set('contactName')}
                                    maxLength={255}
                                />
                            </div>
                            <div className="field">
                                <label htmlFor="feedbackEmail">Email (optional)</label>
                                <input
                                    id="feedbackEmail"
                                    type="email"
                                    value={form.contactEmail}
                                    onChange={set('contactEmail')}
                                    maxLength={255}
                                />
                            </div>
                        </div>
                        {error && <div className="error-banner">⚠️ {error}</div>}
                        <button className="btn-submit" type="submit" disabled={!form.message.trim() || submitting}>
                            {submitting ? 'Sending…' : 'Send feedback'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    )
}
