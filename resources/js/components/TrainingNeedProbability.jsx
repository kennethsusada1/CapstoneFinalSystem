export default function TrainingNeedProbability({ probability }) {
    const available =
        typeof probability === 'number' &&
        Number.isFinite(probability) &&
        probability >= 0 &&
        probability <= 1;

    return (
        <p className="training-need-probability">
            <span>AI-estimated training need</span>
            <strong>
                {available
                    ? `${(probability * 100).toFixed(1)}%`
                    : 'Unavailable'}
            </strong>
        </p>
    );
}
