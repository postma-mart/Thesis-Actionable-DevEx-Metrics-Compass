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

window.COHORT_FIELD_MAP = COHORT_FIELD_MAP;
window.PROFILE_COHORT_FIELD_MAP = PROFILE_COHORT_FIELD_MAP;
window.COHORT_VALUE_MAP = COHORT_VALUE_MAP;
window.BANDWIDTH_TIERS = BANDWIDTH_TIERS;
window.getCohortFieldKey = getCohortFieldKey;
window.mapProfileToCohortFields = mapProfileToCohortFields;

/**
 * Calculates the adoption benchmark percentage using a tiered fallback approach to handle data sparsity.
 * 
 * @param {Object} userProfile - wizard profile answers or cohort field values
 * @param {Number} metricId - The ID of the metric to check (e.g., 14 for Deployment Frequency)
 * @param {Array} mockData - Seeded synthetic peer profiles from mock_cohort_data.json
 * @returns {Object} { percentage, peerCount, tier, label }
 */
function calculateBenchmark(userProfile, metricId, mockData) {
    const profile = mapProfileToCohortFields(userProfile);
    const releaseFrequencyField = getCohortFieldKey('releaseFrequency');
    const bandwidthField = getCohortFieldKey('bandwidth');
    const goalField = getCohortFieldKey('goal');
    const tier1Fields = [releaseFrequencyField, bandwidthField, goalField].filter(field =>
        profile[field] !== undefined && profile[field] !== ''
    );
    const matchesProfileDimensions = (user, fields) =>
        fields.every(field => user[field] === profile[field]);
    const describeCohort = (peerCount, fields) => fields.length
        ? `${peerCount} matching peers`
        : `all ${peerCount} peers`;

    // TIER 1: Match release frequency, bandwidth, and goal when available.
    const tier1Cohort = mockData.filter(user => matchesProfileDimensions(user, tier1Fields));

    if (tier1Cohort.length >= 10) {
        const tracked = tier1Cohort.filter(u => u.selected_metric_ids.includes(metricId)).length;
        const percentage = Math.round((tracked / tier1Cohort.length) * 100);
        return {
            percentage,
            peerCount: tier1Cohort.length,
            tier: 1,
            label: `Tracked by ${percentage}% of ${describeCohort(tier1Cohort.length, tier1Fields)}`
        };
    }

    // TIER 2: Match release frequency only when that answer is available.
    const tier2Fields = profile[releaseFrequencyField] !== undefined && profile[releaseFrequencyField] !== ''
        ? [releaseFrequencyField]
        : [];
    const tier2Cohort = mockData.filter(user => matchesProfileDimensions(user, tier2Fields));

    if (tier2Cohort.length >= 10) {
        const tracked = tier2Cohort.filter(u => u.selected_metric_ids.includes(metricId)).length;
        const percentage = Math.round((tracked / tier2Cohort.length) * 100);
        return {
            percentage,
            peerCount: tier2Cohort.length,
            tier: 2,
            label: `Tracked by ${percentage}% of ${describeCohort(tier2Cohort.length, tier2Fields)}`
        };
    }

    // TIER 3: Global Average (Safety Net)
    // If even Tier 2 has < 10 users, use the entire database.
    const trackedGlobal = mockData.filter(u => u.selected_metric_ids.includes(metricId)).length;
    // Prevent division by zero if mockData is completely empty for some reason
    const percentageGlobal = mockData.length > 0 ? Math.round((trackedGlobal / mockData.length) * 100) : 0;
    
    return {
        percentage: percentageGlobal,
        peerCount: mockData.length,
        tier: 3,
        label: `Tracked by ${percentageGlobal}% of all ${mockData.length} peers`
    };
}

window.calculateBenchmark = calculateBenchmark;