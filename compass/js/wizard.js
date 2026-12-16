// ─── Single-role intro, context profiling, and About/changelog overlays ──────

// ─── Compass needle mouse tracking ───────────────────────────────────────────
(function () {
    function enableMouseTracking(needle) {
        needle.style.animation = 'none';
        document.addEventListener('mousemove', (e) => {
            const rect = needle.closest('svg').getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const angle = Math.atan2(e.clientX - cx, -(e.clientY - cy)) * (180 / Math.PI);
            needle.style.transform = `rotate(${angle}deg)`;
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.compass-needle').forEach(needle => {
            needle.addEventListener('animationend', () => enableMouseTracking(needle), { once: true });
        });
    });
})();

document.querySelectorAll('.welcome-provenance-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const key = tab.dataset.tab;
        const isActive = tab.classList.contains('active');
        document.querySelectorAll('.welcome-provenance-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.welcome-provenance-body').forEach(b => b.classList.add('hidden'));
        if (!isActive) {
            tab.classList.add('active');
            document.querySelector(`.welcome-provenance-body[data-tab="${key}"]`).classList.remove('hidden');
        }
    });
});

// ─── One-time welcome overlay (#myOverlay) ───────────────────────────────────

let modeChosen = false;

// Restore the single supported journey for existing users. A shared URL without
// a role still starts at the intro card.
const saved = localStorage.getItem('clickedMetrics');
const hasShortlist = saved ? JSON.parse(saved).length > 0 : false;
const savedRole = localStorage.getItem('currentRole');
const restoredRole = normalizeRole(savedRole) || (hasShortlist ? ROLE.NEWCOMER : null);
const urlParams = new URLSearchParams(window.location.search);
const sharedUrlWithoutRole = urlParams.toString() && !urlParams.has('role');
if (restoredRole && !sharedUrlWithoutRole) {
    myOverlay.style.display = 'none';
    currentRole = restoredRole;
    persistCurrentRole();
    applyRoleFilterLayout(currentRole);
    modeChosen = false;
}

function dismissOverlay() {
    myOverlay.style.display = 'none';
    if (!modeChosen) {
        if (currentStep !== STEP.EXPLORE) switchToStep(STEP.EXPLORE);
        showExploreStartView();
    }
}

closeOverlayBtn.addEventListener('click', () => {
    dismissOverlay();
});

myOverlay.addEventListener('click', (event) => {
    if (event.target === myOverlay) {
        dismissOverlay();
    }
});

document.getElementById('start-exploring-btn').addEventListener('click', () => {
    myOverlay.style.display = 'none';
    if (currentStep !== STEP.EXPLORE) switchToStep(STEP.EXPLORE);
    showExploreStartView();
});

// ─── Entry panel show/hide (Step 1 right panel) ──────────────────────────────
// The chart stays blurred for the whole entry-panel lifetime (role intro + every
// profiling question) so users see the shape react without a full reveal; the blur
// is only lifted in finishWizard(), via hideExploreStartView().

function showExploreStartView() {
    const entryPanel    = document.getElementById('explore-entry-panel');
    const filtersSection = document.getElementById('explore-filters-section');
    const goCompareBtn  = document.getElementById('btn-go-compare');
    const nextStepBar   = document.querySelector('.next-step-bar');
    const c  = document.getElementById('container');
    const cf = document.getElementById('clear-filters-chart');
    const leftContainer = document.querySelector('.left-container');
    const stepBar = document.getElementById('step-bar');
    if (stepBar) stepBar.style.display = '';
    document.querySelectorAll('.step-btn').forEach(button => button.classList.remove('step-btn--active'));
    if (entryPanel)     entryPanel.style.display     = '';
    if (filtersSection) filtersSection.style.display = 'none';
    if (goCompareBtn)   goCompareBtn.style.display   = 'none';
    if (nextStepBar)    nextStepBar.style.display    = 'none';
    if (c)  c.style.display  = '';
    if (cf) cf.style.display = 'none';
    if (leftContainer)  leftContainer.classList.add('chart-blurred');
    if (noMetricsMessage) noMetricsMessage.style.display = 'none';
    if (reportMissingChartBtn) reportMissingChartBtn.style.display = 'none';
    currentRole = null;
    localStorage.removeItem('currentRole');
    showWizardStep('role-select-step');
    clearAllFilters();
    if (typeof updateStepBar === 'function') updateStepBar();
}

function showContextProfilingScreen() {
    const entryPanel = document.getElementById('explore-entry-panel');
    const filtersSection = document.getElementById('explore-filters-section');
    const leftContainer = document.querySelector('.left-container');
    const nextStepBar = document.querySelector('.next-step-bar');
    if (entryPanel) entryPanel.style.display = '';
    if (filtersSection) filtersSection.style.display = 'none';
    if (leftContainer) leftContainer.classList.add('chart-blurred');
    if (nextStepBar) nextStepBar.style.display = 'none';
    const stepBar = document.getElementById('step-bar');
    if (stepBar) stepBar.style.display = '';
    document.querySelectorAll('.step-btn').forEach(button => button.classList.remove('step-btn--active'));
    const hint = document.getElementById('step-hint');
    const count = document.getElementById('step-metric-count');
    const separator = document.getElementById('step-sep-count');
    if (hint) hint.textContent = 'Profile your context to begin the journey.';
    if (count) count.textContent = '';
    if (separator) separator.style.display = 'none';
}

