// ─── Step 3: Review Metrics view ──────────────────────────────────────────────

function renderNextStepsView() {
    const capturing = clickedMetrics.filter(m => m.collectionStatus === 'capturing');
    const planned   = clickedMetrics.filter(m => m.collectionStatus === 'planning');
    const hasAny    = capturing.length > 0 || planned.length > 0;

    const emptyMsg   = document.getElementById('nextsteps-empty-msg');
    const columns    = document.getElementById('nextsteps-columns');

    if (emptyMsg)  emptyMsg.style.display  = hasAny ? 'none' : '';
    if (columns)   columns.style.display   = hasAny ? '' : 'none';

    // Update counts
    const capCount = document.getElementById('ns-capturing-count');
    const planCount = document.getElementById('ns-planned-count');
    if (capCount)  capCount.textContent  = capturing.length > 0 ? `(${capturing.length})` : '';
    if (planCount) planCount.textContent = planned.length > 0   ? `(${planned.length})`   : '';

    // Render each column list
    renderNextStepsList('ns-capturing-list', capturing, false);
    renderNextStepsList('ns-planned-list', planned, true);

    // Render insights panel
    renderInsights();

    // Update clear button state
    const clearBtn = document.getElementById('clear-all-metrics-nextsteps');
    if (clearBtn) {
        clearBtn.disabled = clickedMetrics.length === 0;
    }

    const generateRoadmapBtn = document.getElementById('generate-roadmap-nextsteps');
    if (generateRoadmapBtn) {
        const canGenerateRoadmap = currentRole === ROLE.NEWCOMER;
        generateRoadmapBtn.hidden = !canGenerateRoadmap;
        generateRoadmapBtn.disabled = !canGenerateRoadmap || clickedMetrics.length === 0;
        generateRoadmapBtn.style.opacity = canGenerateRoadmap && clickedMetrics.length > 0 ? '' : '0.5';
    }
    const roadmapShortlistRequired = document.getElementById('roadmap-shortlist-required');
    if (roadmapShortlistRequired) {
        roadmapShortlistRequired.hidden = currentRole !== ROLE.NEWCOMER || clickedMetrics.length > 0;
    }

}

function renderNextStepsList(containerId, metrics, isPlanned) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (metrics.length === 0) {
        el.innerHTML = '<div class="nextsteps-empty-col">None yet</div>';
        return;
    }

    const sorted = [...metrics].sort((a, b) => a.name.localeCompare(b.name));

    if (isPlanned) {
        el.innerHTML = sorted.map(metric => renderPlannedCard(metric)).join('');
    } else {
        el.innerHTML = sorted.map(metric => `
            <div class="nextsteps-metric-row shortlist-highlight" data-metric-id="${metric.id}" role="button" tabindex="0"
                 title="${metric.description || ''}">
                <span class="nextsteps-metric-name">${metric.name}</span>
                <span class="nextsteps-metric-remove" data-metric-id="${metric.id}" title="Remove">×</span>
            </div>
        `).join('');
    }

    // Wire clicks: metric name/card → tooltip; × → remove
    el.querySelectorAll(isPlanned ? '.nextsteps-planned-card' : '.nextsteps-metric-row').forEach(row => {
        row.addEventListener('click', e => {
            if (e.target.classList.contains('nextsteps-metric-remove')) {
                removeClickedMetric(parseInt(e.target.dataset.metricId));
                return;
            }
            // Don't open tooltip when clicking a link inside the card
            if (e.target.tagName === 'A') return;
            e.stopPropagation();
            const metric = originalData.find(m => m.id === parseInt(row.dataset.metricId));
            if (metric && typeof showCustomTooltip === 'function') showCustomTooltip(metric, e);
        });
    });
}

