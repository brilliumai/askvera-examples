import {useState} from 'react'
import {submitNps} from '../api'

const SCORES = Array.from({length: 11}, (_, i) => i)
/** Matches the AskVERA API's comment limit */
const MAX_COMMENT = 2000

const THANKS = {
    promoter: 'Thanks! We’re glad VERA helped.',
    passive: 'Thanks for the feedback. We’ll keep improving.',
    detractor: 'Thanks for telling us. We’ll use this to do better.',
}

/**
 * Net Promoter Score survey, shown once a session has ended.
 * POSTs { userId, score, comment? } to /api/sessions/:sessionId/nps via the example server.
 */
export default function NpsRating({sessionId, userId}) {
    const [score, setScore] = useState(null)
    const [comment, setComment] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [result, setResult] = useState(null)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (score === null || submitting) return
        setSubmitting(true)
        setError(null)
        try {
            setResult(await submitNps(sessionId, userId, {score, comment: comment.trim()}))
        } catch (err) {
            setError(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    if (result) {
        return (
            <div className="nps-card nps-done" role="status">
                {THANKS[result.category] ?? 'Thanks for your feedback!'}
            </div>
        )
    }

    return (
        <form className="nps-card" onSubmit={handleSubmit}>
            <p className="nps-question" id="nps-question">
                How likely are you to recommend Ask VERA to a friend?
            </p>
            <div className="nps-scores" role="radiogroup" aria-labelledby="nps-question">
                {SCORES.map((n) => (
                    <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={score === n}
                        className={`nps-score ${score === n ? 'nps-score-selected' : ''}`}
                        onClick={() => setScore(n)}
                        disabled={submitting}
                    >
                        {n}
                    </button>
                ))}
            </div>
            <div className="nps-scale" aria-hidden="true">
                <span>Not likely</span>
                <span>Very likely</span>
            </div>
            <textarea
                className="nps-comment"
                placeholder="Anything you'd like to add? (optional)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={MAX_COMMENT}
                rows={2}
                disabled={submitting}
                aria-label="NPS comment"
            />
            {error && <div className="error-banner">⚠️ {error}</div>}
            <button className="btn-submit" type="submit" disabled={score === null || submitting}>
                {submitting ? 'Sending…' : 'Submit'}
            </button>
        </form>
    )
}
