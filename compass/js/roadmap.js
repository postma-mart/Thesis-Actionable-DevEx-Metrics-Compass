// ─── Step 4: Wizard-generated 90-day roadmap ─────────────────────────────────

const ROADMAP_PHASES = [
    { label: 'Phase 1', days: 'Days 1-30' },
    { label: 'Phase 2', days: 'Days 31-60' },
    { label: 'Phase 3', days: 'Days 61-90' }
];
const ROADMAP_ESTIMATES = { easy: 2, moderate: 8, complex: 20, hard: 20 };
const ROADMAP_BUDGETS = Object.freeze(
    Object.fromEntries(BANDWIDTH_TIERS.map(tier => [tier.key, tier.hours]))
);
let roadmapState = null;
let roadmapUnlocked = false;
let roadmapDragDropHandled = false;
let roadmapBacklogFilters = { type: 'all', score: 'all', difficulty: 'all' };
let roadmapActiveTab = 'backlog';
let isRoadmapIntroActive = false;
let roadmapEmptyReturnStep = STEP.EXPLORE;
let roadmapEmptyReturnToProfile = false;
let roadmapEmptyReturnWizardStep = 'context-profiling-step';

function addRoadmapOwner(value) {
    const owner = String(value || '').trim();
    if (owner && !uniqueOwners.includes(owner)) uniqueOwners.push(owner);
    return owner;
}

function roadmapOwnerInput(attribute, dataValue, ownerValue, label) {
    return `<label class="${label === 'Phase Owner' ? 'roadmap-owner' : 'roadmap-card-owner'}">${label}
            <span class="roadmap-owner-field">
                <input type="text" data-${attribute}="${dataValue}" value="${escapeContextHtml(ownerValue || '')}" placeholder="Add owner" autocomplete="off">
                <span class="roadmap-owner-chevron" aria-hidden="true">▼</span>
                <span class="roadmap-owner-dropdown" role="listbox" hidden></span>
            </span>
    </label>`;
}

function updateRoadmapOwnerState(input) {
    if (input.dataset.roadmapOwner !== undefined) {
            roadmapState.owners[Number(input.dataset.roadmapOwner)] = input.value;
    } else {
            roadmapState.metricOwners[input.dataset.roadmapMetricOwner] = input.value;
    }
}

function renderRoadmapOwnerDropdown(input) {
    const dropdown = input.closest('.roadmap-owner-field').querySelector('.roadmap-owner-dropdown');
    const query = input.value.trim().toLowerCase();
    const matches = uniqueOwners.filter(owner => !query || owner.toLowerCase().includes(query));
    dropdown.innerHTML = matches.map(owner =>
            `<button type="button" class="roadmap-owner-option" role="option" data-owner="${escapeContextHtml(owner)}">${escapeContextHtml(owner)}</button>`
    ).join('');
    dropdown.hidden = matches.length === 0;
    input.classList.toggle('roadmap-owner-input--open', !dropdown.hidden);
}

function closeRoadmapOwnerDropdown(input, commit = true) {
    if (commit) {
            const owner = addRoadmapOwner(input.value);
            input.value = owner;
            input.setAttribute('value', owner);
            updateRoadmapOwnerState(input);
    }
    const dropdown = input.closest('.roadmap-owner-field').querySelector('.roadmap-owner-dropdown');
    dropdown.hidden = true;
    input.classList.remove('roadmap-owner-input--open');
}

function bindRoadmapOwnerFields() {
    document.querySelectorAll('[data-roadmap-owner], [data-roadmap-metric-owner]').forEach(input => {
            input.addEventListener('focus', () => renderRoadmapOwnerDropdown(input));
            input.addEventListener('click', () => renderRoadmapOwnerDropdown(input));
            input.addEventListener('input', () => {
                updateRoadmapOwnerState(input);
                renderRoadmapOwnerDropdown(input);
            });
            input.addEventListener('keydown', event => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    closeRoadmapOwnerDropdown(input);
                    input.blur();
                } else if (event.key === 'Escape') {
                    closeRoadmapOwnerDropdown(input, false);
                }
            });
            input.addEventListener('blur', () => setTimeout(() => closeRoadmapOwnerDropdown(input), 120));
            input.closest('.roadmap-owner-field').querySelector('.roadmap-owner-dropdown').addEventListener('mousedown', event => {
                const option = event.target.closest('.roadmap-owner-option');
                if (!option) return;
                event.preventDefault();
                input.value = option.dataset.owner;
                updateRoadmapOwnerState(input);
                closeRoadmapOwnerDropdown(input, false);
            });
    });
}

function roadmapDifficulty(metric) {
    const ease = String(metric.ease_of_collection || '').toLowerCase();
    return {
        label: ease === 'easy' ? 'E' : ease === 'moderate' ? 'M' : 'H',
        estimate: ROADMAP_ESTIMATES[ease] || 20,
        fullLabel: metric.ease_of_collection || 'Complex'
    };
}

function roadmapType(metric) {
    const type = String(metric.type || '').toLowerCase();
    return type === 'qualitative' || type === 'quantitative' ? type : '';
}

function renderRoadmapCollectionGateNotice() {
    const gatedTypes = ['qualitative', 'quantitative'].filter(type =>
        contextGateCollectionStatus[type] === 'gated'
    );
    if (gatedTypes.length === 0) return '';

    let message;
    if (gatedTypes.length === 2) {
        message = 'Your selected technical-capacity and team-participation limits rule out all qualitative and quantitative metrics, so no collection type is available for this plan.';
    } else {
        const gatedType = gatedTypes[0];
        const otherType = gatedType === 'qualitative' ? 'quantitative' : 'qualitative';
        const gatedLabel = gatedType === 'qualitative' ? 'qualitative' : 'quantitative';
        const otherStatus = contextGateCollectionStatus[otherType];

        if (otherStatus === 'available') {
            message = gatedType === 'qualitative'
                ? 'Your selected technical-capacity and team-participation limits rule out all qualitative metrics, so your plan will be quantitative-only. Quantitative metrics show what changed, but not why.'
                : 'Your selected technical-capacity and team-participation limits rule out all quantitative metrics, so your plan will be qualitative-only. Qualitative metrics can explain why, but not what changed automatically.';
        } else {
            message = `Your selected technical-capacity and team-participation limits rule out every ${gatedLabel} metric in this ranking.`;
        }
    }

    return `<div class="roadmap-gate-notice" role="status">${escapeContextHtml(message)}</div>`;
}