function renderPlannedCard(metric) {
    const desc = metric.description || '';

    // Ease badge
    let easeBadge = '';
    if (metric.ease_of_collection) {
        const easeKey = metric.ease_of_collection.toLowerCase();
        easeBadge = `<span class="ns-card-ease ns-card-ease--${easeKey}">${MATURITY_FULL_LABEL[metric.ease_of_collection] || metric.ease_of_collection}</span>`;
    }

    // Company links (up to 5, then "+N more")
    let companyHtml = '';
    if (Array.isArray(metric.company) && metric.company.length > 0) {
        const sorted = [...metric.company].filter(s => s.url).sort((a, b) => a.name.localeCompare(b.name));
        const shown = sorted.slice(0, 5);
        const rest  = sorted.length - shown.length;
        const links = shown.map(s => {
            const logoHtml = typeof getEntityBadgeContent === 'function'
                ? getEntityBadgeContent('company', s.name, 12)
                : '';
            const inner = `${logoHtml}${s.name}`;
            return `<span class="source-chip">${s.url ? `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner}</span>`;
        }).join('<span class="ns-card-sep">·</span>');
        const more = rest > 0 ? `<span class="ns-card-more">+${rest} more</span>` : '';
        companyHtml = `<div class="ns-card-sources"><span class="ns-card-sources-label">Companies tracking it:</span> ${links}${more ? '<span class="ns-card-sep">·</span>' + more : ''}</div>`;
    }

    // Research links (up to 3)
    let researchHtml = '';
    if (Array.isArray(metric.research) && metric.research.length > 0) {
        const sorted = [...metric.research].filter(s => s.url).sort((a, b) => a.name.localeCompare(b.name));
        const shown = sorted.slice(0, 3);
        const rest  = sorted.length - shown.length;
        const links = shown.map(s => s.url
            ? `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.name}</a>`
            : s.name
        ).join('<span class="ns-card-sep">·</span>');
        const more = rest > 0 ? `<span class="ns-card-more">+${rest} more</span>` : '';
        researchHtml = `<div class="ns-card-sources"><span class="ns-card-sources-label">Research recommending it:</span> ${links}${more ? '<span class="ns-card-sep">·</span>' + more : ''}</div>`;
    }

    return `
        <div class="nextsteps-planned-card shortlist-highlight" data-metric-id="${metric.id}" role="button" tabindex="0">
            <div class="ns-card-header">
                <span class="nextsteps-metric-name">${metric.name}</span>
                <span class="nextsteps-metric-remove" data-metric-id="${metric.id}" title="Remove">×</span>
            </div>
            ${desc ? `<div class="ns-card-desc">${desc}</div>` : ''}
            <div class="ns-card-meta">
                ${easeBadge}
            </div>
            ${companyHtml}
            ${researchHtml}
        </div>
    `;
}

// ─── Insights panel ───────────────────────────────────────────────────────────

function buildInsights(allSelected) {
    if (!allSelected || allSelected.length === 0) return [];

    const capturingInSelected = allSelected.filter(m => m.collectionStatus === 'capturing');
    const plannedInSelected = allSelected.filter(m => m.collectionStatus === 'planning');
    const profileAnswers = completedContextProfileAnswers || contextProfilingState?.answers || {};
    const chips = [];
    const addInsight = insight => {
        chips.push({
            ...insight,
            type: insight.section === 'looksFine' ? 'positive' : 'action'
        });
    };
    const phaseCount = typeof ROADMAP_PHASES !== 'undefined' ? ROADMAP_PHASES.length : 3;
    const slotsPerType = phaseCount;
    const totalSlots = slotsPerType * 2;

    // 1. Shortlist size against the roadmap's fixed slot count.
    const slotSurplus = Math.max(0, allSelected.length - totalSlots);
    addInsight({
        text: slotSurplus > 0
            ? `${allSelected.length} shortlisted — the 90-day roadmap has ${totalSlots} slots, so ${slotSurplus} picks beyond the slot limit go to the backlog.`
            : `${allSelected.length} shortlisted for ${totalSlots} roadmap slots — ${totalSlots - allSelected.length} slot${totalSlots - allSelected.length === 1 ? '' : 's'} remain by count.`,
        section: allSelected.length < totalSlots ? 'needsReview' : 'looksFine'
    });

    // 2. Balance against the roadmap's three qualitative and three quantitative slots.
    const qualitativeCount = allSelected.filter(m => String(m.type || '').toLowerCase() === 'qualitative').length;
    const quantitativeCount = allSelected.filter(m => String(m.type || '').toLowerCase() === 'quantitative').length;
    const bothCount = allSelected.filter(m => String(m.type || '').toLowerCase() === 'both').length;
    const balanceParts = [
        `${qualitativeCount} qualitative`,
        `${quantitativeCount} quantitative`,
        `the roadmap takes ${slotsPerType} of each`
    ];
    if (qualitativeCount < slotsPerType) {
        const unfilled = slotsPerType - qualitativeCount;
        balanceParts.push(`${unfilled} qualitative slot${unfilled === 1 ? '' : 's'} will be unfilled because only ${qualitativeCount} qualitative metric${qualitativeCount === 1 ? ' is' : 's are'} shortlisted`);
    }
    if (quantitativeCount < slotsPerType) {
        const unfilled = slotsPerType - quantitativeCount;
        balanceParts.push(`${unfilled} quantitative slot${unfilled === 1 ? '' : 's'} will be unfilled because only ${quantitativeCount} quantitative metric${quantitativeCount === 1 ? ' is' : 's are'} shortlisted`);
    }
    if (bothCount > 0) {
        balanceParts.push(`${bothCount} mixed-type pick${bothCount === 1 ? '' : 's'} cannot fill the dedicated slots and remain in the backlog`);
    }
    addInsight({
        text: `${balanceParts.join(' — ')}.`,
        section: qualitativeCount < slotsPerType || quantitativeCount < slotsPerType ? 'needsReview' : 'looksFine'
    });

    // 3. Alignment with the user's selected primary outcome goal.
    const goalAnswer = profileAnswers.goal;
    const goalIsUncertain = typeof CONTEXT_PROFILE_UNSURE_VALUE !== 'undefined' &&
        goalAnswer === CONTEXT_PROFILE_UNSURE_VALUE;
    if (goalAnswer && !goalIsUncertain) {
        const goalCount = allSelected.filter(m => m.outcome_goals === goalAnswer).length;
        addInsight({
            text: `${goalCount} of ${allSelected.length} shortlisted metrics serve your ${CONTEXT_PROFILE_QUESTION_LABELS.goal.toLowerCase()}, <strong>${escapeContextHtml(goalAnswer)}</strong>.`,
            section: goalCount > 0 ? 'looksFine' : 'needsReview'
        });
    }

    // 4. Compare roadmap effort estimates with monthly profile bandwidth and phase capacity.
    const bandwidthTier = (typeof BANDWIDTH_TIERS !== 'undefined' ? BANDWIDTH_TIERS : [])
        .find(tier => tier.key === profileAnswers.bandwidth);
    const bandwidthIsUncertain = typeof CONTEXT_PROFILE_UNSURE_VALUE !== 'undefined' &&
        profileAnswers.bandwidth === CONTEXT_PROFILE_UNSURE_VALUE;
    const monthlyBudget = bandwidthTier?.hours ??
        (bandwidthIsUncertain && typeof ROADMAP_BUDGETS !== 'undefined' ? ROADMAP_BUDGETS['8h'] : null);
    const hasEffortEstimates = typeof ROADMAP_ESTIMATES !== 'undefined' &&
        typeof roadmapDifficulty === 'function';
    const missingEffortMetrics = hasEffortEstimates
        ? allSelected.filter(metric => !Object.prototype.hasOwnProperty.call(
            ROADMAP_ESTIMATES,
            String(metric.ease_of_collection || '').toLowerCase()
        ))
        : allSelected;

    if (missingEffortMetrics.length > 0) {
        const names = missingEffortMetrics.map(metric => escapeContextHtml(metric.name)).join(', ');
        addInsight({
            text: `Total effort cannot be calculated: no roadmap effort estimate is available for ${names}.`,
            section: 'looksFine'
        });
    } else if (monthlyBudget !== null) {
        const totalEffort = allSelected.reduce((sum, metric) => sum + roadmapDifficulty(metric).estimate, 0);
        const roadmapCapacity = monthlyBudget * phaseCount;
        const bandwidthDescription = bandwidthIsUncertain
            ? `the assumed ${monthlyBudget}h/month (you chose “Not sure yet”)`
            : `your available time per month (${monthlyBudget}h)`;
        let effortMessage = `Total effort ${totalEffort}h against ${bandwidthDescription}; the roadmap budget is ${monthlyBudget}h per phase (${roadmapCapacity}h across 90 days).`;
        if (totalEffort > roadmapCapacity) {
            effortMessage += ` The shortlist exceeds the full 90-day capacity by ${totalEffort - roadmapCapacity}h.`;
        } else if (totalEffort > monthlyBudget) {
            effortMessage += ` It exceeds one phase's budget but fits within the 90-day capacity.`;
        } else {
            effortMessage += ` It fits within one phase's budget.`;
        }
        addInsight({
            text: effortMessage,
            section: totalEffort > monthlyBudget ? 'needsReview' : 'looksFine'
        });
    } else {
        addInsight({
            text: 'Effort can be estimated, but there is no recorded answer for time per month.',
            section: 'looksFine'
        });
    }

    // 5. Show gate failures as intentional shortlist overrides, not errors.
    const hasGateAnswers = Boolean(profileAnswers.techLevel && profileAnswers.teamIntrusion);
    if (typeof getContextPrerequisiteGateFailures === 'function' && hasGateAnswers) {
        const gateConflicts = allSelected.map(metric => ({
            metric,
            failures: getContextPrerequisiteGateFailures(metric, profileAnswers)
        })).filter(item => item.failures.length > 0);
        if (gateConflicts.length > 0) {
            const names = gateConflicts.map(({ metric, failures }) => {
                const details = failures.map(formatContextPrerequisiteGateFailure).join('; ');
                return `<strong>${escapeContextHtml(metric.name)}</strong>: ${CONTEXT_PREREQUISITE_FAILURE_LABEL} — ${details}`;
            }).join('; ');
            addInsight({
                text: `${gateConflicts.length} shortlisted pick${gateConflicts.length === 1 ? '' : 's'} exceed${gateConflicts.length === 1 ? 's' : ''} your selected ${CONTEXT_PROFILE_QUESTION_LABELS.techLevel.toLowerCase()} or ${CONTEXT_PROFILE_QUESTION_LABELS.teamIntrusion.toLowerCase()} limits. These are overrides you can keep if intentional: ${names}.`,
                section: 'needsReview'
            });
        }
    } else {
        addInsight({
            text: `Gate conflicts cannot be checked because your ${CONTEXT_PROFILE_QUESTION_LABELS.techLevel.toLowerCase()} and ${CONTEXT_PROFILE_QUESTION_LABELS.teamIntrusion.toLowerCase()} answers are incomplete.`,
            section: 'looksFine'
        });
    }

    // 6. Reuse Step 2's matched cohort and per-metric adoption counts.
    if (typeof getMatchingBenchmarkProfiles === 'function' && typeof getBenchmarkMetricCounts === 'function') {
        const matchingPeers = getMatchingBenchmarkProfiles();
        if (matchingPeers.length === 0) {
            addInsight({
                text: 'Peer position is unavailable because no peer profiles match the current Step 2 cohort.',
                section: 'looksFine'
            });
        } else {
            const peerMetricCounts = getBenchmarkMetricCounts(matchingPeers);
            const untrackedCount = allSelected.filter(metric =>
                (peerMetricCounts.get(String(metric.id)) || 0) === 0
            ).length;
            const peerMessage = untrackedCount > 0
                ? `${untrackedCount} of ${allSelected.length} shortlisted picks are tracked by no comparable team in the current cohort.`
                : `All ${allSelected.length} shortlisted picks are tracked by at least one team in the current cohort.`;
            addInsight({
                text: peerMessage,
                section: 'looksFine'
            });
        }
    } else {
        addInsight({
            text: 'Peer position is unavailable because the Step 2 cohort data is not loaded.',
            section: 'looksFine'
        });
    }

    // Keep catalogue prominence distinct from peer adoption.
    if (Array.isArray(originalData) && originalData.length > 0) {
        const leafMetrics = originalData.filter(m => m.value !== undefined && m.value !== null);
        if (leafMetrics.length > 0) {
            const sorted = [...leafMetrics].sort((a, b) => b.value - a.value);
            const threshold = Math.ceil(sorted.length * 0.1);
            const top10Set = new Set(sorted.slice(0, threshold).map(m => m.id));
            const topCount = allSelected.filter(m => top10Set.has(m.id)).length;
            const label = `<strong>catalogue's top 10% by combined company and research mentions (not peer adoption)</strong>`;
            if (topCount === 0) {
                addInsight({
                    text: `None of your metrics are in the ${label}.`,
                    section: 'looksFine'
                });
            } else {
                addInsight({
                    text: `${topCount} of your ${allSelected.length} metrics are in the ${label}.`,
                    section: 'looksFine'
                });
            }
        }
    }

    // Preserve the tracking-status insights.
    if (capturingInSelected.length > 0 && plannedInSelected.length === 0) {
        addInsight({
            text: 'All selected metrics are already being tracked — consider planning which ones to add next.',
            section: 'needsReview'
        });
    }
    if (plannedInSelected.length > 0 && capturingInSelected.length === 0) {
        addInsight({
            text: 'None of your picks are being collected yet — the roadmap will sequence how you start.',
            section: 'looksFine'
        });
    }

    return chips;
}
function renderInsights() {
    const el = document.getElementById('ns-insights');
    if (!el) return;

    const allSelected = clickedMetrics.filter(m => m.collectionStatus === 'capturing' || m.collectionStatus === 'planning');

    if (allSelected.length === 0) {
        el.style.display = 'none';
        el.innerHTML = '';
        return;
    }

    const chips = buildInsights(allSelected);

    if (chips.length === 0) {
        el.style.display = 'none';
        el.innerHTML = '';
        return;
    }

    const iconMap = { positive: '&#10003;', action: '&rarr;', neutral: '&ndash;' };
    const renderGroup = (title, items, { expanded = false, count = false, className = '' } = {}) => {
        if (items.length === 0) return '';
        return `
            <details class="ns-insights-group ${className}"${expanded ? ' open' : ''}>
                <summary class="ns-insights-title">${title}${count ? ` (${items.length})` : ''}</summary>
                <ul class="ns-insights-list">
                    ${items.map(({ text, type }) => `<li class="ns-insight ns-insight--${type}"><span class="ns-insight-icon">${iconMap[type]}</span>${text}</li>`).join('')}
                </ul>
            </details>
        `;
    };
    const needsReview = chips.filter(chip => chip.section === 'needsReview');
    const looksFine = chips.filter(chip => chip.section === 'looksFine');
    el.innerHTML = `
        ${renderGroup('Needs review', needsReview, { expanded: true, count: true, className: 'ns-insights-group--needs-review' })}
        ${renderGroup('Looks fine', looksFine, { count: true, className: 'ns-insights-group--looks-fine' })}
    `;
    el.style.display = '';
}

// ─── Button wiring ────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    const clearBtn = document.getElementById('clear-all-metrics-nextsteps');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (clickedMetrics.length === 0) return;
            if (confirm('Clear your shortlist? This can\'t be undone.')) {
                if (typeof clearAllClickedMetrics === 'function') clearAllClickedMetrics();
                modeChosen = false;
                const entryPanel    = document.getElementById('explore-entry-panel');
                const filtersSection = document.getElementById('explore-filters-section');
                if (entryPanel)      entryPanel.style.display      = '';
                if (filtersSection)  filtersSection.style.display  = 'none';
            }
        });
    }

    const generateRoadmapBtn = document.getElementById('generate-roadmap-nextsteps');
    if (generateRoadmapBtn) {
        generateRoadmapBtn.addEventListener('click', () => {
            if (typeof startRoadmapFromShortlist === 'function') startRoadmapFromShortlist();
        });
    }
});