function hideExploreStartView() {
    const entryPanel    = document.getElementById('explore-entry-panel');
    const filtersSection = document.getElementById('explore-filters-section');
    const goCompareBtn  = document.getElementById('btn-go-compare');
    const nextStepBar   = document.querySelector('.next-step-bar');
    const leftContainer = document.querySelector('.left-container');
    const stepBar = document.getElementById('step-bar');
    if (stepBar) stepBar.style.display = '';
    if (entryPanel)     entryPanel.style.display     = 'none';
    if (filtersSection) filtersSection.style.display = '';
    if (goCompareBtn)   goCompareBtn.style.display   = '';
    if (nextStepBar)    nextStepBar.style.display    = '';
    if (leftContainer)  leftContainer.classList.remove('chart-blurred');
}

// Persist the selected role so a refresh restores its filter layout.
function persistCurrentRole() {
    localStorage.setItem('currentRole', currentRole);
}

// ─── Wizard step sequencer (embedded in the sidepanel, not a modal) ──────────

let currentWizardStepId = 'role-select-step';

function showWizardStep(stepId) {
    document.querySelectorAll('.wizard-step').forEach(el => el.classList.add('hidden'));
    const stepEl = document.getElementById(stepId);
    stepEl.classList.remove('hidden');
    currentWizardStepId = stepId;
}

// Kept for the dormant company/framework and import flows.
function finishWizard() {
    logEvent(TELEMETRY.WIZARD_COMPLETED, { role: currentRole });
    modeChosen = true;
    hideExploreStartView();
    applyRoleFilterLayout(currentRole);
    filterData();
    if (currentRole !== ROLE.NEWCOMER && typeof restoreShortlistFromUrl === 'function') {
        restoreShortlistFromUrl();
    }
}

// ─── Entry role selection ────────────────────────────────────────────────────

document.querySelectorAll('.role-select-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        currentRole = normalizeRole(this.dataset.role);
        if (!currentRole) return;
        if (typeof resetCompareToEmpty === 'function') resetCompareToEmpty();
        logEvent(TELEMETRY.WIZARD_STARTED, { role: currentRole });
        persistCurrentRole();
        startContextProfiling();
    });
});

// ─── Context profiling wizard and ranked candidates ─────────────────────────

const CONTEXT_PROFILE_UNSURE_VALUE = 'Not sure';

function contextProfileUnsureOption(description) {
    return {
        value: CONTEXT_PROFILE_UNSURE_VALUE,
        label: 'Not sure yet',
        description
    };
}

const CONTEXT_PROFILE_QUESTIONS = [
    {
        key: 'goal',
        title: 'What do you most want to improve?',
        options: [
            { value: 'Developer Experience', label: 'Developer Experience', description: 'Metrics about developer well-being, satisfaction, flow/focus, and tooling friction.' },
            { value: 'Product Excellence', label: 'Product Excellence', description: 'Metrics about software quality, reliability, and user-facing outcomes.' },
            { value: 'Organizational Effectiveness', label: 'Organizational Effectiveness', description: 'Metrics about delivery throughput, business outcomes, and resource efficiency.' },
            { value: CONTEXT_PROFILE_UNSURE_VALUE, label: 'No specific goal, show all metrics.', description: '' }
        ]
    },
    {
        key: 'friction',
        title: 'Where do you experience most friction today?',
        helperText: 'Pick up to three, most important first.',
        options: [
            { value: 'Process', label: 'Process', description: 'Planning, handoffs, approvals, and how work gets agreed' },
            { value: 'Developer Enablement', label: 'Developer enablement', description: 'Tooling, documentation, onboarding, and support' },
            { value: 'Quality', label: 'Quality', description: 'Defects, testing, and confidence in changes' },
            { value: 'System', label: 'System', description: 'Builds, CI/CD, environments, and performance' },
            { value: 'Team', label: 'Team', description: 'Collaboration, communication, and sustainable working' },
            { value: 'Output', label: 'Output', description: 'Delivery speed and the amount of work completed' },
            { value: 'Business', label: 'Business', description: 'Value, efficiency, and organizational outcomes' },
            { value: 'Customer', label: 'Customer', description: 'User experience, adoption, and reported issues' },
            { value: CONTEXT_PROFILE_UNSURE_VALUE, label: 'No specific friction area, show all metrics', description: '' }
        ]
    },
    {
        key: 'bandwidth',
        title: 'How much time can you give this each month?',
        options: [
            ...BANDWIDTH_TIERS.map(({ key, label, description }) => ({
                value: key,
                label,
                description
            })),
            contextProfileUnsureOption('Assume about one day')
        ]
    },
    {
        key: 'techLevel',
        title: 'How much setup are you willing to take on?',
        options: [
            { value: 'Low', label: 'Nothing to configure', description: 'It has to work with what we already have' },
            { value: 'Partial', label: 'Some wiring', description: 'We can connect an API or run a script' },
            { value: 'High', label: 'Whatever it takes', description: 'We can build and maintain integrations and pipelines' },
            contextProfileUnsureOption("Don't rule anything out")
        ]
    },
    {
        key: 'teamIntrusion',
        title: 'How much can you ask of your developers?',
        options: [
            { value: 'Passive Only', label: 'Nothing at all', description: 'Everything is collected automatically in the background' },
            { value: 'Light Participation', label: 'A few minutes now and then', description: 'A short survey or a quick poll every so often' },
            { value: 'Active Collaboration', label: 'Regular input', description: 'Interviews, retrospectives, or ongoing self-reporting' },
            contextProfileUnsureOption("Don't rule anything out")
        ]
    },
    {
        key: 'aiFocus',
        title: "What do you want to know about AI's effect on your team?",
        options: [
            { value: 'Impact', label: "Whether it's improving delivery", description: 'Output, speed, and quality since AI tooling arrived', categories: ['Impact'] },
            { value: 'Utilization', label: "How much it's actually used", description: 'Adoption and usage across the team', categories: ['Utilization'] },
            { value: 'Cost', label: 'What it costs', description: 'Spend per developer and return on it', categories: ['Cost'] },
            { value: 'All of it', label: 'All of it', description: "Any metric about AI's role in the team", categories: ['Impact', 'Utilization', 'Cost'] },
            { value: 'Not measuring AI yet', label: "We're not measuring AI yet", description: 'Skip this', categories: [] }
        ]
    },
    {
        key: 'releaseFrequency',
        title: 'How often do you release to users?',
        options: [
            { value: 'Several times a week or more', label: 'Several times a week or more', description: 'Continuous delivery, releases as work completes' },
            { value: 'About weekly', label: 'About weekly', description: 'A regular release cadence' },
            { value: 'About monthly', label: 'About monthly', description: 'Planned releases on a cycle' },
            { value: 'Less often, or on request', label: 'Less often, or on request', description: 'Infrequent or customer-triggered releases' },
            contextProfileUnsureOption("Don't match on release cadence")
        ]
    }
];