function renderRoadmapEmptySlot(type) {
    const label = type === 'qualitative' ? 'qualitative' : 'quantitative';
    if (contextGateCollectionStatus[type] === 'gated') {
        return `<span class="roadmap-slot-empty roadmap-slot-empty--gated">No ${label} metrics meet your selected technical-capacity and team-participation limits.</span>`;
    }
    return `<span class="roadmap-slot-empty">Drop a ${label} metric</span>`;
}

function roadmapBudget() {
    const bandwidth = contextProfilingState && contextProfilingState.answers.bandwidth;
    return ROADMAP_BUDGETS[bandwidth] || ROADMAP_BUDGETS['8h'];
}

function roadmapCanFit(metric, phaseIndex, placements = roadmapState.placements) {
    const estimate = roadmapDifficulty(metric).estimate;
    const budget = roadmapState ? roadmapState.budget : roadmapBudget();
    const used = placements[phaseIndex]
        .filter(Boolean)
        .reduce((sum, item) => sum + roadmapDifficulty(item).estimate, 0);
    return used + estimate <= budget;
}

function reconcileRoadmapShortlist() {
    if (!roadmapState) return;
    const activeMetrics = [...roadmapState.placements.flatMap(Object.values).filter(Boolean), ...roadmapState.backlog];
    clickedMetrics = activeMetrics.map(metric => ({ ...metric, collectionStatus: 'planning' }));
    saveClickedMetricsToLocalStorage();
    if (typeof updateStepBar === 'function') updateStepBar();
    if (typeof syncShortlistOptionVisibility === 'function') syncShortlistOptionVisibility();
    if (typeof syncShortlistHighlights === 'function') syncShortlistHighlights();
}

function resetRoadmapState() {
    roadmapState = null;
    roadmapUnlocked = false;
    roadmapBacklogFilters = { type: 'all', score: 'all', difficulty: 'all' };
    roadmapActiveTab = 'backlog';
    isRoadmapIntroActive = false;
    clickedMetrics = [];
    saveClickedMetricsToLocalStorage();
    if (typeof updateStepBar === 'function') updateStepBar();
    if (typeof syncShortlistHighlights === 'function') syncShortlistHighlights();
}

function invalidateRoadmapConfirmation() {
    if (currentStep === STEP.ROADMAP || !roadmapUnlocked) return;
    roadmapUnlocked = false;
    if (typeof updateStepBar === 'function') updateStepBar();
}

function initializeRoadmap() {
    const rankedById = new Map(
        [...contextRankingResults, ...contextExcludedResults]
            .map(item => [String(item.metric.id), item.metric])
    );
    const ranked = clickedMetrics.map(metric => {
        const rankingResult = rankedById.get(String(metric.id));
        return rankingResult
            ? { ...metric, ...rankingResult, collectionStatus: metric.collectionStatus }
            : { ...metric };
    }).sort(roadmapRankCompare);
    const placements = ROADMAP_PHASES.map(() => ({ qualitative: null, quantitative: null }));
    const remaining = [...ranked];
    const budget = roadmapBudget();
    roadmapState = { budget };

    ROADMAP_PHASES.forEach((phase, phaseIndex) => {
        ['qualitative', 'quantitative'].forEach(type => {
            let candidateIndex = remaining.findIndex(metric =>
                roadmapType(metric) === type &&
                roadmapCanFit(metric, phaseIndex, placements.map(slots => Object.values(slots)))
            );
            if (candidateIndex >= 0) {
                placements[phaseIndex][type] = remaining.splice(candidateIndex, 1)[0];
            }
        });
    });

    roadmapState = {
        budget,
        owners: ['', '', ''],
        metricOwners: {},
        provenance: Object.fromEntries(
            placements.flatMap(Object.values).filter(Boolean).map(metric => [metric.id, 'suggested'])
        ),
        placements,
        backlog: remaining
    };
    reconcileRoadmapShortlist();
    renderRoadmap();
}

function startRoadmapFromShortlist() {
    if (currentRole !== ROLE.NEWCOMER ||
        currentStep !== STEP.NEXTSTEPS ||
        !hasCompletedContextProfile() ||
        clickedMetrics.length === 0) return;

    roadmapUnlocked = true;
    roadmapActiveTab = 'ranking';
    isRoadmapIntroActive = true;
    initializeRoadmap();
    switchToStep(STEP.ROADMAP);
}

function renderRoadmapCard(metric, expectedType = null) {
    const difficulty = roadmapDifficulty(metric);
    const provenance = roadmapState.provenance[metric.id] === 'manual' ? 'Manually Added' : 'Suggested';
    const benchmark = Array.isArray(window.mockCohortData) && window.mockCohortData.length > 0 &&
        typeof window.calculateBenchmark === 'function'
        ? calculateBenchmark(contextProfilingState.answers, metric.id, window.mockCohortData)
        : null;
    const benchmarkBadge = benchmark
        ? `<span class="roadmap-card-benchmark" title="${escapeContextHtml(benchmark.label)}">🔥 ${benchmark.percentage}% of ${benchmark.peerCount.toLocaleString()} peers</span>`
        : '';
    const difficultyLabel = difficulty.label === 'E' ? 'Easy' : difficulty.label === 'M' ? 'Med' : 'Hard';
    const hasRankedScore = Number.isFinite(metric.roadmapScore);
    const fitScore = metric.roadmapScore;
    const collectionType = String(metric.type || '').toLowerCase();
    const collectionTypeLabel = contextCollectionLabel(collectionType);
    const shortlisted = clickedMetrics.some(item => String(item.id) === String(metric.id));
    const shortlistClass = shortlisted ? ' shortlist-highlight' : '';
    const backlogTypeBadge = !expectedType && ['qualitative', 'quantitative', 'both'].includes(collectionType)
        ? `<span class="collection-type-chip collection-type-chip--${collectionType}" title="Collection type: ${escapeContextHtml(collectionTypeLabel)}" aria-label="Collection type: ${escapeContextHtml(collectionTypeLabel)}"><span class="collection-type-chip-icon" aria-hidden="true">${contextCollectionIcon(collectionType)}</span>${collectionTypeLabel}</span>`
        : '';
    return `
        <article class="roadmap-card${shortlistClass}" draggable="true" data-roadmap-metric-id="${metric.id}">
            <div class="roadmap-card-heading">
                <strong class="roadmap-card-name">${escapeContextHtml(metric.name || 'Unnamed metric')}</strong>
                <div class="roadmap-card-metadata">
                    ${hasRankedScore ? `<span class="roadmap-card-score" title="Recommendation Fit: ${fitScore}/100 match based on your profile">🎯 ${fitScore}</span>` : ''}
                    <span class="roadmap-card-badge roadmap-card-badge--${difficulty.label.toLowerCase()}" title="Collection Difficulty: ${difficultyLabel} effort to collect and maintain">🛠️ ${difficultyLabel}</span>
                    ${benchmarkBadge}
                    <span class="roadmap-card-time" title="Estimated Setup Time: ${difficulty.estimate} hours">⏱️ ${difficulty.estimate}h</span>
                    ${backlogTypeBadge}
                </div>
            </div>
            ${expectedType ? `<span class="roadmap-card-provenance roadmap-card-provenance--${provenance === 'Suggested' ? 'suggested' : 'manual'}">${provenance}</span>` : ''}
            ${expectedType ? roadmapOwnerInput('roadmap-metric-owner', metric.id, roadmapState.metricOwners[metric.id], 'Metric Owner') : ''}
        </article>
    `;
}

