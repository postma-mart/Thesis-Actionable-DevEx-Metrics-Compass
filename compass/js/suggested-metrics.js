// ─── Step 1 suggested metrics ────────────────────────────────────────────────

const SUGGESTED_METRICS_PAGE_SIZE = 10;
const SUGGESTED_AI_METRICS_PAGE_SIZE = 5;
let suggestedMetricsVisibleCount = SUGGESTED_METRICS_PAGE_SIZE;
let suggestedAiMetricsVisibleCount = SUGGESTED_AI_METRICS_PAGE_SIZE;
let suggestedMetricsRankingKey = '';
let suggestedMetricsExpanded = false;
let suggestedMetricsActiveTab = 'profile';

function updateSuggestedMetricsShowMoreVisibility() {
    const list = document.getElementById('suggested-metrics-list');
    if (!list || !list.clientHeight) return;

    const listBounds = list.getBoundingClientRect();
    list.querySelectorAll('.suggested-metrics-show-more').forEach(showMore => {
        const buttonBounds = showMore.getBoundingClientRect();
        const atListEnd = buttonBounds.top >= listBounds.top - 1 &&
            buttonBounds.bottom <= listBounds.bottom + 1;
        showMore.classList.toggle('suggested-metrics-show-more--waiting', !atListEnd);
        showMore.setAttribute('aria-hidden', String(!atListEnd));
        showMore.tabIndex = atListEnd ? 0 : -1;
    });
}

function updateSuggestedMetricsVisibility() {
    const panel = document.getElementById('suggested-metrics-panel');
    if (!panel) return;

    const hasProfile = currentRole === ROLE.NEWCOMER &&
        typeof hasCompletedContextProfile === 'function' &&
        hasCompletedContextProfile();
    panel.hidden = !hasProfile || currentStep !== STEP.EXPLORE;
    return hasProfile;
}

function renderSuggestedMetrics(resetVisibleCount = false) {
    const panel = document.getElementById('suggested-metrics-panel');
    const list = document.getElementById('suggested-metrics-list');
    const body = document.getElementById('suggested-metrics-body');
    const toggle = document.getElementById('suggested-metrics-toggle');
    const tabs = document.getElementById('suggested-metrics-tabs');
    const description = document.getElementById('suggested-metrics-description');
    if (!panel || !list || !body || !toggle || !tabs || !description) return;

    if (!updateSuggestedMetricsVisibility()) return;

    const rankedMetrics = Array.isArray(contextRankingResults) ? contextRankingResults : [];
    const profileAnswers = completedContextProfileAnswers || contextProfilingState.answers;
    const aiFocus = profileAnswers.aiFocus;
    const aiFocusQuestion = CONTEXT_PROFILE_QUESTIONS.find(question => question.key === 'aiFocus');
    const aiFocusOption = aiFocusQuestion?.options.find(option =>
        (typeof option === 'string' ? option : option.value) === aiFocus
    );
    const aiCategories = (aiFocusOption?.categories || []).flatMap(category =>
        category === 'Impact' ? ['Impact', 'AI Impact'] : [category]
    );
    const aiFocusCopy = {
        Impact: {
            tabLabel: 'AI impact',
            description: 'Suggested because you want to know whether AI is improving delivery.'
        },
        Utilization: {
            tabLabel: 'AI usage',
            description: 'Suggested because you want to know how much AI is being used.'
        },
        Cost: {
            tabLabel: 'AI cost',
            description: 'Suggested because you want to know what AI costs.'
        },
        'All of it': {
            tabLabel: 'AI metrics',
            description: "Suggested because you want to measure AI's effect on your team."
        }
    };
    const activeAiFocusCopy = aiFocusCopy[aiFocus];
    const rankingKey = `${rankedMetrics.map(item => `${item.metric.id}:${item.metric.roadmapScore}`).join('|')}|ai:${aiFocus}`;
    const rankingChanged = resetVisibleCount || rankingKey !== suggestedMetricsRankingKey;
    if (rankingChanged) {
        suggestedMetricsVisibleCount = SUGGESTED_METRICS_PAGE_SIZE;
        suggestedAiMetricsVisibleCount = SUGGESTED_AI_METRICS_PAGE_SIZE;
        suggestedMetricsActiveTab = 'profile';
        suggestedMetricsRankingKey = rankingKey;
    }

    const hasAiTab = Boolean(activeAiFocusCopy && aiCategories.length);
    if (!hasAiTab) suggestedMetricsActiveTab = 'profile';

    tabs.hidden = !hasAiTab;
    const aiTab = tabs.querySelector('[data-suggested-tab="ai"]');
    if (aiTab) aiTab.textContent = activeAiFocusCopy?.tabLabel || '';
    tabs.querySelectorAll('[data-suggested-tab]').forEach(tab => {
        const selected = tab.dataset.suggestedTab === suggestedMetricsActiveTab;
        tab.classList.toggle('active', selected);
        tab.setAttribute('aria-selected', String(selected));
    });

    const aiMetrics = hasAiTab
        ? rankedMetrics.filter(item => aiCategories.includes(item.metric.ai_specific_category))
        : [];
    const activeMetrics = suggestedMetricsActiveTab === 'ai' ? aiMetrics : rankedMetrics;
    const activeVisibleCount = suggestedMetricsActiveTab === 'ai'
        ? suggestedAiMetricsVisibleCount
        : suggestedMetricsVisibleCount;
    const renderShowMore = (total, visible) => total > visible
        ? '<button type="button" class="suggested-metrics-show-more suggested-metrics-show-more--waiting" aria-hidden="true" tabindex="-1">Show more</button>'
        : '';
    description.hidden = false;
    description.textContent = suggestedMetricsActiveTab === 'ai'
        ? activeAiFocusCopy.description
        : 'Your best matches, scored against your profile';
    list.setAttribute(
        'aria-labelledby',
        suggestedMetricsActiveTab === 'ai' ? 'suggested-metrics-tab-ai' : 'suggested-metrics-tab-profile'
    );
    list.innerHTML = activeMetrics.length
        ? renderContextRankingCards(activeMetrics.slice(0, activeVisibleCount))
        : `<p class="suggested-metrics-empty">${suggestedMetricsActiveTab === 'ai'
            ? 'No metrics are available for this focus with the current profile.'
            : 'No metrics are available for this profile.'}</p>`;
    list.insertAdjacentHTML('beforeend', renderShowMore(activeMetrics.length, activeVisibleCount));
    body.hidden = !suggestedMetricsExpanded;
    toggle.setAttribute('aria-expanded', String(suggestedMetricsExpanded));
    panel.classList.toggle('suggested-metrics-panel--collapsed', !suggestedMetricsExpanded);
    if (rankingChanged) list.scrollTop = 0;
    syncShortlistHighlights();
    updateSuggestedMetricsShowMoreVisibility();
}