function createContextProfileAnswers() {
    return {
        goal: '',
        friction: [],
        bandwidth: '',
        techLevel: '',
        teamIntrusion: '',
        aiFocus: '',
        releaseFrequency: ''
    };
}

let contextProfilingState = { questionIndex: 0, answers: createContextProfileAnswers() };
let completedContextProfileAnswers = null;
let contextProfilingStarted = false;

function saveCompletedContextProfile() {
    completedContextProfileAnswers = Object.fromEntries(
        Object.entries(contextProfilingState.answers).map(([key, value]) => [
            key,
            Array.isArray(value) ? [...value] : value
        ])
    );
    if (typeof applyBenchmarkContext === 'function') {
        applyBenchmarkContext();
    } else if (typeof updateBenchmarkContextAction === 'function') {
        updateBenchmarkContextAction();
    }
}
let contextRankingResults = [];
let contextExcludedResults = [];
let contextGateCollectionStatus = { qualitative: 'none', quantitative: 'none' };

function contextMetricField(metric, ...keys) {
    for (const key of keys) {
        if (metric[key] !== undefined && metric[key] !== null) return metric[key];
    }
    return '';
}

function getContextCardsortGroup(metric, parentById) {
    const explicitGroup = contextMetricField(
        metric,
        'cardsortGroup',
        'Cardsort Group',
        'cardsort_group'
    );
    if (explicitGroup) return explicitGroup;

    const resolveParentGroup = sourceMetric => {
        let parent = sourceMetric.parent != null
            ? parentById.get(String(sourceMetric.parent))
            : null;
        while (parent) {
            if (String(parent.parent) === '9999') return parent.name || '';
            parent = parentById.get(String(parent.parent));
        }
        return '';
    };

    const group = resolveParentGroup(metric);
    if (group) return group;
    const catalogMetric = parentById.get(String(metric.id));
    return catalogMetric && catalogMetric !== metric
        ? resolveParentGroup(catalogMetric)
        : '';
}

function contextFrictionSelections(value) {
    const selections = Array.isArray(value) ? value : value ? [value] : [];
    return selections
        .filter(selection => selection && selection !== CONTEXT_PROFILE_UNSURE_VALUE)
        .slice(0, 3);
}

const CONTEXT_PREREQUISITE_GATES = [
    {
        field: 'tech_level',
        answerKey: 'techLevel',
        label: CONTEXT_PROFILE_QUESTION_LABELS.techLevel,
        levels: ['Low', 'Partial', 'High']
    },
    {
        field: 'team_intrusion',
        answerKey: 'teamIntrusion',
        label: CONTEXT_PROFILE_QUESTION_LABELS.teamIntrusion,
        levels: ['Passive Only', 'Light Participation', 'Active Collaboration']
    }
];

const CONTEXT_PREREQUISITE_FAILURE_LABEL = 'Prerequisites not met';

function getContextProfileAnswerLabel(answerKey, value) {
    const question = CONTEXT_PROFILE_QUESTIONS.find(item => item.key === answerKey);
    const option = question?.options.find(item => item.value === value);
    return option?.label || value;
}

function formatContextPrerequisiteGateFailure(failure) {
    const required = String(failure.required).toLowerCase();
    const selected = String(failure.selected).toLowerCase();
    return `${escapeContextHtml(failure.label)}: needs <em>${escapeContextHtml(required)}</em>, you chose <em>${escapeContextHtml(selected)}</em>`;
}

function getContextPrerequisiteGateFailures(metric, answers) {
    const catalogMetric = originalData.find(item => String(item.id) === String(metric.id));
    const prerequisites = catalogMetric?.prerequisites || metric.prerequisites || {};

    return CONTEXT_PREREQUISITE_GATES.flatMap(gate => {
        const required = prerequisites[gate.field];
        const selected = answers[gate.answerKey];
        const requiredLevel = gate.levels.indexOf(required);
        const selectedLevel = gate.levels.indexOf(selected);

        return requiredLevel >= 0 && selectedLevel >= 0 && requiredLevel > selectedLevel
            ? [{
                answerKey: gate.answerKey,
                label: gate.label,
                required: getContextProfileAnswerLabel(gate.answerKey, required),
                selected: getContextProfileAnswerLabel(gate.answerKey, selected)
            }]
            : [];
    });
}

function getContextPrerequisiteFailures(metric, answers) {
    return getContextPrerequisiteGateFailures(metric, answers);
}

function getContextGateRemainingMetricCount(answerKey, value) {
    const answers = { ...contextProfilingState.answers, [answerKey]: value };
    return originalData.filter(metric =>
        metric.type && getContextPrerequisiteFailures(metric, answers).length === 0
    ).length;
}