function roadmapFindMetric(metricId) {
    const all = [...roadmapState.backlog, ...roadmapState.placements.flatMap(Object.values).filter(Boolean)];
    return all.find(metric => String(metric.id) === String(metricId));
}

function roadmapLocation(metricId) {
    const backlogIndex = roadmapState.backlog.findIndex(metric => String(metric.id) === String(metricId));
    if (backlogIndex >= 0) return { area: 'backlog', index: backlogIndex };
    for (let phaseIndex = 0; phaseIndex < roadmapState.placements.length; phaseIndex += 1) {
        for (const type of ['qualitative', 'quantitative']) {
            if (roadmapState.placements[phaseIndex][type]?.id === Number(metricId)) {
                return { area: 'slot', phaseIndex, type };
            }
        }
    }
    return null;
}

function placeRoadmapMetric(metricId, phaseIndex, type) {
    const metric = roadmapFindMetric(metricId);
    const source = roadmapLocation(metricId);
    if (!metric || !source) return;

    const target = roadmapState.placements[phaseIndex][type];
    if (target && source.area === 'slot') {
        const projected = roadmapState.placements.map(slots => ({ ...slots }));
        projected[source.phaseIndex][source.type] = null;
        projected[phaseIndex][type] = null;
        roadmapState.placements[source.phaseIndex][source.type] = target;
        roadmapState.placements[phaseIndex][type] = metric;
    } else {
        const projected = roadmapState.placements.map(slots => ({ ...slots }));
        if (source.area === 'slot') projected[source.phaseIndex][source.type] = null;
        projected[phaseIndex][type] = null;
        if (target) roadmapState.backlog.push(target);
        if (source.area === 'backlog') roadmapState.backlog.splice(source.index, 1);
        else roadmapState.placements[source.phaseIndex][source.type] = null;
        roadmapState.placements[phaseIndex][type] = metric;
    }
    if (source.area === 'backlog') {
        roadmapState.provenance[metric.id] = 'manual';
        addClickedMetric(metric, 'planning', 'roadmap');
    }
    roadmapState.backlog.sort(roadmapRankCompare);
    roadmapDragDropHandled = true;
    renderRoadmap();
}

function roadmapRankCompare(left, right) {
    return (right.roadmapScore || 0) - (left.roadmapScore || 0) ||
        String(left.name || '').localeCompare(String(right.name || ''));
}

function renderContextProfileAnswers() {
    const profileAnswers = completedContextProfileAnswers || contextProfilingState.answers;
    return CONTEXT_PROFILE_QUESTIONS.map((question, index) => {
        const answer = profileAnswers[question.key];
        const selectedValues = Array.isArray(answer) ? answer : answer ? [answer] : [];
        const selectedAnswers = selectedValues.map(value => {
            const selectedOption = question.options.find(item =>
                (typeof item === 'string' ? item : item.value) === value
            );
            const selectedLabel = selectedOption
                ? (typeof selectedOption === 'string' ? selectedOption : selectedOption.label)
                : value;
            const selectedDescription = selectedOption && typeof selectedOption !== 'string'
                ? selectedOption.description
                : '';
            const frictionRank = question.key === 'friction' && value !== CONTEXT_PROFILE_UNSURE_VALUE
                ? selectedValues.filter(item => item !== CONTEXT_PROFILE_UNSURE_VALUE).indexOf(value) + 1
                : 0;
            return `
                <div class="wizard-option-btn context-profile-option active">
                    ${frictionRank ? `<span class="context-profile-option-rank" aria-label="Priority ${frictionRank}">${frictionRank}</span>` : ''}
                    <span class="context-profile-option-content">
                        <strong>${escapeContextHtml(selectedLabel)}</strong>
                        ${selectedDescription ? `<span>${escapeContextHtml(selectedDescription)}</span>` : ''}
                    </span>
                </div>
            `;
        }).join('');
        return `
            <section class="wizard-step">
                <p class="wizard-step-label">Question ${index + 1} of ${CONTEXT_PROFILE_QUESTIONS.length}</p>
                <h2>${escapeContextHtml(question.title)}</h2>
                <div class="wizard-options">
                    ${selectedAnswers}
                </div>
            </section>
        `;
    }).join('');
}

function moveRoadmapToBacklog(metricId) {
    const source = roadmapLocation(metricId);
    if (!source || source.area !== 'slot') return;
    const metric = roadmapState.placements[source.phaseIndex][source.type];
    roadmapState.placements[source.phaseIndex][source.type] = null;
    roadmapState.backlog.push(metric);
    removeClickedMetric(metric.id);
    roadmapState.backlog.sort(roadmapRankCompare);
    roadmapDragDropHandled = true;
    renderRoadmap();
}

