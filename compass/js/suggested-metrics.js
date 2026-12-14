// ─── Step 1 suggested metrics ────────────────────────────────────────────────

const SUGGESTED_METRICS_PAGE_SIZE = 10;
let suggestedMetricsVisibleCount = SUGGESTED_METRICS_PAGE_SIZE;
let suggestedMetricsRankingKey = '';
let suggestedMetricsExpanded = false;

function updateSuggestedMetricsShowMoreVisibility() {
    const list = document.getElementById('suggested-metrics-list');
    const showMore = document.getElementById('suggested-metrics-show-more');
    if (!list || !showMore || showMore.hidden) return;

    const atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 1;
    showMore.classList.toggle('suggested-metrics-show-more--waiting', !atBottom);
    showMore.setAttribute('aria-hidden', String(!atBottom));
    showMore.tabIndex = atBottom ? 0 : -1;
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
    const showMore = document.getElementById('suggested-metrics-show-more');
    if (!panel || !list || !body || !toggle || !showMore) return;

    if (!updateSuggestedMetricsVisibility()) return;

    const rankedMetrics = Array.isArray(contextRankingResults) ? contextRankingResults : [];
    const rankingKey = rankedMetrics.map(item => `${item.metric.id}:${item.metric.roadmapScore}`).join('|');
    const rankingChanged = resetVisibleCount || rankingKey !== suggestedMetricsRankingKey;
    if (rankingChanged) {
        suggestedMetricsVisibleCount = SUGGESTED_METRICS_PAGE_SIZE;
        suggestedMetricsRankingKey = rankingKey;
    }

    list.innerHTML = rankedMetrics.length
        ? renderContextRankingCards(rankedMetrics.slice(0, suggestedMetricsVisibleCount))
        : '<p class="suggested-metrics-empty">No metrics are available for this profile.</p>';
    showMore.hidden = rankedMetrics.length <= suggestedMetricsVisibleCount;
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

document.getElementById('suggested-metrics-show-more')?.addEventListener('click', () => {
    suggestedMetricsVisibleCount += SUGGESTED_METRICS_PAGE_SIZE;
    renderSuggestedMetrics();
});

document.getElementById('suggested-metrics-list')?.addEventListener(
    'scroll',
    updateSuggestedMetricsShowMoreVisibility,
    { passive: true }
);
window.addEventListener('resize', updateSuggestedMetricsShowMoreVisibility);

document.getElementById('suggested-metrics-list')?.addEventListener('click', event => {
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