function getExploreContextGateFailureDetails(metric) {
    if (currentRole !== ROLE.NEWCOMER || !hasCompletedContextProfile()) return [];
    const answers = completedContextProfileAnswers || contextProfilingState.answers;
    return getContextPrerequisiteGateFailures(metric, answers);
}

function contextBandwidthScore(bandwidth, ease) {
    const normalizedEase = String(ease).toLowerCase();

    if (bandwidth === '4h') {
        if (normalizedEase === 'easy') return 10;
        if (normalizedEase === 'moderate') return 2;
        return 0;
    }

    if (bandwidth === '8h') {
        if (normalizedEase === 'easy') return 10;
        if (normalizedEase === 'moderate') return 3;
        return 0;
    }

    if (bandwidth === '24h') {
        if (normalizedEase === 'moderate') return 10;
        if (normalizedEase === 'easy') return 8;
        if (normalizedEase === 'complex') return 2;
        return 0;
    }

    if (bandwidth === '40h') {
        if (normalizedEase === 'complex' || normalizedEase === 'hard') return 10;
        if (normalizedEase === 'moderate') return 8;
        if (normalizedEase === 'easy') return 6;
    }
    return 0;
}

function scoreContextMetric(metric, answers, parentById) {
    const outcomeGoal = contextMetricField(
        metric,
        'outcomeGoals',
        'Outcome Goals',
        'outcome_goals'
    );
    const cardsortGroup = getContextCardsortGroup(metric, parentById);
    const ease = contextMetricField(
        metric,
        'easeOfCollection',
        'Ease of Collection',
        'ease_of_collection'
    );
    const frictionSelections = contextFrictionSelections(answers.friction);
    const frictionRankIndex = frictionSelections.indexOf(cardsortGroup);
    const frictionRank = frictionRankIndex >= 0 ? frictionRankIndex + 1 : null;
    const frictionPoints = frictionRank ? [35, 20, 10][frictionRankIndex] : 0;
    const breakdown = {
        goal: outcomeGoal === answers.goal ? 45 : 0,
        friction: frictionPoints,
        bandwidth: contextBandwidthScore(answers.bandwidth, ease),
        consensus: Math.min(10, Math.round((Number(metric.value) || 0) / 3))
    };

    return {
        metric,
        outcomeGoal,
        cardsortGroup,
        ease,
        frictionRank,
        frictionMatch: frictionRank ? frictionSelections[frictionRankIndex] : '',
        breakdown,
        total: Object.values(breakdown).reduce((sum, value) => sum + value, 0)
    };
}

function getContextMetricCandidates() {
    return originalData.filter(metric =>
        Boolean(contextMetricField(
            metric,
            'dataCollectionType',
            'Data Collection Type',
            'data_collection_type',
            'type'
        )) ||
        metric.description ||
        metric.value !== undefined
    );
}

function getContextGateCollectionStatus(candidates = getContextMetricCandidates()) {
    return Object.fromEntries(['qualitative', 'quantitative'].map(type => {
        const typeCandidates = candidates.filter(metric =>
            String(contextMetricField(
                metric,
                'dataCollectionType',
                'Data Collection Type',
                'data_collection_type',
                'type'
            )).toLowerCase() === type
        );
        const survivingCount = typeCandidates.filter(metric =>
            getContextPrerequisiteFailures(metric, contextProfilingState.answers).length === 0
        ).length;

        return [
            type,
            typeCandidates.length === 0
                ? 'none'
                : survivingCount === 0
                    ? 'gated'
                    : 'available'
        ];
    }));
}

function rankContextMetrics() {
    const answers = contextProfilingState.answers;
    const parentById = new Map(originalData.map(item => [String(item.id), item]));
    const candidates = getContextMetricCandidates();

    return candidates
        .filter(metric => contextMetricField(
            metric,
            'dataCollectionType',
            'Data Collection Type',
            'data_collection_type',
            'type'
        ))
        .filter(metric => getContextPrerequisiteFailures(metric, answers).length === 0)
        .map(metric => scoreContextMetric(metric, answers, parentById))
        .sort((left, right) =>
            right.total - left.total ||
            (Number(right.metric.value) || 0) - (Number(left.metric.value) || 0) ||
            String(left.metric.name).localeCompare(String(right.metric.name))
        );
}

function getContextExcludedMetrics() {
    const answers = contextProfilingState.answers;
    const candidates = getContextMetricCandidates();

    return candidates
        .map(metric => {
            const hasCollectionType = Boolean(contextMetricField(
                metric,
                'dataCollectionType',
                'Data Collection Type',
                'data_collection_type',
                'type'
            ));
            if (!hasCollectionType) {
                return {
                    metric,
                    reason: 'Unclassified',
                    reasonDetail: 'Missing qualitative/quantitative classification in catalog.'
                };
            }

            const prerequisiteFailures = getContextPrerequisiteFailures(metric, answers);
            if (prerequisiteFailures.length > 0) {
                return {
                    metric,
                    reason: CONTEXT_PREREQUISITE_FAILURE_LABEL,
                    prerequisiteFailures
                };
            }

            return null;
        })
        .filter(Boolean);
}

function escapeContextHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}

function contextCollectionLabel(type) {
    return {
        qualitative: 'Qualitative',
        quantitative: 'Quantitative',
        both: 'Qual + Quant'
    }[type] || type || 'Unknown type';
}

function contextCollectionIcon(type) {
    return {
        qualitative: '📋',
        quantitative: '⚙️',
        both: '📋⚙️'
    }[String(type).toLowerCase()] || '';
}