function renderRoadmap() {
    const view = document.getElementById('roadmap-view');
    const panel = document.getElementById('roadmap-panel');
    if (!view || !panel) return;
    if (currentRole !== ROLE.NEWCOMER || !roadmapUnlocked || !roadmapState) {
        const message = currentRole === ROLE.NEWCOMER
            ? 'Complete Steps 1 to 3 and confirm a nonempty shortlist before building your roadmap.'
            : 'The roadmap is part of the Newcomer journey. Steps 1 to 3 cover exploring, comparing, and reviewing metrics.';
        const returnLabel = roadmapEmptyReturnToProfile
            ? roadmapEmptyReturnWizardStep === 'role-select-step' ? 'Back to role selection' : 'Back to profiling'
            : {
                [STEP.EXPLORE]: 'Back to Explore Metrics',
                [STEP.COMPARE]: 'Back to Compare Metrics',
                [STEP.NEXTSTEPS]: 'Back to Review'
            }[roadmapEmptyReturnStep] || 'Back to Explore Metrics';
        view.innerHTML = `
            <section class="roadmap-not-yet">
                <h1>Your roadmap comes next</h1>
                <p>${message}</p>
                <button class="next-step-btn next-step-btn--secondary" id="roadmap-not-yet-back" type="button">${returnLabel}</button>
            </section>
        `;
        view.querySelector('#roadmap-not-yet-back').addEventListener('click', () => {
            const returnStep = roadmapEmptyReturnStep;
            const returnToProfile = roadmapEmptyReturnToProfile;
            const returnWizardStep = roadmapEmptyReturnWizardStep;
            switchToStep(returnStep, { allowProfilingReturn: returnToProfile });
            if (returnToProfile) {
                showContextProfilingScreen();
                showWizardStep(returnWizardStep);
            }
        });
        return;
    }
    view.innerHTML = `
        <div class="roadmap-actions" aria-label="Roadmap actions">
            <span class="roadmap-highlight">Wizard-generated plan</span>
            <div class="roadmap-action-buttons">
                <button class="next-step-btn next-step-btn--secondary roadmap-action-btn" id="roadmap-reset-btn" type="button">🔄 Reset Roadmap</button>
                <button class="next-step-btn next-step-btn--secondary roadmap-action-btn" id="roadmap-restart-ranking" type="button">📝 Restart Wizard</button>
                <button class="next-step-btn next-step-btn--secondary roadmap-action-btn" id="roadmap-pdf-btn" type="button">📥 Export Roadmap</button>
            </div>
        </div>
        <div class="roadmap-header">
            <div>
                <p class="roadmap-kicker">DevEx Improvement Initiative</p>
                <h1>90-Day Roadmap</h1>
                <p class="roadmap-subtitle">Balance shortlisted qualitative and quantitative metrics across three phases.</p>
            </div>
        </div>
        <div class="roadmap-phases">
            ${ROADMAP_PHASES.map((phase, phaseIndex) => `
                <section class="roadmap-phase">
                    <header class="roadmap-phase-header">
                        <div><h2>${phase.label}</h2><span>${phase.days}</span></div>
                        <strong>${roadmapState.budget} hours/month</strong>
                    </header>
                            ${roadmapOwnerInput('roadmap-owner', phaseIndex, roadmapState.owners[phaseIndex], 'Phase Owner')}
                    <div class="roadmap-slot" data-roadmap-slot="${phaseIndex}:qualitative">
                        <span class="roadmap-slot-label">Qualitative</span>
                        ${roadmapState.placements[phaseIndex].qualitative ? renderRoadmapCard(roadmapState.placements[phaseIndex].qualitative, 'qualitative') : renderRoadmapEmptySlot('qualitative')}
                    </div>
                    <div class="roadmap-slot" data-roadmap-slot="${phaseIndex}:quantitative">
                        <span class="roadmap-slot-label">Quantitative</span>
                        ${roadmapState.placements[phaseIndex].quantitative ? renderRoadmapCard(roadmapState.placements[phaseIndex].quantitative, 'quantitative') : renderRoadmapEmptySlot('quantitative')}
                    </div>
                </section>
            `).join('')}
        </div>
        <section class="roadmap-statistics" aria-label="Roadmap statistics">
            ${renderRoadmapStatistics()}
        </section>
        <section class="roadmap-implementation-appendix" id="roadmap-implementation-appendix" aria-labelledby="roadmap-implementation-title">
            <div class="roadmap-implementation-header">
                <p class="roadmap-kicker">Execution details</p>
                <h2 id="roadmap-implementation-title">Implementation Playbook</h2>
                <p>Practical recipes for the metrics placed in each roadmap phase.</p>
            </div>
            ${renderRoadmapImplementationAppendix()}
        </section>
    `;
    if (isRoadmapIntroActive) {
        view.insertAdjacentHTML('beforeend', `
            <div class="roadmap-intro-backdrop" aria-hidden="true"></div>
            <section class="roadmap-intro-dialog overlay-content" role="dialog" aria-modal="true" aria-labelledby="roadmap-intro-title">
                <h2 id="roadmap-intro-title">Your suggested roadmap is ready</h2>
                <div class="roadmap-intro-copy">
                    <p>On the right, you see the results of your context ranking.</p>
                    <p>You can update your context and restart the wizard at any time using the button above the ranking.</p>
                    <p>To edit your roadmap, you will drag and drop shortlisted metrics from the Backlog tab.</p>
                    <p>Keep an eye on the capacity bar—metrics require varying levels of effort, and each phase has a strict budget.</p>
                    ${renderRoadmapCollectionGateNotice()}
                </div>
                <button class="overlay-action-button" id="reveal-roadmap-btn" type="button">Reveal Suggested Roadmap</button>
            </section>
        `);
        view.querySelector('#reveal-roadmap-btn').addEventListener('click', revealSuggestedRoadmap);
    }

    const filteredBacklog = roadmapState.backlog.filter(roadmapBacklogMatches);
    const rankedMetrics = Array.isArray(contextRankingResults) ? contextRankingResults : [];
    const excludedMetrics = Array.isArray(contextExcludedResults) ? contextExcludedResults : [];
    panel.innerHTML = `
        <div class="welcome-provenance-tabs" role="tablist" aria-label="Roadmap metric lists">
            <span class="welcome-provenance-tab${roadmapActiveTab === 'backlog' ? ' active' : ''}" data-roadmap-tab="backlog" role="tab" tabindex="0" aria-selected="${roadmapActiveTab === 'backlog'}">Backlog</span>
            <span class="welcome-provenance-sep">&bull;</span>
            <span class="welcome-provenance-tab${roadmapActiveTab === 'ranking' ? ' active' : ''}" data-roadmap-tab="ranking" role="tab" tabindex="0" aria-selected="${roadmapActiveTab === 'ranking'}">Ranking Results</span>
            <span class="welcome-provenance-sep">&bull;</span>
            <span class="welcome-provenance-tab${roadmapActiveTab === 'answers' ? ' active' : ''}" data-roadmap-tab="answers" role="tab" tabindex="0" aria-selected="${roadmapActiveTab === 'answers'}">My Answers</span>
        </div>
        <div class="roadmap-backlog${roadmapActiveTab === 'backlog' ? '' : ' hidden'}" data-roadmap-tab-panel="backlog">
            <div class="controls-title ranking-help-heading">
                Backlog
                <button type="button" data-ranking-help-open aria-label="How the ranking works" title="How the ranking works">ℹ️</button>
            </div>
            <div class="filter-description">Shortlisted metrics that did not fit the roadmap's first six slots.</div>
            <div class="roadmap-backlog-filters" aria-label="Backlog filters">
                <label>Type
                    <select data-roadmap-filter="type">
                        <option value="all">All types</option>
                        <option value="qualitative">Qualitative</option>
                        <option value="quantitative">Quantitative</option>
                    </select>
                </label>
                <label>Score
                    <select data-roadmap-filter="score">
                        <option value="all">All scores</option>
                        <option value="90">90-100</option>
                        <option value="75">75-89</option>
                        <option value="50">50-74</option>
                        <option value="0">0-49</option>
                    </select>
                </label>
                <label>Effort
                    <select data-roadmap-filter="difficulty">
                        <option value="all">All effort</option>
                        <option value="easy">Easy</option>
                        <option value="moderate">Medium</option>
                        <option value="hard">Hard</option>
                    </select>
                </label>
            </div>
            <div class="roadmap-backlog" data-roadmap-backlog>
                <div class="roadmap-backlog-list">
                    ${filteredBacklog.length ? filteredBacklog.map(metric => renderRoadmapCard(metric)).join('') : '<span class="roadmap-slot-empty">No metrics match these filters.</span>'}
                </div>
            </div>
        </div>
        <div class="roadmap-backlog${roadmapActiveTab === 'ranking' ? '' : ' hidden'}" data-roadmap-tab-panel="ranking">
            <div class="controls-title ranking-help-heading">
                Ranking Results
                <button type="button" data-ranking-help-open aria-label="How the ranking works" title="How the ranking works">ℹ️</button>
            </div>
            <div class="filter-description">Results of the ranking process.</div>
            <p class="filter-description">${rankedMetrics.length} eligible metrics ranked against your answers; ${excludedMetrics.length} excluded from recommendations.</p>
            <div class="context-ranking-list">
                ${renderContextRankingCards(rankedMetrics)}
                ${renderExcludedContextRankingCards(excludedMetrics, rankedMetrics.length)}
            </div>
        </div>
        <div class="roadmap-backlog${roadmapActiveTab === 'answers' ? '' : ' hidden'}" data-roadmap-tab-panel="answers">
            <div class="controls-title ranking-help-heading">
                My Answers
                <button type="button" data-ranking-help-open aria-label="How the ranking works" title="How the ranking works">ℹ️</button>
            </div>
            <div class="filter-description">Context profile answers used for your ranking.</div>
            <div class="context-ranking-list">
                ${renderContextProfileAnswers()}
            </div>
        </div>
    `;
    panel.querySelectorAll('[data-roadmap-tab]').forEach(tab => {
        tab.addEventListener('click', () => {
            roadmapActiveTab = tab.dataset.roadmapTab;
            renderRoadmap();
        });
        tab.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                roadmapActiveTab = tab.dataset.roadmapTab;
                renderRoadmap();
            }
        });
    });
    panel.querySelectorAll('[data-roadmap-filter]').forEach(select => {
        const key = select.dataset.roadmapFilter;
        select.value = roadmapBacklogFilters[key];
        select.addEventListener('change', () => {
            roadmapBacklogFilters[key] = select.value;
            renderRoadmap();
        });
    });
    bindRoadmapOwnerFields();

    panel.querySelectorAll('[data-roadmap-metric-owner]').forEach(input => {
        input.addEventListener('click', event => event.stopPropagation());
    });
    panel.querySelectorAll('.context-ranking-card[data-ranking-metric-id], .context-ranking-card[data-excluded-metric-id]').forEach(card => {
        const openRankingMetric = event => {
            const metricId = card.dataset.rankingMetricId || card.dataset.excludedMetricId;
            const metric = [...rankedMetrics, ...excludedMetrics].find(item =>
                String(item.metric.id) === String(metricId)
            )?.metric;
            if (metric && typeof showCustomTooltip === 'function') showCustomTooltip(metric, event);
        };
        card.addEventListener('click', openRankingMetric);
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openRankingMetric(event);
            }
        });
    });
    document.querySelectorAll('.roadmap-card').forEach(card => {
        card.addEventListener('click', event => {
            if (event.target.closest('input')) return;
            const metric = roadmapFindMetric(card.dataset.roadmapMetricId);
            if (metric && typeof showCustomTooltip === 'function') showCustomTooltip(metric, event);
        });
        card.addEventListener('dragstart', event => {
            roadmapDragDropHandled = false;
            event.dataTransfer.setData('text/plain', card.dataset.roadmapMetricId);
            card.classList.add('roadmap-card--dragging');
        });
        card.addEventListener('dragend', () => {
            card.classList.remove('roadmap-card--dragging');
            if (!roadmapDragDropHandled && roadmapLocation(card.dataset.roadmapMetricId)?.area === 'slot') {
                moveRoadmapToBacklog(card.dataset.roadmapMetricId);
            }
        });
    });
    view.querySelectorAll('[data-roadmap-slot]').forEach(slot => {
        slot.addEventListener('dragover', event => event.preventDefault());
        slot.addEventListener('drop', event => {
            event.preventDefault();
            roadmapDragDropHandled = true;
            const [phaseIndex, type] = slot.dataset.roadmapSlot.split(':');
            placeRoadmapMetric(event.dataTransfer.getData('text/plain'), Number(phaseIndex), type);
        });
    });
    const backlog = view.querySelector('[data-roadmap-backlog]');
    const panelBacklog = panel.querySelector('[data-roadmap-backlog]');
    const handleBacklogDrop = event => {
        event.preventDefault();
        moveRoadmapToBacklog(event.dataTransfer.getData('text/plain'));
    };
    [backlog, panelBacklog].filter(Boolean).forEach(backlogTarget => {
        backlogTarget.addEventListener('dragover', event => event.preventDefault());
        backlogTarget.addEventListener('drop', handleBacklogDrop);
    });
    view.querySelector('#roadmap-reset-btn').addEventListener('click', initializeRoadmap);
    view.querySelector('#roadmap-restart-ranking').addEventListener('click', restartContextProfiling);
    view.querySelector('#roadmap-pdf-btn').addEventListener('click', downloadRoadmapPdf);
}

