const fmt = (iso) => new Date(iso).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})

/**
 * A single message bubble.
 * `message.role` is either 'user' or 'vet'.
 * `message.outputURL` is an optional image URL attached to the message.
 *
 * When `onRate` is passed (AI replies only), thumbs up/down buttons are shown.
 * `rating` is the current rating for this message: 'helpful', 'unhelpful' or undefined.
 */
export default function MessageBubble({message, rating, onRate}) {
    const isVet = message.role === 'vet'
    return (
        <div className={`msg-row ${isVet ? 'msg-vet' : 'msg-user'}`}>
            {isVet && (
                <div className="msg-avatar" aria-hidden="true">
                    🩺
                </div>
            )}
            <div className="msg-content">
                {message.outputURL && (
                    <a href={message.outputURL} target="_blank" rel="noopener noreferrer" className="msg-image-link">
                        <img src={message.outputURL} alt="Attachment" className="msg-image" />
                    </a>
                )}
                <div className="bubble">{message.text}</div>
                <div className="msg-meta">
                    <time className="msg-time">{fmt(message.createdAt)}</time>
                    {onRate && (
                        <span className="msg-rating">
                            <RateButton value="helpful" label="Helpful" icon="👍" rating={rating} onRate={onRate} />
                            <RateButton
                                value="unhelpful"
                                label="Not helpful"
                                icon="👎"
                                rating={rating}
                                onRate={onRate}
                            />
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
}

function RateButton({value, label, icon, rating, onRate}) {
    const selected = rating === value
    return (
        <button
            type="button"
            className={`btn-rate ${selected ? 'btn-rate-selected' : ''}`}
            onClick={() => !selected && onRate(value)}
            aria-pressed={selected}
            aria-label={label}
            title={label}
        >
            {icon}
        </button>
    )
}