function startContextProfiling() {
    if (currentRole !== ROLE.NEWCOMER) return;
    contextProfilingStarted = true;
    if (typeof resetRoadmapState === 'function') resetRoadmapState();
    completedContextProfileAnswers = null;
    contextRankingResults = [];
    contextExcludedResults = [];
    contextGateCollectionStatus = { qualitative: 'none', quantitative: 'none' };
    contextProfilingState = { questionIndex: 0, answers: createContextProfileAnswers() };
    showContextGateExcludedMetrics = false;
    if (typeof renderSuggestedMetrics === 'function') renderSuggestedMetrics();
    if (typeof updateStepBar === 'function') updateStepBar();
    if (currentStep !== STEP.EXPLORE) {
        switchToStep(STEP.EXPLORE, { allowProfilingReturn: true });
    }
    showContextProfilingScreen();
    document.getElementById('context-profiling-question').innerHTML = '';
    showWizardStep('context-profiling-step');
    renderContextProfilingQuestion();
}

function renderContextProfilingQuestion() {
    const question = CONTEXT_PROFILE_QUESTIONS[contextProfilingState.questionIndex];
    const selected = contextProfilingState.answers[question.key];
    const isFrictionQuestion = question.key === 'friction';
    const selectedValues = Array.isArray(selected) ? selected : selected ? [selected] : [];
    const selectedFrictionCount = selectedValues.filter(value =>
        value !== CONTEXT_PROFILE_UNSURE_VALUE
    ).length;
    const questionElement = document.getElementById('context-profiling-question');

    document.getElementById('context-profiling-progress').textContent =
        `Question ${contextProfilingState.questionIndex + 1} of ${CONTEXT_PROFILE_QUESTIONS.length}`;
    document.getElementById('context-profiling-next-btn').style.display =
        isFrictionQuestion && selectedValues.length > 0 ? '' : 'none';
    document.getElementById('context-profiling-back-btn').disabled = false;

    questionElement.innerHTML = `
        <h2>${escapeContextHtml(question.title)}</h2>
        ${question.helperText ? `<p class="context-profile-question-hint">${escapeContextHtml(question.helperText)}</p>` : ''}
        <div class="wizard-options${question.key === 'friction' ? ' context-profile-options--friction' : ''}${question.key === 'friction' && question.options.length % 2 === 1 ? ' context-profile-options--odd' : ''}">
            ${question.options.map(option => {
                const value = typeof option === 'string' ? option : option.value;
                const label = typeof option === 'string' ? option : option.label;
                const description = typeof option === 'string' ? '' : option.description;
                const isSelected = selectedValues.includes(value);
                const selectionRank = isFrictionQuestion && isSelected && value !== CONTEXT_PROFILE_UNSURE_VALUE
                    ? selectedValues.filter(item => item !== CONTEXT_PROFILE_UNSURE_VALUE).indexOf(value) + 1
                    : 0;
                const isDisabled = isFrictionQuestion &&
                    selectedFrictionCount >= 3 &&
                    !isSelected &&
                    value !== CONTEXT_PROFILE_UNSURE_VALUE;
                const gateCount = ['techLevel', 'teamIntrusion'].includes(question.key)
                    ? getContextGateRemainingMetricCount(question.key, value)
                    : null;
                return `
                <button type="button" class="wizard-option-btn context-profile-option${isSelected ? ' active' : ''}" data-context-answer="${escapeContextHtml(value)}"${isFrictionQuestion ? ` aria-pressed="${isSelected}"` : ''}${isDisabled ? ' disabled' : ''}>
                    ${selectionRank ? `<span class="context-profile-option-rank" aria-label="Priority ${selectionRank}">${selectionRank}</span>` : ''}
                    <span class="context-profile-option-content">
                        <strong>${escapeContextHtml(label)}</strong>
                        ${description ? `<span>${escapeContextHtml(description)}</span>` : ''}
                    </span>
                    ${gateCount !== null ? `<span class="wizard-option-count">${gateCount} remain</span>` : ''}
                </button>
                `;
            }).join('')}
        </div>
    `;

    questionElement.querySelectorAll('[data-context-answer]').forEach(button => {
        button.addEventListener('click', () => {
            const value = button.dataset.contextAnswer;
            if (isFrictionQuestion) {
                const current = contextProfilingState.answers.friction;
                const selections = Array.isArray(current) ? [...current] : current ? [current] : [];
                if (value === CONTEXT_PROFILE_UNSURE_VALUE) {
                    contextProfilingState.answers.friction = [CONTEXT_PROFILE_UNSURE_VALUE];
                } else if (selections.includes(value)) {
                    contextProfilingState.answers.friction = selections.filter(item => item !== value);
                } else {
                    const selectedAreas = selections.filter(item => item !== CONTEXT_PROFILE_UNSURE_VALUE);
                    if (selectedAreas.length >= 3) return;
                    contextProfilingState.answers.friction = [...selectedAreas, value];
                }
                renderContextProfilingQuestion();
                return;
            }
            contextProfilingState.answers[question.key] = value;
            button.classList.add('active');
            nextContextProfilingQuestion();
        });
    });
}

function nextContextProfilingQuestion() {
    const question = CONTEXT_PROFILE_QUESTIONS[contextProfilingState.questionIndex];
    const answer = contextProfilingState.answers[question.key];
    if (Array.isArray(answer) ? answer.length === 0 : !answer) return;

    if (contextProfilingState.questionIndex === CONTEXT_PROFILE_QUESTIONS.length - 1) {
        completeContextProfiling();
        return;
    }

    contextProfilingState.questionIndex += 1;
    renderContextProfilingQuestion();
}

function previousContextProfilingQuestion() {
    if (contextProfilingState.questionIndex === 0) {
        showContextProfilingScreen();
        showWizardStep('role-select-step');
        return;
    }

    contextProfilingState.questionIndex -= 1;
    renderContextProfilingQuestion();
}