async function downloadRoadmapPdf() {
    const roadmap = document.getElementById('roadmap-view');
    const appendix = document.getElementById('roadmap-implementation-appendix');
    const button = document.getElementById('roadmap-pdf-btn');
    const JsPDF = window.jspdf?.jsPDF;
    if (!roadmap || !appendix || typeof window.html2canvas !== 'function' || typeof JsPDF !== 'function') {
        console.error('Roadmap PDF export requires html2canvas and jsPDF to be loaded.');
        alert('The roadmap PDF export is unavailable because its PDF libraries did not load.');
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = 'Generating PDF…';
    }

    try {
        const canvas = await window.html2canvas(roadmap, {
            backgroundColor: '#f4f1ea',
            scale: 2,
            useCORS: true,
            onclone: clonedDocument => {
                const clonedRoadmap = clonedDocument.getElementById('roadmap-view');
                if (!clonedRoadmap) return;
                clonedRoadmap.style.fontFamily = 'Arial, sans-serif';
                clonedRoadmap.style.letterSpacing = 'normal';
                clonedRoadmap.style.textRendering = 'optimizeSpeed';
                clonedRoadmap.querySelectorAll('.roadmap-actions, .roadmap-intro-backdrop, .roadmap-intro-dialog, #roadmap-implementation-appendix').forEach(element => element.remove());
                clonedRoadmap.querySelector('.roadmap-phases')?.style.setProperty('grid-template-columns', 'repeat(3, minmax(0, 1fr))');
                clonedRoadmap.querySelectorAll('*').forEach(element => {
                    element.style.fontFamily = 'Arial, sans-serif';
                    element.style.letterSpacing = 'normal';
                    element.style.textRendering = 'optimizeSpeed';
                });
                clonedRoadmap.querySelectorAll('.roadmap-card-name').forEach(element => {
                    element.style.overflow = 'hidden';
                    element.style.textOverflow = 'ellipsis';
                    element.style.whiteSpace = 'nowrap';
                });
                clonedRoadmap.querySelectorAll('.roadmap-owner input, .roadmap-card-owner input').forEach(input => {
                    const ownerText = clonedDocument.createElement('div');
                    const computedStyle = clonedDocument.defaultView.getComputedStyle(input);
                    [
                        'background-color',
                        'border',
                        'border-radius',
                        'box-sizing',
                        'color',
                        'font-family',
                        'font-size',
                        'font-style',
                        'font-weight',
                        'height',
                        'letter-spacing',
                        'line-height',
                        'padding',
                        'text-align',
                        'width'
                    ].forEach(property => {
                        ownerText.style.setProperty(property, computedStyle.getPropertyValue(property));
                    });
                    ownerText.className = input.className;
                    ownerText.textContent = input.value;
                    ownerText.style.alignItems = 'center';
                    ownerText.style.display = 'flex';
                    ownerText.style.overflow = 'hidden';
                    ownerText.style.textOverflow = 'ellipsis';
                    ownerText.style.whiteSpace = 'nowrap';
                    input.replaceWith(ownerText);
                });
            }
        });

        const pdf = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const margin = 8;
        const pageWidth = 297 - margin * 2;
        const pageHeight = 210 - margin * 2;
        const imageRatio = canvas.width / canvas.height;
        let imageWidth = pageWidth;
        let imageHeight = pageWidth / imageRatio;
        if (imageHeight > pageHeight) {
            imageHeight = pageHeight;
            imageWidth = pageHeight * imageRatio;
        }
        pdf.addImage(
            canvas.toDataURL('image/jpeg', 0.92),
            'JPEG',
            margin + (pageWidth - imageWidth) / 2,
            margin + (pageHeight - imageHeight) / 2,
            imageWidth,
            imageHeight,
            undefined,
            'FAST'
        );

        const appendixCanvas = await window.html2canvas(appendix, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            onclone: clonedDocument => {
                const clonedAppendix = clonedDocument.getElementById('roadmap-implementation-appendix');
                if (!clonedAppendix) return;
                clonedAppendix.style.fontFamily = 'Arial, sans-serif';
                clonedAppendix.style.letterSpacing = 'normal';
                clonedAppendix.style.textRendering = 'optimizeSpeed';
                clonedAppendix.querySelectorAll('*').forEach(element => {
                    element.style.fontFamily = 'Arial, sans-serif';
                    element.style.letterSpacing = 'normal';
                    element.style.textRendering = 'optimizeSpeed';
                });
            }
        });
        const appendixWidth = pageWidth;
        const appendixPixelHeight = Math.floor(appendixCanvas.width * (pageHeight / appendixWidth));
        const appendixRect = appendix.getBoundingClientRect();
        const appendixScale = appendixRect.width > 0
            ? appendixCanvas.width / appendixRect.width
            : 1;
        const metricCardBottoms = [...appendix.querySelectorAll('.roadmap-implementation-card')]
            .map(card => {
                const cardRect = card.getBoundingClientRect();
                return (cardRect.bottom - appendixRect.top) * appendixScale;
            })
            .filter(bottom => bottom > 0)
            .sort((a, b) => a - b);
        let sourceY = 0;
        while (sourceY < appendixCanvas.height) {
            const pageLimit = Math.min(sourceY + appendixPixelHeight, appendixCanvas.height);
            const cardBoundary = metricCardBottoms
                .filter(bottom => bottom > sourceY && bottom <= pageLimit)
                .pop();
            const sliceEnd = cardBoundary || pageLimit;
            const sliceHeight = sliceEnd - sourceY;
            const slice = document.createElement('canvas');
            slice.width = appendixCanvas.width;
            slice.height = sliceHeight;
            slice.getContext('2d').drawImage(
                appendixCanvas,
                0, sourceY, appendixCanvas.width, sliceHeight,
                0, 0, slice.width, slice.height
            );
            pdf.addPage();
            const sliceHeightMm = sliceHeight * appendixWidth / appendixCanvas.width;
            pdf.addImage(
                slice.toDataURL('image/jpeg', 0.94),
                'JPEG',
                margin,
                margin,
                appendixWidth,
                sliceHeightMm,
                undefined,
                'FAST'
            );
            sourceY = sliceEnd;
        }
        pdf.save('90-day-roadmap.pdf');
    } catch (error) {
        console.error('Could not export roadmap PDF:', error);
        alert('The roadmap PDF could not be generated. Please try again.');
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = '📥 Export Roadmap';
        }
    }
}

