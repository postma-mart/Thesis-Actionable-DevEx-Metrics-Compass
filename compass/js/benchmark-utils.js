const BANDWIDTH_TIERS = Object.freeze([
    Object.freeze({
        key: '4h',
        hours: 4,
        label: 'About half a day',
        cohortKey: 'About half a day',
        description: 'Metrics that work with little setup and almost no upkeep'
    }),
    Object.freeze({
        key: '8h',
        hours: 8,
        label: 'About one day',
        cohortKey: 'About one day',
        description: 'Room to configure a tool or run a short survey'
    }),
    Object.freeze({
        key: '24h',
        hours: 24,
        label: 'About three days',
        cohortKey: 'About three days',
        description: 'Room to combine sources and maintain what you set up'
    }),
    Object.freeze({
        key: '40h',
        hours: 40,
        label: 'Five days or more',
        cohortKey: 'Five days or more',
        description: 'Room for custom instrumentation and ongoing work'
    })
]);

const CONTEXT_PROFILE_QUESTION_LABELS = Object.freeze({
    releaseFrequency: 'Release frequency',
    bandwidth: 'Time per month',
    goal: 'Goal',
    techLevel: 'Setup',
    teamIntrusion: 'Developer input',
    friction: 'Friction area'
});

const PROFILE_COHORT_FIELD_MAP = Object.freeze({
    releaseFrequency: 'cohort_releaseFrequency',
    goal: 'cohort_goal',
    techLevel: 'cohort_techLevel',
    teamIntrusion: 'cohort_teamIntrusion',
    bandwidth: 'cohort_bandwidth',
    friction: 'cohort_friction'
});

const COHORT_FIELD_MAP = Object.freeze({
    releaseFrequency: 'cohort_releaseFrequency',
    goal: 'cohort_goal',
    techLevel: 'cohort_techLevel',
    teamIntrusion: 'cohort_teamIntrusion',
    bandwidth: 'cohort_bandwidth',
    friction: 'cohort_friction'
});

const COHORT_VALUE_MAP = Object.freeze({
    cohort_bandwidth: {
        ...Object.fromEntries(BANDWIDTH_TIERS.flatMap(tier => [
            [tier.key, tier.cohortKey],
            [tier.label, tier.cohortKey]
        ]))
    }
});

function mapProfileToCohortFields(profile = {}) {
    return Object.entries(PROFILE_COHORT_FIELD_MAP).reduce((mapped, [wizardKey, cohortKey]) => {
        const answer = profile[wizardKey] !== undefined ? profile[wizardKey] : profile[cohortKey];
        const value = wizardKey === 'friction' && Array.isArray(answer) ? answer[0] : answer;
        if (value !== undefined && value !== null && value !== '' && value !== 'Not sure') {
            const valueMap = COHORT_VALUE_MAP[cohortKey];
            mapped[cohortKey] = valueMap && valueMap[value] ? valueMap[value] : value;
        }
        return mapped;
    }, {});
}

function getCohortFieldKey(key) {
    return COHORT_FIELD_MAP[key];
}

document.querySelectorAll('[data-profile-question-label]').forEach(element => {
    const label = CONTEXT_PROFILE_QUESTION_LABELS[element.dataset.profileQuestionLabel];
    if (label) {
        element.textContent = element.dataset.profileQuestionLabelCase === 'lower'
            ? label.toLowerCase()
            : label;
    }
});

window.COHORT_FIELD_MAP = COHORT_FIELD_MAP;
window.PROFILE_COHORT_FIELD_MAP = PROFILE_COHORT_FIELD_MAP;
window.COHORT_VALUE_MAP = COHORT_VALUE_MAP;
window.CONTEXT_PROFILE_QUESTION_LABELS = CONTEXT_PROFILE_QUESTION_LABELS;
window.BANDWIDTH_TIERS = BANDWIDTH_TIERS;
window.getCohortFieldKey = getCohortFieldKey;
window.mapProfileToCohortFields = mapProfileToCohortFields;