function editContextProfile(questionKey = '') {
    if (currentRole !== ROLE.NEWCOMER || !hasCompletedContextProfile()) return;

    const answers = completedContextProfileAnswers || contextProfilingState.answers;
    const questionIndex = questionKey
        ? CONTEXT_PROFILE_QUESTIONS.findIndex(question => question.key === questionKey)
        : 0;
    contextProfilingState = {
        questionIndex: questionIndex >= 0 ? questionIndex : 0,
        answers: Object.fromEntries(Object.entries(answers).map(([key, value]) => [
            key,
            Array.isArray(value) ? [...value] : value
        ]))
    };
    contextProfilingStarted = true;
    showContextProfilingScreen();
    document.getElementById('context-profiling-question').innerHTML = '';
    showWizardStep('context-profiling-step');
    renderContextProfilingQuestion();
}

function completeContextProfiling() {
    saveCompletedContextProfile();
    contextProfilingStarted = false;
    renderContextRanking();
    showContextGateExcludedMetrics = false;
    if (typeof restoreShortlistFromUrl === 'function') restoreShortlistFromUrl();
    modeChosen = true;
    applyRoleFilterLayout(currentRole);
    hideExploreStartView();
    switchToStep(STEP.EXPLORE);
}

function renderContextRanking() {
    contextGateCollectionStatus = getContextGateCollectionStatus();
    const rankedMetrics = rankContextMetrics();
    contextExcludedResults = getContextExcludedMetrics();
    contextRankingResults = rankedMetrics.map(item => ({
        metric: { ...item.metric, roadmapScore: item.total },
        breakdown: item.breakdown,
        outcomeGoal: item.outcomeGoal,
        cardsortGroup: item.cardsortGroup,
        frictionRank: item.frictionRank,
        frictionMatch: item.frictionMatch,
        ease: item.ease,
        collectionType: item.collectionType
    }));
    if (typeof renderSuggestedMetrics === 'function') renderSuggestedMetrics(true);
}

function restartContextProfiling() {
    completedContextProfileAnswers = null;
    contextRankingResults = [];
    contextExcludedResults = [];
    contextGateCollectionStatus = { qualitative: 'none', quantitative: 'none' };
    currentRole = ROLE.NEWCOMER;
    persistCurrentRole();
    startContextProfiling();
}

document.getElementById('context-profiling-next-btn').addEventListener('click', nextContextProfilingQuestion);
document.getElementById('context-profiling-back-btn').addEventListener('click', previousContextProfilingQuestion);
document.getElementById('context-gate-edit-profile')?.addEventListener('click', event => {
    event.preventDefault();
    const why = document.getElementById('context-gate-why');
    const whyToggle = document.getElementById('context-gate-why-toggle');
    if (why) why.hidden = true;
    if (whyToggle) whyToggle.setAttribute('aria-expanded', 'false');
    editContextProfile();
});

// BEGIN TEMPORARY PROFILING PROTOTYPING SHORTCUTS
(() => {
    const navigation = document.querySelector('#context-profiling-step .wizard-nav');
    if (!navigation) return;

    const actions = document.createElement('div');
    actions.className = 'wizard-nav';

    const randomizeButton = document.createElement('button');
    randomizeButton.className = 'wizard-back-btn';
    randomizeButton.type = 'button';
    randomizeButton.textContent = 'Randomize';
    randomizeButton.addEventListener('click', () => {
        const answers = createContextProfileAnswers();
        CONTEXT_PROFILE_QUESTIONS.forEach(question => {
            const options = question.options.map(option =>
                typeof option === 'string' ? option : option.value
            );
            if (question.key === 'friction') {
                if (Math.random() < 1 / options.length) {
                    answers.friction = [CONTEXT_PROFILE_UNSURE_VALUE];
                    return;
                }

                const frictionOptions = options.filter(value => value !== CONTEXT_PROFILE_UNSURE_VALUE);
                for (let index = frictionOptions.length - 1; index > 0; index--) {
                    const swapIndex = Math.floor(Math.random() * (index + 1));
                    [frictionOptions[index], frictionOptions[swapIndex]] =
                        [frictionOptions[swapIndex], frictionOptions[index]];
                }
                const selectionCount = 1 + Math.floor(Math.random() * Math.min(3, frictionOptions.length));
                answers.friction = frictionOptions.slice(0, selectionCount);
                return;
            }

            const answer = options[Math.floor(Math.random() * options.length)];
            answers[question.key] = answer;
        });
        contextProfilingState = { questionIndex: 0, answers };
        completeContextProfiling();
    });

    actions.append(randomizeButton);
    navigation.after(actions);
})();
// END TEMPORARY PROFILING PROTOTYPING SHORTCUTS

// ─── Go-back links (shared across role/start-choice/question/company-list steps) ─

document.querySelectorAll('.go-back-btn').forEach(button => {
    button.addEventListener('click', function () {
        const targetStep = this.dataset.targetStep;
        if (targetStep) showWizardStep(targetStep);
    });
});

// ─── About overlay ────────────────────────────────────────────────────────────

const aboutOverlay = document.getElementById('aboutOverlay');

function openAbout() {
    aboutOverlay.style.display = 'flex';
}

function closeAbout() {
    aboutOverlay.style.display = 'none';
}

document.getElementById('openAboutBtnFooter').addEventListener('click', (e) => {
    e.preventDefault();
    openAbout();
});

document.getElementById('closeAboutBtn').addEventListener('click', closeAbout);

aboutOverlay.addEventListener('click', (e) => {
    if (e.target === aboutOverlay) closeAbout();
});