function renderRoadmapImplementationAppendix() {
    return ROADMAP_PHASES.map((phase, phaseIndex) => {
        const metrics = Object.values(roadmapState.placements[phaseIndex]).filter(Boolean);
        return `
            <section class="roadmap-implementation-phase">
                <header class="roadmap-implementation-phase-header">
                    <h3>${phase.label}</h3>
                    <span>${phase.days}</span>
                </header>
                ${metrics.length > 0
                    ? metrics.map(renderRoadmapImplementationMetric).join('')
                    : '<p class="roadmap-implementation-empty">No metrics placed in this phase.</p>'}
            </section>
        `;
    }).join('');
}

function renderRoadmapImplementationMetric(metric) {
    // Ranking and shortlist flows may carry a reduced metric copy. Resolve the
    // recipe from the canonical dataset record so the appendix stays complete.
    const canonicalMetric = Array.isArray(originalData)
        ? originalData.find(item => String(item.id) === String(metric.id))
        : null;
    const implementation = metric.implementation || canonicalMetric?.implementation;
    if (!implementation) {
        return `
            <article class="roadmap-implementation-card">
                <h4>${escapeContextHtml(metric.name || 'Unnamed metric')}</h4>
                <p class="roadmap-implementation-pending">Implementation details pending.</p>
            </article>
        `;
    }
    const steps = Array.isArray(implementation.recipe_steps) ? implementation.recipe_steps : [];
    return `
        <article class="roadmap-implementation-card">
            <h4>${escapeContextHtml(metric.name || 'Unnamed metric')}</h4>
            <div class="roadmap-implementation-meta">
                <span><strong>Cadence:</strong> ${escapeContextHtml(implementation.cadence || 'Not specified')}</span>
                <span><strong>Target goal:</strong> ${escapeContextHtml(implementation.target_goal || 'Not specified')}</span>
            </div>
            ${steps.length > 0 ? `
                <div class="roadmap-implementation-label">Recipe steps</div>
                <ol>${steps.map(step => `<li>${escapeContextHtml(String(step).replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol>
            ` : '<p class="roadmap-implementation-pending">Recipe steps coming soon.</p>'}
        </article>
    `;
}

function renderContextRankingCards(rankedMetrics) {
    const answers = completedContextProfileAnswers || contextProfilingState.answers;
    const bandwidthLabel = BANDWIDTH_TIERS.find(tier => tier.key === answers.bandwidth)?.label ||
        (answers.bandwidth === CONTEXT_PROFILE_UNSURE_VALUE ? 'Not sure yet' : answers.bandwidth) ||
        'Unknown';
    return rankedMetrics.map((item, index) => {
        const metric = item.metric;
        const scoreChip = (label, points, maximum, explanation) => {
            const accessibleExplanation = escapeContextHtml(explanation);
            return `<span class="context-ranking-chip ${points > 0 ? 'context-ranking-chip--active' : 'context-ranking-chip--muted'}" title="${accessibleExplanation}" aria-label="${accessibleExplanation}">${label} ${points}/${maximum}</span>`;
        };
        const totalScoreExplanation = 'Sum of the four components, out of 100.';
        const accessibleTotalScoreExplanation = escapeContextHtml(totalScoreExplanation);
        const mentions = Number(metric.value) || 0;
        const frictionSelections = contextFrictionSelections(answers.friction);
        const frictionOrdinal = ['first', 'second', 'third'][item.frictionRank - 1];
        const frictionResult = item.frictionRank
            ? `Matches ${item.frictionMatch}, your ${frictionOrdinal} friction area (${item.breakdown.friction} points).`
            : 'Matches none of your selected friction areas (0 points).';
        const frictionTooltip = `${frictionResult} Your priorities: ${frictionSelections.length ? frictionSelections.join(', ') : 'No specific friction area'}. This metric category: ${item.cardsortGroup || 'Unknown'}.`;
        const shortlistClass = clickedMetrics.some(shortlisted =>
            String(shortlisted.id) === String(metric.id)
        ) ? ' shortlist-highlight' : '';
        return `
            <article class="context-ranking-card${shortlistClass}" data-ranking-metric-id="${escapeContextHtml(metric.id)}" tabindex="0" role="button" aria-label="View details for ${escapeContextHtml(metric.name || 'Unnamed metric')}">
                <div class="context-ranking-card-header">
                    <strong class="context-ranking-rank">#${index + 1}</strong>
                    <h3>${escapeContextHtml(metric.name || 'Unnamed metric')}</h3>
                    <span class="context-ranking-score" title="${accessibleTotalScoreExplanation}" aria-label="${accessibleTotalScoreExplanation}">🎯 ${metric.roadmapScore}/100</span>
                </div>
                <div class="context-ranking-chips">
                    ${scoreChip('Goal', item.breakdown.goal, 45, `45 points if the metric's outcome goal matches the outcome you want to improve. All or nothing. Your goal: ${answers.goal || 'Unknown'}. This metric: ${item.outcomeGoal || 'Unknown'}.`)}
                    ${scoreChip('Friction', item.breakdown.friction, 35, frictionTooltip)}
                    ${scoreChip('Bandwidth', item.breakdown.bandwidth, 10, `Up to 10 points for how well the metric's setup effort fits your monthly time. 4h: Easy 10, Moderate 2, Complex 0; 8h: Easy 10, Moderate 3; 24h: Moderate 10, Easy 8, Complex 2; 40h: Complex 10, Moderate 8, Easy 6. Your bandwidth: ${bandwidthLabel}. This metric: ${item.ease || 'Unknown'} effort.`)}
                    ${scoreChip('Consensus', item.breakdown.consensus, 10, `Up to 10 points based on how widely this metric is used across the companies and frameworks in the catalog, capped at 30 mentions. This metric: ${mentions} mentions.`)}
                </div>
            </article>
        `;
    }).join('');
}

function renderExcludedContextRankingCards(excludedMetrics, rankedCount) {
    return excludedMetrics.map((item, index) => {
        const metric = item.metric;
        const reasonLabel = escapeContextHtml(item.reason || 'Excluded');
        const reasonDetail = escapeContextHtml(item.reasonDetail || item.reason || 'Excluded from recommendations');
        const shortlistClass = clickedMetrics.some(shortlisted =>
            String(shortlisted.id) === String(metric.id)
        ) ? ' shortlist-highlight' : '';

        return `
            <article class="context-ranking-card context-ranking-card--excluded${shortlistClass}" data-excluded-metric-id="${escapeContextHtml(metric.id)}" tabindex="0" role="button" aria-label="View details for ${escapeContextHtml(metric.name || 'Unnamed metric')}">
                <div class="context-ranking-card-header">
                    <strong>#${rankedCount + index + 1}</strong>
                    <h3>${escapeContextHtml(metric.name || 'Unnamed metric')}</h3>
                    <span class="context-ranking-status">Excluded</span>
                </div>
                <div class="context-ranking-explanation">💡 <strong>${reasonLabel}:</strong> ${reasonDetail}</div>
            </article>
        `;
    }).join('');
}

function renderRoadmapStatistics() {
    const slotted = roadmapState.placements.flatMap(Object.values).filter(Boolean);
    const used = slotted.reduce((total, metric) => total + roadmapDifficulty(metric).estimate, 0);
    const total = roadmapState.budget * ROADMAP_PHASES.length;
    const qualitative = slotted.filter(metric => roadmapType(metric) === 'qualitative').length;
    const quantitative = slotted.filter(metric => roadmapType(metric) === 'quantitative').length;
    const difficulties = { Easy: 0, Medium: 0, Hard: 0 };
    slotted.forEach(metric => {
        const label = roadmapDifficulty(metric).label;
        difficulties[label === 'E' ? 'Easy' : label === 'M' ? 'Medium' : 'Hard'] += 1;
    });
    const overflow = used > total;
    const warnings = [];
    roadmapState.placements.forEach(slots => {
        Object.entries(slots).forEach(([slotType, metric]) => {
            if (metric && roadmapType(metric) && roadmapType(metric) !== slotType) {
                const placedType = slotType === 'qualitative' ? 'Qualitative' : 'Quantitative';
                const metricType = roadmapType(metric) === 'qualitative' ? 'Qualitative' : 'Quantitative';
                warnings.push(`<strong>${escapeContextHtml(metric.name || 'Unnamed metric')}</strong> was placed in a ${placedType} slot but is a ${metricType} metric. We recommend pairing system logs with developer sentiment for a balanced perspective.`);
            }
        });
    });
    if (overflow) warnings.push(`Roadmap capacity exceeded by ${used - total}h. Consider moving metrics to another phase or reducing the scope.`);
    const scaleMax = Math.max(total, used);
    let consumed = 0;
    const capacitySegments = slotted.map(metric => {
        const estimate = roadmapDifficulty(metric).estimate;
        const cumulativeHours = consumed;
        consumed += estimate;
        let fill = '#3c8d40';
        if (cumulativeHours >= total) {
            fill = '#b23a32';
        } else if (cumulativeHours + estimate > total) {
            const safeRatio = ((total - cumulativeHours) / estimate) * 100;
            fill = `linear-gradient(to right, #3c8d40 0 ${safeRatio}%, #b23a32 ${safeRatio}% 100%)`;
        }
        return `<div class="roadmap-capacity-segment" style="background:${fill};width:${(estimate / scaleMax) * 100}%" title="${escapeContextHtml(metric.name || 'Unnamed metric')}: ${estimate}h" aria-label="${escapeContextHtml(metric.name || 'Unnamed metric')}, ${estimate} hours"></div>`;
    }).join('');
    const budgetMarker = overflow
        ? `<span class="roadmap-capacity-budget-marker" style="left:${(total / scaleMax) * 100}%"><span>Budget Limit</span></span>`
        : '';
    return `
        ${warnings.length ? `<div class="roadmap-alerts" role="status">${warnings.map(warning => `<div class="roadmap-alert" role="alert">${warning}</div>`).join('')}</div>` : ''}
        <div class="roadmap-stat roadmap-stat--capacity"><div class="roadmap-stat-label"><strong>Capacity Used</strong><span>${used}h / ${total}h</span></div><div class="roadmap-capacity-bar" role="img" aria-label="Roadmap capacity used: ${used} hours of ${total} hours"><div class="roadmap-capacity-bar-track">${capacitySegments}</div>${budgetMarker}</div></div>
        <div class="roadmap-statistics-bottom">
            <div class="roadmap-stat"><strong>Metric Balance</strong><span>${qualitative} Qualitative / ${quantitative} Quantitative</span></div>
            <div class="roadmap-stat"><strong>Difficulty</strong><span>${difficulties.Easy} Easy · ${difficulties.Medium} Medium · ${difficulties.Hard} Hard</span></div>
        </div>
    `;
}

function roadmapBacklogMatches(metric) {
    const { type, score, difficulty } = roadmapBacklogFilters;
    const metricScore = Number(metric.roadmapScore || 0);
    const scoreMatches = score === 'all' ||
        (score === '90' && metricScore >= 90) ||
        (score === '75' && metricScore >= 75 && metricScore < 90) ||
        (score === '50' && metricScore >= 50 && metricScore < 75) ||
        (score === '0' && metricScore < 50);
    return (type === 'all' || roadmapType(metric) === type) &&
        (difficulty === 'all' || String(metric.ease_of_collection || '').toLowerCase() === difficulty) &&
        scoreMatches;
}

function revealSuggestedRoadmap() {
    isRoadmapIntroActive = false;
    roadmapActiveTab = 'backlog';
    renderRoadmap();
}
