import rubric from '../../models/competency_rubric.json';

export function CompetencyRatingOptions() {
    return (
        <>
            <option value="N/A">N/A - Not applicable</option>
            {[0, 1, 2, 3, 4].map((score) => {
                const band = [...rubric.bands]
                    .reverse()
                    .find((item) => score >= item.minimum);
                return (
                    <option key={score} value={String(score)}>
                        {score} - {band.competency_level}
                    </option>
                );
            })}
        </>
    );
}

export default function CompetencyScale() {
    return (
        <div
            className="competency-table-wrap"
            role="region"
            aria-label="Competency rating scale"
            tabIndex={0}
        >
            <table className="competency-table competency-scale-table">
                <caption>Competency rating and training need</caption>
                <thead>
                    <tr>
                        <th scope="col">Score</th>
                        <th scope="col">Competency</th>
                        <th scope="col">Range</th>
                        <th scope="col">Training need</th>
                    </tr>
                </thead>
                <tbody>
                    {rubric.bands.map((band) => (
                        <tr key={band.minimum}>
                            <th scope="row">{band.score_range}</th>
                            <td>{band.competency_level}</td>
                            <td>
                                {band.percentage_min}-{band.percentage_max}%
                            </td>
                            <td
                                className="competency-need"
                                data-need={band.training_need_level}
                            >
                                {band.training_need_level}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className="competency-note">
                N/A is excluded from scoring. High and moderate needs are
                prioritized for training; low and minimal needs remain visible
                for development planning.
            </p>
        </div>
    );
}

export function CompetencyAssessment({ assessment }) {
    if (!assessment) return null;
    const hasModelEstimates = assessment.skills?.some(
        (skill) => skill.predicted_training_need_level,
    );
    return (
        <section
            className="competency-assessment"
            aria-label="Competency assessment results"
        >
            <p className="competency-result">
                Assessed training need:{' '}
                <strong
                    className="competency-need"
                    data-need={assessment.training_need_level}
                >
                    {assessment.training_need_level || 'Not determined'}
                </strong>
            </p>
            {assessment.rated_skills > 0 && (
                <details className="portal-disclosure">
                    <summary>
                        Competency results ({assessment.rated_skills} rated
                        skills)
                        <span>
                            The highest training need determines the overall
                            priority.
                        </span>
                    </summary>
                    <div
                        className="competency-table-wrap"
                        role="region"
                        aria-label="Assessed competency results"
                        tabIndex={0}
                    >
                        <table className="competency-table">
                            <thead>
                                <tr>
                                    <th scope="col">Skill</th>
                                    <th scope="col">Score / source</th>
                                    <th scope="col">Competency</th>
                                    <th scope="col">Range</th>
                                    <th scope="col">Training need</th>
                                    {hasModelEstimates && (
                                        <th scope="col">Model estimate</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {assessment.skills.map((skill) => (
                                    <tr key={skill.competency_name}>
                                        <th scope="row">
                                            {skill.competency_name}
                                        </th>
                                        <td>
                                            {skill.score} /{' '}
                                            {skill.rating_source}
                                        </td>
                                        <td>{skill.competency_level}</td>
                                        <td>
                                            {skill.percentage_min}-
                                            {skill.percentage_max}%
                                        </td>
                                        <td
                                            className="competency-need"
                                            data-need={
                                                skill.training_need_level
                                            }
                                        >
                                            {skill.training_need_level}
                                        </td>
                                        {hasModelEstimates && (
                                            <td className="competency-need">
                                                {skill.predicted_training_need_level ||
                                                    'Unavailable'}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            )}
        </section>
    );
}