// ─── Changelog ────────────────────────────────────────────────────────────────

const changelogOverlay = document.getElementById('changelogOverlay');

function openChangelog() {
    changelogOverlay.style.display = 'flex';
}

function closeChangelog() {
    changelogOverlay.style.display = 'none';
}

['openChangelogBtnFooter', 'openChangelogBtnOverlay'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', (e) => { e.preventDefault(); openChangelog(); });
});

document.getElementById('closeChangelogBtn').addEventListener('click', closeChangelog);

changelogOverlay.addEventListener('click', (e) => {
    if (e.target === changelogOverlay) closeChangelog();
});

// ─── Ranking help overlay ─────────────────────────────────────────────────────

const rankingHelpOverlay = document.getElementById('rankingHelpOverlay');

function openRankingHelp() {
    rankingHelpOverlay.style.display = 'flex';
}

function closeRankingHelp() {
    rankingHelpOverlay.style.display = 'none';
}

document.addEventListener('click', event => {
    if (event.target.closest('[data-ranking-help-open]')) openRankingHelp();
});

document.getElementById('closeRankingHelpBtn').addEventListener('click', closeRankingHelp);

rankingHelpOverlay.addEventListener('click', event => {
    if (event.target === rankingHelpOverlay) closeRankingHelp();
});

// ─── Start from an existing selection: my own company (inline sidepanel step) ─
// This pre-fills the shortlist — it's "I already track some of these", not a
// benchmark/comparison, so unlike the benchmark step below it doesn't touch
// filters or Step 2's compare preset beyond pre-selecting the company filter.

function populateExistingSelectionStep() {
    const select = document.getElementById('predefined-company-select');
    select.innerHTML = '<option value="">Select your company…</option>';
    const companies = new Set();
    originalData.forEach(item => {
        if (!Array.isArray(item.company)) return;
        item.company.forEach(c => { if (c.name) companies.add(c.name.trim()); });
    });
    [...companies].sort((a, b) => a.localeCompare(b)).forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        select.appendChild(opt);
    });
    document.getElementById('predefined-company-info').textContent = '';
    document.getElementById('predefined-company-load-btn').disabled = true;
    document.getElementById('predefined-import-info').textContent = '';
    document.getElementById('predefined-import-btn').disabled = true;
    document.getElementById('predefined-import-file').value = '';
    _predefinedImportCandidates = [];
}

document.getElementById('predefined-company-select').addEventListener('change', function () {
    const name = this.value;
    const infoEl  = document.getElementById('predefined-company-info');
    const loadBtn = document.getElementById('predefined-company-load-btn');
    if (!name) { infoEl.textContent = ''; loadBtn.disabled = true; return; }
    const metrics = originalData.filter(m =>
        Array.isArray(m.company) && m.company.some(c => c.name === name)
    );
    infoEl.textContent = `${metrics.length} metric${metrics.length !== 1 ? 's' : ''} tracked by ${name}`;
    loadBtn.disabled = metrics.length === 0;
});

document.getElementById('predefined-company-load-btn').addEventListener('click', () => {
    const name = document.getElementById('predefined-company-select').value;
    if (!name) return;
    const companyMetrics = originalData.filter(m => Array.isArray(m.company) && m.company.some(c => c.name === name));
    logEvent(TELEMETRY.PREDEFINED_COMPANY_LOADED, { company: name, metricCount: companyMetrics.length, role: currentRole });
    companyMetrics.forEach(m => addClickedMetric(m, 'capturing', 'company'));
    clearAllFilters();

    // Pre-select the company in the Step 1 filter (mirrors the company-dropdown change handler)
    const companyDd = document.getElementById('company-dropdown');
    if (companyDd) {
        companyDd.value = name;
        applySpecificFilter('specificCompany', name);
        resetOtherSourceFilters('specificCompany');
        const size = typeof getCompanySizeForCompany === 'function' ? getCompanySizeForCompany(name) : null;
        if (size) applySpecificFilter('companySize', size, 'companySize');
        if (typeof applyLogoBg === 'function') applyLogoBg(companyDd, 'company', name);
    }
    finishWizard();
});

// ─── Benchmark against a company or framework (inline sidepanel step) ───────
// View/compare only — must never touch the shortlist, unlike the step above.

function populateBenchmarkStep() {
    populateBenchmarkCompanySelect();
    populateBenchmarkFrameworkSelect();
}

function populateBenchmarkCompanySelect() {
    const select = document.getElementById('benchmark-company-select');
    select.innerHTML = '<option value="">Select a company…</option>';
    const companies = new Set();
    originalData.forEach(item => {
        if (!Array.isArray(item.company)) return;
        item.company.forEach(c => { if (c.name) companies.add(c.name.trim()); });
    });
    [...companies].sort((a, b) => a.localeCompare(b)).forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        select.appendChild(opt);
    });
    document.getElementById('benchmark-company-info').textContent = '';
    document.getElementById('benchmark-company-btn').disabled = true;
}

document.getElementById('benchmark-company-select').addEventListener('change', function () {
    const name = this.value;
    const infoEl = document.getElementById('benchmark-company-info');
    const btn = document.getElementById('benchmark-company-btn');
    if (!name) { infoEl.textContent = ''; btn.disabled = true; return; }
    const metrics = originalData.filter(m => Array.isArray(m.company) && m.company.some(c => c.name === name));
    infoEl.textContent = `${metrics.length} metric${metrics.length !== 1 ? 's' : ''} tracked by ${name}`;
    btn.disabled = metrics.length === 0;
});