document.getElementById('suggested-metrics-toggle')?.addEventListener('click', () => {
    suggestedMetricsExpanded = !suggestedMetricsExpanded;
    renderSuggestedMetrics();
});

document.getElementById('suggested-metrics-tabs')?.addEventListener('click', event => {
    const tab = event.target.closest('[data-suggested-tab]');
    if (!tab || tab.dataset.suggestedTab === suggestedMetricsActiveTab) return;
    suggestedMetricsActiveTab = tab.dataset.suggestedTab;
    const list = document.getElementById('suggested-metrics-list');
    if (list) list.scrollTop = 0;
    renderSuggestedMetrics();
});

document.getElementById('suggested-metrics-list')?.addEventListener(
    'scroll',
    updateSuggestedMetricsShowMoreVisibility,
    { passive: true }
);
window.addEventListener('resize', updateSuggestedMetricsShowMoreVisibility);

document.getElementById('suggested-metrics-list')?.addEventListener('click', event => {
    const showMore = event.target.closest('.suggested-metrics-show-more');
    if (showMore) {
        if (suggestedMetricsActiveTab === 'ai') {
            suggestedAiMetricsVisibleCount += SUGGESTED_AI_METRICS_PAGE_SIZE;
        } else {
            suggestedMetricsVisibleCount += SUGGESTED_METRICS_PAGE_SIZE;
        }
        renderSuggestedMetrics();
        return;
    }

    const card = event.target.closest('.context-ranking-card[data-ranking-metric-id]');
    if (!card) return;
    const metric = originalData.find(item =>
        String(item.id) === card.dataset.rankingMetricId
    );
    if (metric && typeof showCustomTooltip === 'function') showCustomTooltip(metric, event);
});

document.getElementById('suggested-metrics-list')?.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.context-ranking-card[data-ranking-metric-id]');
    if (!card) return;

    const metric = originalData.find(item =>
        String(item.id) === card.dataset.rankingMetricId
    );
    if (!metric) return;
    event.preventDefault();
    if (typeof showCustomTooltipCentered === 'function') showCustomTooltipCentered(metric);
});