document.getElementById('benchmark-company-btn').addEventListener('click', () => {
    const name = document.getElementById('benchmark-company-select').value;
    if (!name) return;
    const companyMetrics = originalData.filter(m => Array.isArray(m.company) && m.company.some(c => c.name === name));
    logEvent(TELEMETRY.PREDEFINED_COMPANY_LOADED, { company: name, metricCount: companyMetrics.length, role: currentRole, mode: 'benchmark' });
    clearAllFilters();

    // Pre-select the company in the Step 1 filter (mirrors the company-dropdown change handler)
    const companyDd = document.getElementById('company-dropdown');
    if (companyDd) {
        companyDd.value = name;
        applySpecificFilter('specificCompany', name);
        resetOtherSourceFilters('specificCompany');
        const size = typeof getCompanySizeForCompany === 'function' ? getCompanySizeForCompany(name) : null;
        if (size) applySpecificFilter('companySize', size, 'companySize');
        if (typeof applyLogoBg === 'function') applyLogoBg(companyDd, 'company', name);
    }
    finishWizard();

    // Pre-configure Step 2: My Shortlist (left) vs the selected company (right)
    if (typeof applyComparePreset === 'function') {
        applyComparePreset('shortlist', 'shortlist', 'company', name);
    }
});

function populateBenchmarkFrameworkSelect() {
    const select = document.getElementById('benchmark-framework-select');
    select.innerHTML = '<option value="">Select a framework…</option>';
    const frameworks = new Set();
    originalData.forEach(item => {
        if (!Array.isArray(item.research)) return;
        item.research.forEach(r => { if (r.name && r.name.toLowerCase().includes('framework')) frameworks.add(r.name.trim()); });
    });
    [...frameworks].sort((a, b) => a.localeCompare(b)).forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name.replace(/\s*Framework\s*$/i, '');
        select.appendChild(opt);
    });
    document.getElementById('benchmark-framework-info').textContent = '';
    document.getElementById('benchmark-framework-btn').disabled = true;
}

document.getElementById('benchmark-framework-select').addEventListener('change', function () {
    const name = this.value;
    const infoEl = document.getElementById('benchmark-framework-info');
    const btn = document.getElementById('benchmark-framework-btn');
    if (!name) { infoEl.textContent = ''; btn.disabled = true; return; }
    const metrics = originalData.filter(m => Array.isArray(m.research) && m.research.some(r => r.name === name));
    infoEl.textContent = `${metrics.length} metric${metrics.length !== 1 ? 's' : ''} in ${name.replace(/\s*Framework\s*$/i, '')}`;
    btn.disabled = metrics.length === 0;
});

document.getElementById('benchmark-framework-btn').addEventListener('click', () => {
    const name = document.getElementById('benchmark-framework-select').value;
    if (!name) return;
    const frameworkMetrics = originalData.filter(m => Array.isArray(m.research) && m.research.some(r => r.name === name));
    logEvent(TELEMETRY.PREDEFINED_FRAMEWORK_LOADED, { framework: name, metricCount: frameworkMetrics.length, role: currentRole });
    clearAllFilters();

    // Pre-select the framework in the Step 1 filter (mirrors the research-dropdown change handler)
    const frameworkDd = document.getElementById('research-dropdown');
    if (frameworkDd) {
        frameworkDd.value = name;
        applySpecificFilter('specificFramework', name);
        resetOtherSourceFilters('specificFramework');
    }
    finishWizard();

    // Pre-configure Step 2: My Shortlist (left) vs selected framework (right)
    if (typeof applyComparePreset === 'function') {
        applyComparePreset('shortlist', 'shortlist', 'framework', name);
    }
});

// ─── Import a previous export (part of the "existing selection" step) ───────

let _predefinedImportCandidates = [];

document.getElementById('predefined-import-file').addEventListener('change', function () {
    const infoEl    = document.getElementById('predefined-import-info');
    const importBtn = document.getElementById('predefined-import-btn');
    _predefinedImportCandidates = [];
    importBtn.disabled = true;
    const file = this.files[0];
    if (!file) { infoEl.textContent = ''; return; }
    const reader = new FileReader();
    reader.onload = function (e) {
        let parsed;
        try { parsed = JSON.parse(e.target.result); }
        catch (_) { infoEl.textContent = 'Invalid JSON file.'; return; }
        if (parsed.schema_version !== 1 || !Array.isArray(parsed.metrics)) {
            infoEl.textContent = 'Unrecognised format (expected a version 1 DevEx Compass export).';
            return;
        }
        let skipped = 0;
        const candidates = [];
        parsed.metrics.forEach(entry => {
            const full = originalData.find(m => m.id === entry.id);
            if (!full) { skipped++; return; }
            const status = (entry.collectionStatus === 'capturing' || entry.collectionStatus === 'planning')
                ? entry.collectionStatus : 'planning';
            candidates.push({ metric: full, status });
        });
        if (candidates.length === 0) {
            infoEl.textContent = skipped > 0
                ? `No importable metrics found (${skipped} not in current dataset).`
                : 'No metrics found in file.';
            return;
        }
        _predefinedImportCandidates = candidates;
        const note = skipped > 0 ? ` (${skipped} not found in current dataset)` : '';
        infoEl.textContent = `Ready to import ${candidates.length} metric${candidates.length !== 1 ? 's' : ''}${note}.`;
        importBtn.disabled = false;
    };
    reader.readAsText(file);
});

document.getElementById('predefined-import-btn').addEventListener('click', () => {
    if (_predefinedImportCandidates.length === 0) return;
    logEvent(TELEMETRY.IMPORT_JSON, { importedCount: _predefinedImportCandidates.length, role: currentRole });
    _predefinedImportCandidates.forEach(({ metric, status }) => addClickedMetric(metric, status, 'import'));
    clearAllFilters();
    finishWizard();
});
